# New Interactive Lab (`interactive_lab`)

> Documento de brainstorm/design. Status: **em validação** (agente + renderer + página `/preview-ai` para aprovação; ainda **não** integrado ao pipeline de sessões).
>
> **Regra de encerramento (fazer só no final, não agora):** quando o `interactive_lab` for aprovado e integrado, este conteúdo DEVE ser migrado para o **OpenSpec** (`openspec/changes/<nome-da-change>/` com proposal, design, specs e tasks, e depois `openspec/specs/` ao arquivar) e **este arquivo `steering/NEW_INTERACTIVE_LAB.md` DEVE ser apagado**, para não existirem duas fontes da verdade.

## 1. Ideia

Uma nova tool de step em que a própria IA gera um **visual explicativo em HTML/CSS/JS**, renderizado dentro da sessão de estudo com o brand do Glint.

Pense nela como **"um Mermaid muito mais bonito e mais vivo"**: o objetivo é *explicar visualmente* um conceito (fluxo, arquitetura, processo, comparação, transformação de dados, linha do tempo), não pedir que o aluno faça algo.

- **Não é** quiz, exercício, formulário ou simulador com resultado.
- **Não gera** dados, progresso, telemetria nem eventos para o app.
- Tools com ações do usuário continuam sendo **codadas à mão pelo time** (mais seguro e previsível).

## 2. Decisões já tomadas

| Tema | Decisão |
|------|---------|
| Onde aparece | **Nova tool de step** (`interactive_lab`), ao lado de `video`, `concept_explainer` e `active_recall_quiz`. |
| Liberdade técnica | **HTML + CSS + JS pequeno**, rodando em **iframe isolado** (sandbox + CSP) com kit de marca injetado. |
| Geração | **Agente visual dedicado** (`lib/step-agents/interactive-lab-agent.ts`), separado do `concept_explainer`. |
| Quando a IA escolhe | Sempre que a melhor forma de ensinar aquele trecho for **explicar visualmente**, e não fazer o aluno assistir a um vídeo ou responder a um quiz. |
| Ações do usuário | **Nenhuma ação com consequência.** O lab não manda nada para o app e não registra nada. |
| Telemetria / `postMessage` de eventos | **Fora de escopo.** O lab fica totalmente isolado. Podemos repensar depois. |
| Bee Helper | **Enxerga o lab** pelo `title` + `summary` (e opcionalmente uma descrição textual), para responder "não entendi esse diagrama". |
| Mermaid | **Será removido**, mas **só depois** de validarmos a qualidade do HTML gerado (ver seção 9). |

## 3. O que é "interativo" sem ação do usuário

O lab não pede ações, mas pode ser **vivo**. Proposta de fronteira:

**Permitido (interação de leitura/exploração visual):**
- Animação do fluxo (ex.: uma requisição percorrendo client -> server -> DB);
- Destaque ao passar o mouse / tocar em um nó (mostrar a legenda daquele nó);
- Avançar/voltar etapas de um processo (`1/5`, `2/5`...) ou tocar/pausar uma animação;
- Alternar entre duas visões do mesmo conceito (ex.: "antes / depois", "síncrono / assíncrono").

**Proibido (ação com consequência):**
- Inputs de texto, respostas, pontuação, certo/errado;
- Qualquer coisa que gere resultado, progresso ou dado persistido;
- Qualquer comunicação com fora do iframe (rede, `parent`, storage).

> Pergunta aberta: até controles como "próxima etapa" e "alternar visão" estão OK, ou o lab deveria ser **100% autoexplicativo** (só animação + hover)? Ver seção 10.

## 4. Fluxo no pipeline JIT

