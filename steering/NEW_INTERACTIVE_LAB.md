# New Interactive Lab (`interactive_lab`)

> Documento de design. Status: **integrado ao pipeline de sessões (código), aguardando validação com uma sessão real**. O agente, o kit, o lint, o renderer, o preview e a integração (seção 5) já existem.
>
> **Regra de encerramento (fazer só no final, não agora):** quando o `interactive_lab` for integrado, este conteúdo DEVE ser migrado para o **OpenSpec** (`openspec/changes/<nome-da-change>/` com proposal, design, specs e tasks, e depois `openspec/specs/` ao arquivar) e **este arquivo `steering/NEW_INTERACTIVE_LAB.md` DEVE ser apagado**, para não existirem duas fontes da verdade.

## 1. Ideia

Uma tool de step em que a IA gera um **visual explicativo em HTML/CSS/JS**, renderizado dentro da sessão com o brand do Glint.

Pense nela como **"um Mermaid muito mais bonito e mais vivo"**: uma cena desenhada do assunto (corpo, máquina, gráfico, mapa, fluxo) que o aluno explora etapa por etapa, com conteúdo real em cada ponto.

- **Não é** quiz, exercício, formulário ou simulador com resultado.
- **Não gera** dados, progresso, telemetria nem eventos para o app.
- Tools com ações do usuário continuam sendo **codadas à mão pelo time**.

## 2. Decisões tomadas

| Tema | Decisão |
|------|---------|
| Onde aparece | **Tool de step** (`interactive_lab`), ao lado de `video`, `concept_explainer` e `active_recall_quiz`. |
| Liberdade técnica | **HTML + CSS + JS vanilla restrito**, em **iframe isolado** (sandbox + CSP) com o Glint Canvas Kit injetado. |
| Geração | **Agente visual dedicado** (`lib/step-agents/interactive-lab-agent.ts`), separado do `concept_explainer`. |
| Modelo | **`models.fast` (Terra)** é o padrão. `lowCost` (Haiku) fica só como comparação no preview. Hydrogen (`architect`) **não** é usado nos labs por custo. |
| Quando a IA escolhe | Quando a melhor forma de ensinar aquele trecho é **explicar visualmente**. |
| Interatividade | Avançar/voltar etapas, tocar em pontos da cena e alternar visões são **permitidos**. Inputs, respostas e pontuação são **proibidos**. |
| JS | **Permitido e necessário** (troca de etapa, painel de detalhe, destaque na cena), dentro das regras do lint. |
| Aprovação | **Automática, sem dev no loop, só pelo lint determinístico** (tamanho, estilo do kit e segurança). Não há Jev Judge no lab: ele foi removido porque reprovava labs bons (recebia o HTML cortado em 14.000 caracteres). O `/preview-ai` serve para o time avaliar qualidade durante o desenvolvimento, não para aprovar cada lab. |
| Lab reprovado no lint | **Nunca é publicado em sessão.** Se nenhuma tentativa passar no lint, o step é removido e a sessão segue sem ele. Lab que passa no lint é publicado. |
| Mobile | **Requisito crítico.** Tem que funcionar de 320px a 900px (seção 6). |
| Telemetria / `postMessage` de eventos | **Fora de escopo.** |
| Bee Helper | Enxerga o lab pelo `title` + `summary`. |
| Mermaid | Removido **só depois** da integração validada (seção 9). |

## 3. Fluxo completo (do plano até o aluno)

1. **O plano define a sessão.** O `generating-tasks` cria a sessão (título, tema, duração) e escolhe as `requiredTools`, incluindo `interactive_lab` quando fizer sentido. O agente do lab não cria aula nem acessa o app.
2. **O blueprint define o objetivo do step.** O `runBlueprintAgent` gera o step `interactive_lab` com um `goal` específico (ex.: "Mostrar como cabeça, ombros, tronco e passada se alinham durante um trote confortável") e os minutos estimados.
3. **O agente do lab recebe o contexto:** `goal` do step, `sessionTitle`, `refinedGoal` do plano, perfil do aluno e `model: "fast"`. Não faz pesquisa na web.
4. **Terra gera tudo em uma única chamada** (`generateText` + `Output.object`): `title` (título do visual, não da aula), `summary` (1–2 frases, lido pela Bee e pelo walkthrough) e `html` (fragmento `<div class="g-root">`).
5. **Lint determinístico no servidor** (sem IA, sem custo): segurança, brand e tamanho (seção 7). Não executa o visual. Reprovou: os erros voltam no prompt e Terra tenta de novo.
6. **Limite de 2 tentativas no total.** Resultado para o pipeline:
   - passou no lint: o lab é usado;
   - falhou na geração ou no lint em todas as tentativas: o step `interactive_lab` é removido e a sessão segue. O log do servidor registra as tentativas e os erros (`[interactive_lab] geração falhou; step removido`).
7. **Finalização da sessão.** Quiz e walkthrough recebem o lab aprovado como contexto, o conteúdo é validado por `TaskContentSchema` e salvo em `PlanTask.content`. O `StepStage` renderiza `<InteractiveLab />` no iframe isolado. Depois disso não há nova chamada de IA: os controles só exploram o conteúdo já gerado.

```
generating-tasks (requiredTools inclui interactive_lab)
        |
        v
blueprint (stepsPlan, até 4 steps)
        |
        +--> video ---------------+
        +--> concept_explainer ---+--> em paralelo
        +--> interactive_lab -----+
        |      Terra gera title + summary + html
        |      lint -> até 2 tentativas
        |      não passou? step removido
        v
quiz + walkthrough --> TaskContentSchema --> PlanTask.content
        |
        v
StepStage --> <InteractiveLab /> (iframe sandbox)
```

Ordem pedagógica: `video -> concept_explainer -> interactive_lab -> active_recall_quiz` (o lab entra como `consume`, reforçando o conceito antes da fixação).

## 4. O que já existe

| Arquivo | Papel |
|---------|-------|
| `lib/interactive-lab/kit.ts` | Glint Canvas Kit: tokens (`LAB_PALETTE`), hex permitidos, CSS injetado no iframe (`LAB_KIT_CSS`) e documentação das classes para o prompt (`LAB_KIT_REFERENCE`). Fonte única, para prompt e render nunca divergirem. |
| `lib/interactive-lab/prompts.ts` | System prompt (com exemplo few-shot de cena SVG + painel de detalhe), builder do prompt do usuário (com os problemas da tentativa anterior). |
| `lib/interactive-lab/lint.ts` | Lint determinístico (seção 7). Função pura, retorna problemas em pt-BR. |
| `lib/interactive-lab/document.ts` | Monta o `srcdoc`: CSP + meta viewport + fontes + `LAB_KIT_CSS` + fragmento + script de auto-altura da moldura. |
| `lib/interactive-lab/schema.ts` | `InteractiveLabSchema` (`title`, `summary`, `html` até 30.000 caracteres). |
| `lib/step-agents/interactive-lab-agent.ts` | `runInteractiveLabAgent()`: geração, lint, retry e relatório por tentativa (modelo, tempo, tamanho, erros do lint). Padrão `fast`. Retorna o lab ou lança `InteractiveLabGenerationError`. |
| `app/(platform)/planos/[planId]/tasks/components/tools/interactive-lab.tsx` | `<InteractiveLab />`: iframe sandbox, reaproveitado pela sessão e pelo preview. |
| `app/(platform)/preview-ai/` + `app/actions/preview-ai.ts` | Página interna no layout de workspace das tasks (configuração à esquerda, palco à direita) para gerar e comparar `fast` vs `lowCost`, com relatório (modelo, tempo, tamanho, lint) e HTML bruto recolhidos. |

## 5. Integração no pipeline (implementada)