```
generating-tasks
  requiredTools: subconjunto de [video, concept_explainer, interactive_lab, active_recall_quiz]
        |
        v
blueprint (stepsPlan)   -- hoje max 3 steps; passaria a max 4
        |
        +--> video ---------------+
        +--> concept_explainer ---+--> em paralelo
        +--> interactive_lab -----+
        |      1. gera HTML (agente visual)
        |      2. lint determinístico
        |      3. Jev Judge (didático + aderente ao brand)
        |      4. falhou? 1 retry com os erros no prompt
        |      5. falhou de novo? o step é removido e a sessão segue sem ele
        v
quiz + walkthrough --> TaskContentSchema --> PlanTask.content
        |
        v
StepStage --> <InteractiveLab /> (iframe sandbox)
```

Ordem pedagógica sugerida: `video -> concept_explainer -> interactive_lab -> active_recall_quiz` (o lab entra como `consume`, reforçando visualmente o conceito antes da fixação).

## 4.1. Onde fica o agente e o workflow dele

**Arquivos:**

| Arquivo | Papel |
|---------|-------|
| `lib/interactive-lab/kit.ts` | Glint Canvas Kit: tokens (`LAB_PALETTE`), hex permitidos, CSS injetado no iframe (`LAB_KIT_CSS`) e documentação das classes para o prompt (`LAB_KIT_REFERENCE`). |
| `lib/interactive-lab/prompts.ts` | System prompt do agente (com exemplo few-shot), builder do prompt do usuário (com os problemas da tentativa anterior) e instruções/estado do Jev. |
| `lib/interactive-lab/lint.ts` | Lint determinístico do HTML gerado (seção 7). Função pura, retorna a lista de problemas em pt-BR. |
| `lib/interactive-lab/document.ts` | Monta o `srcdoc` do iframe: CSP + fontes + `LAB_KIT_CSS` + fragmento + script de auto-altura da moldura. |
| `lib/step-agents/interactive-lab-agent.ts` | O agente: `runInteractiveLabAgent()`. Mora junto dos outros step agents porque vai virar a tool `interactive_lab` do pipeline JIT. |
| `app/(platform)/planos/[planId]/tasks/components/tools/interactive-lab.tsx` | Componente `<InteractiveLab />` que renderiza o iframe sandbox (reaproveitado pela sessão e pela página de preview). |

**Workflow do `runInteractiveLabAgent()` (máximo de 2 tentativas):**

```
entrada: goal (+ sessionTitle, refinedGoal, learnerProfile opcionais), modelo (default: lowCost)
   |
   v
+--> [tentativa N] generateText + Output.object({ title, summary, html })
|        system = INTERACTIVE_LAB_SYSTEM_PROMPT
|        prompt = buildInteractiveLabPrompt(..., previousIssues)
|        |
|        v
|    lintLabHtml(html)  -- determinístico, barato, roda antes do Jev
|        |
|        +-- reprovou --> previousIssues = erros do lint ------------------+
|        |                                                                  |
|        v                                                                  |
|    checkWithJev(state = goal + title + summary + html,                   |
|                 instructions = INTERACTIVE_LAB_JEV_INSTRUCTIONS,          |
|                 threshold = 0.7)                                          |
|        |                                                                  |
|        +-- aprovou --> RETORNA o lab (jevApproved = true)                 |
|        |                                                                  |
|        +-- reprovou --> guarda como "melhor candidato que passou no lint" |
|                         previousIssues = feedback do Jev -----------------+
|                                                                           |
+------------------------- se N < 2, nova tentativa <-----------------------+

fim das tentativas:
  - existe candidato que passou no lint? -> retorna ele (jevApproved = false, sinalizado no relatório)
  - nenhum passou no lint?               -> lança InteractiveLabGenerationError
                                            (no pipeline: o step é removido e a sessão segue sem ele)
```

Por que o lint vem antes do Jev: é de graça e pega o que é inegociável (segurança e brand). O Jev só é chamado para julgar o que não dá para checar com regra (se o visual realmente ensina e se é específico do tema).