Itens 1–8 implementados; falta validar com uma sessão real e fazer o item 9. Detalhes da implementação:
- `lib/interactive-lab/schema.ts` é a fonte de `LAB_MAX_HTML_CHARS`, para o schema entrar no contrato da sessão sem levar o prompt para o client.
- `lib/step-agents/index.ts`: `resolveInteractiveLab` devolve o lab se ele passou no lint; se o agente lançar erro, `removeStep` tira o step, devolve os minutos ao step anterior e renumera `stepId`/`order`. Se o lab for o único step, a preparação falha (a task fica `FAILED`, como nas outras falhas de tool). O `stepsPlan` persistido é o final, sem o step removido.
- Minutos padrão do blueprint: o lab recebe ~20% da sessão (4 a 8 min) quando há vídeo ou guia; sem eles, recebe o tempo que sobra do quiz.

Checklist:

1. **Schemas:** adicionar `interactive_lab` em `ToolIdSchema` e no contrato de `tools` (`lib/tasks/task-content.ts`, reaproveitando `InteractiveLabSchema`), em `RequiredToolSchema` (`lib/agents/types/generating-tasks.ts`) e nos enums de `lib/agents/replan.ts`.
2. **Geração de tasks:** ensinar o prompt de `generating-tasks` quando escolher `interactive_lab` (explicar visualmente um processo, anatomia, fluxo ou comparação).
3. **Blueprint:** incluir `interactive_lab` em `PEDAGOGICAL_TOOL_ORDER`, `normalizeRequiredTools` e `allocateDefaultMinutes`; `StepsPlanSchema` passa de `max(3)` para `max(4)`.
4. **Pipeline (`lib/step-agents/index.ts`):** rodar `runInteractiveLabAgent({ goal: step.goal, sessionTitle, refinedGoal, learnerProfile, model: "fast" })` em paralelo com vídeo e explainer. Se lançar erro (geração ou lint falharam em todas as tentativas), remover o step do `stepsPlan` e seguir.
5. **Quiz + walkthrough:** passar `title` + `summary` do lab como contexto para o walkthrough referenciar o visual e o quiz cobrir o conceito.
6. **Render:** novo `case "interactive_lab"` em `step-stage.tsx`; rótulo "Visual interativo" com ícone `Flask` em `session-step.tsx` e `next-task-hero.tsx`. `step-progress.ts` não precisou mudar (o lab usa o checklist do walkthrough como os outros steps não-quiz).
7. **Bee:** incluir `title` + `summary` do lab no contexto de `bee/route.ts` e um atalho no zero-state de `bee-helper-panel.tsx`.
8. **Conteúdo antigo:** sessões já salvas sem `interactive_lab` continuam válidas (a tool é opcional no schema).
9. **Atualizar `AGENTS.md`** e migrar este documento para o OpenSpec ao final.

## 6. Visual, brand e mobile

A IA **não decide cores, fontes nem estilo base**: o renderer injeta o kit.

- **Tokens Aquarela Viva** como variáveis CSS (`--g-cobalt`, `--g-coral`, `--g-butter`, `--g-pistachio`, superfícies `--g-cream`, `--g-sand`, `--g-ice`, `--g-peach`, `--g-white`, texto `--g-ink`/`--g-muted` e variantes `-ink`).
- **Tipografia:** Fraunces nos títulos e Plus Jakarta Sans no resto. A IA nunca declara `font-family`.
- **Estrutura esperada:**
  - `.g-split`: cena à esquerda, detalhe à direita, empilhando abaixo de 520px;
  - `.g-scene` com um `<svg>` inline desenhando o objeto real do tema; cores no SVG só por `.g-fill-*` / `.g-stroke-*`, texto por `.g-svg-label`, pontos clicáveis por `.g-hot`;
  - `.g-detail` com `.g-detail-label`, explicação de 1–2 frases e `.g-list`/`.g-kv` com 2–4 itens (o que observar, erro comum, sinal de acerto, número de referência);
  - 4 a 7 etapas, com Voltar/Avançar (`.g-btn`, `.g-steps`) e toque direto na cena.
- **Leve:** muito respiro, bordas sutis, pastel como preenchimento e cobalto só no que está ativo.
- **Mobile (crítico):** 320px–900px sem rolagem horizontal, texto cortado ou sobreposição; componentes agnósticos de viewport (sem larguras/alturas fixas em px em containers); SVG com `viewBox` de 300–400 unidades e sem tamanho fixo; rótulos do SVG curtos (até ~14 caracteres) e textos longos no `.g-detail`; `@media (max-width:520px)` para trocar o arranjo quando necessário; toque em vez de hover; alvos de toque com pelo menos 40px.
- `prefers-reduced-motion` respeitado no CSS base.

Regras do `steering/DESIGN.md` que valem aqui: superfícies contrastando a paleta, sem ALL CAPS, sem eyebrow badges, sem emoji, `cursor: pointer` em tudo clicável, sem fade-and-slide repetitivo.

## 7. Segurança e qualidade

1. **Prompt:** fragmento apenas; classes do kit + `var(--g-*)`; no máximo um `<style>` (~60 linhas) e um `<script>` vanilla (~100 linhas); pt-BR; sem exclamação; sem inputs; acessível (`button` real, `aria-live`, `role="button"` + `tabindex` nos pontos do SVG).
2. **Lint determinístico** (rejeita antes de salvar):
   - tags `<html>/<head>/<body>`, `<meta>`, `<link>`, `<iframe>`, `<object>`, `<embed>`, `<base>`, `<form>`, `<input>`, `<textarea>`, `<select>`, `<img>`, `<video>`, `<audio>`, `<foreignObject>`, `<image>`;
   - mais de um `<style>` ou `<script>`, `<script src>`, handlers inline (`onclick=`), `javascript:`;
   - dentro do `<script>`: `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `import(`, `eval`, `new Function`, `window.parent/top/opener`, `postMessage`, storage, `document.cookie`, `alert/confirm/prompt`, navegação por `location`, `setInterval` sem `clearInterval`;
   - referências externas em `src`/`href`/`url()`, `@import`;
   - hex fora da paleta, `rgb()/hsl()` literais, `font-family` próprio;
   - HTML acima de 30.000 caracteres.
3. **Sandbox:** `sandbox="allow-scripts"` **sem** `allow-same-origin` + CSP no `srcdoc` (`default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; connect-src 'none'`). O código não acessa cookies, sessão, DOM do app nem rede.
4. **Auto-altura:** único `postMessage` é o do script da moldura; o pai valida `event.source` e limita entre 160px e 1600px.

Limitações conhecidas: o lint não renderiza o visual nem avalia se ele ensina bem o tema; um SVG desalinhado, um bug de JS ou um lab genérico podem passar. A qualidade depende do prompt e segue sendo acompanhada no `/preview-ai`.

## 8. Modelo e custo

Estimativa por lab com o prompt atual (~7 mil tokens de entrada, 3–6 mil de saída), nos menores preços listados no OpenRouter:

| Modelo | Por lab | Por mil labs |
|--------|--------:|-------------:|
| **Terra (`fast`, padrão)** | ~US$ 0,011–0,019 | ~US$ 11–19 |
| Haiku (`lowCost`, comparação) | ~US$ 0,002–0,004 | ~US$ 2–4 |
| Hydrogen (`architect`, não usado) | ~US$ 0,016–0,028 | ~US$ 16–28 |

Não inclui tokens de raciocínio; uma segunda tentativa pode dobrar o custo; outros provedores do Terra cobram até 2× mais. Medir o custo real (tokens por geração) antes de escalar.

## 9. Remoção do Mermaid (depois da integração)

1. Integrar o `interactive_lab` e validar a qualidade em sessões reais;
2. Remover a instrução de Mermaid do prompt do `concept_explainer` e as menções no walkthrough;
3. Decidir o conteúdo **já salvo** com blocos ` ```mermaid `: manter o `MermaidBlock` só para leitura legada **ou** remover a dependência `mermaid` e renderizar blocos antigos como código.

## 10. Perguntas em aberto

1. **Um lab por sessão ou vários?** O blueprint hoje usa 1 step por tool.
2. **Bee:** só `title` + `summary`, ou também uma descrição textual por etapa do visual?
3. **Custo real:** registrar tokens por geração do Terra para confirmar a estimativa da seção 8.