O agente devolve, além do lab, um **relatório** por tentativa (modelo, tempo em ms, tamanho do HTML, erros do lint, confiança do Jev), que a página `/preview-ai` exibe para a gente aprovar.

## 4.2. Página `/preview-ai` (validação antes de integrar)

Rota interna para testar e aprovar o componente antes de mexer no pipeline e de matar o Mermaid:
- O usuário logado digita o que o visual deve explicar (+ título de sessão opcional) e escolhe o modelo (`lowCost` ou `architect`), o que permite fazer o bake-off da seção 8;
- Uma Server Action (`app/actions/preview-ai.ts`) roda `runInteractiveLabAgent()`;
- A página mostra o `<InteractiveLab />` real, o relatório das tentativas e o HTML bruto recolhível;
- Atalhos com temas de exemplo variados (programação, finanças, biologia, idioma, música) para comparar rápido.

## 5. Contrato de dados (proposta)

Em `lib/tasks/task-content.ts`:

```ts
export const InteractiveLabSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),      // 1–2 frases: o que o visual mostra (lido pela Bee e pelo walkthrough)
  html: z.string().min(1).max(30_000), // apenas o fragmento interno, sem <html>/<head>/<body>
});
```

Pontos afetados quando for implementado: `ToolIdSchema`, `RequiredToolSchema`, enums de `lib/agents/replan.ts`, `StepsPlanSchema` (`max(4)`), `blueprint.ts`, `step-agents/index.ts`, `quiz-and-walkthrough-agent.ts`, `step-stage.tsx`, `session-step.tsx`, `bee/route.ts`, `bee-helper-panel.tsx` (atalhos do zero-state), `step-progress.ts`, `next-task-hero.tsx`.

## 6. Brand garantido pela moldura, não pela IA

A IA **não decide cores, fontes nem estilo base**. O renderer injeta tudo:

- **Tokens da Aquarela Viva** como variáveis CSS:
  `--g-cobalt #5B8DEF`, `--g-coral #FF9B85`, `--g-butter #FFE07D`, `--g-pistachio #95E1B0`,
  `--g-cream #FFFDF8`, `--g-sand #F3EFE6`, `--g-ice #E8F0FE`, `--g-peach #FFF0E5`, `--g-white #FFFFFF`,
  `--g-ink #2D3142`, `--g-muted #646B82` (+ variantes "ink" de contraste para texto).
- **Tipografia:** Fraunces (títulos) e Plus Jakarta Sans (texto, `tabular-nums`).
- **Kit de classes** (`.g-root`, `.g-title`, `.g-card`, `.g-card--sand|ice|peach`, `.g-node`, `.g-edge`, `.g-pill--*`, `.g-steps`/`.g-step.is-active`, `.g-code`, `.g-table`, `.g-callout`, `.g-legend`...).
- `prefers-reduced-motion` respeitado no CSS base.
- **Fonte única:** o mesmo arquivo exporta o CSS injetado no iframe **e** a documentação das classes usada no prompt, para nunca divergirem.

Regras do `steering/DESIGN.md` que valem aqui: superfícies contrastando a paleta (sem empilhar cards iguais com sombra cinza), sem ALL CAPS, sem eyebrow badges, sem emoji, `cursor: pointer` em tudo que for clicável, sem fade-and-slide repetitivo.

## 7. Camadas de segurança e qualidade

1. **Prompt engineering:** fragmento apenas; só classes do kit + `var(--g-*)`; no máximo um `<style>` curto de layout e um `<script>` vanilla pequeno; mobile-first (320–900px); pt-BR; zero exclamação; sem inputs/formulários; acessível (`button` real, `aria-label`, contraste).
2. **Lint determinístico no servidor** (rejeita antes de salvar):
   - `<script src>`, `<link>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<input>`, `<textarea>`, `<select>`, `<meta>`, `<base>`, `<html>/<head>/<body>`;
   - (só dentro do `<script>`, porque o texto visível pode citar esses termos ao explicá-los) `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `import(`, `eval`, `new Function`;
   - `window.parent`, `window.top`, `postMessage`, `localStorage`, `sessionStorage`, `document.cookie`;
   - `http://` / `https://` em `src`/`href`/`url()`, `@import`;
   - hex fora da paleta, `rgb()/hsl()` literais, `font-family` próprio;
   - tamanho acima do teto.
3. **Jev Judge:** "o visual explica o objetivo do step de forma clara e não é decorativo/genérico?".
4. **Sandbox do iframe:** `sandbox="allow-scripts"` **sem** `allow-same-origin` + CSP no `srcdoc`:
   `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:`.
   Mesmo que algo passe pelo lint, o código não acessa cookies, sessão, DOM do app nem rede. (Hoje o `MermaidBlock` roda com `securityLevel: "loose"`, que é menos isolado do que isso.)
5. **Auto-altura:** único `postMessage` permitido é o do **script injetado pela moldura** (não da IA) informando a altura; o pai valida `event.source` e limita entre ~160px e ~1600px.

## 8. Modelo: `lowCost` (Claude Haiku 5.5)?

**Opinião:** faz sentido **começar com `models.lowCost`**, com ressalvas.

**A favor:**
- O artefato é pequeno (alguns KB) e muito restrito: o kit já resolve cores, tipografia e componentes, então a IA basicamente **compõe estrutura + um pouco de JS**;
- Modelos menores costumam ir bem em HTML/CSS quando o vocabulário é fechado e o prompt dá exemplos;
- Custo e latência menores, e o lab roda em paralelo com vídeo/explainer, então dificilmente vira gargalo.

**Riscos:**
- **Qualidade de layout e "gosto"** é onde modelos menores mais escorregam (composição pobre, tudo virando lista de cards);
- **JS de animação** com bugs sutis (timers, estados que não resetam);
- Tendência a ficar **genérico** em temas mais abstratos.

**Mitigações / recomendação:**
- Incluir no prompt **2–3 exemplos few-shot** de labs bem feitos usando o kit (é o que mais sobe a qualidade de modelo pequeno);
- Lint + Jev + 1 retry como rede de segurança;
- **Bake-off antes de decidir:** gerar ~10 temas variados (programação, finanças, idioma, biologia, música) com `lowCost` vs `architect`, comparar lado a lado numa página interna, e só então fixar o modelo;
- Deixar o modelo do agente fácil de trocar (uma linha), e se necessário usar `lowCost` com fallback para `architect` no retry.

## 9. Remoção do Mermaid (depois da validação)

Sequência proposta:
1. Implementar o `interactive_lab` e validar a qualidade do HTML (bake-off da seção 8);
2. Remover a instrução de Mermaid do prompt do `concept_explainer` (o guia fica texto + tabelas + código + KaTeX) e as menções no walkthrough;
3. Decidir o que fazer com o conteúdo **já salvo** com blocos ` ```mermaid `:
   - manter o `MermaidBlock` só para leitura legado, **ou**
   - remover a dependência `mermaid` e renderizar blocos antigos como código simples.

## 10. Perguntas em aberto

1. **Fronteira da interatividade (seção 3):** "próxima etapa" e "alternar visão" são aceitáveis, ou só animação automática + hover?
2. **JS é necessário?** Se o lab for majoritariamente animação, dá para tentar **CSS-only** (keyframes, `:hover`, `details`) e liberar JS só se fizer falta. Isso reduz muito a superfície de bugs.
3. **Um lab por sessão ou vários?** O blueprint hoje usa 1 step por tool.
4. **Bee:** só `title` + `summary`, ou também uma descrição textual mais rica do que cada parte do visual representa?
5. **Fallback visual:** se o lab falhar, removemos o step (proposta atual) ou caímos em um visual estático simples?
6. **Showcase interno** para o bake-off: reaproveitar algo no estilo da rota `/animations`?
