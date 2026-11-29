## Context

Migrado de `steering/NEW_INTERACTIVE_LAB.md` (removido ao final para não existirem duas fontes da verdade). A ideia é "um Mermaid muito mais bonito e mais vivo": uma cena do assunto (corpo, máquina, gráfico, mapa, fluxo) que o aluno explora etapa por etapa, com conteúdo real em cada ponto.

## Goals / Non-Goals

**Goals:**
- Visual explicativo rico, específico do tema e fiel ao brand Aquarela Viva.
- Mobile como requisito crítico (320px–900px).
- Execução segura de código gerado por IA.
- Custo previsível e sem dev aprovando cada lab.

**Non-Goals:**
- Quiz, exercício, formulário ou simulador com resultado.
- Telemetria, `postMessage` de eventos ou progresso gerado pelo lab.
- Tools com ações do usuário (continuam codadas à mão).

## Decisions

| Tema | Decisão |
|------|---------|
| Onde aparece | Tool de step `interactive_lab`, ao lado de `video`, `concept_explainer` e `active_recall_quiz`. |
| Liberdade técnica | HTML + CSS + JS vanilla restrito, em iframe isolado (sandbox + CSP) com o Glint Canvas Kit injetado. |
| Geração | Agente visual dedicado (`lib/step-agents/interactive-lab-agent.ts`), separado do `concept_explainer`. |
| Modelo | `models.fast` (Terra) como padrão. `lowCost` (Haiku) só para comparação no preview. Hydrogen não é usado por custo. |
| Interatividade | Avançar/voltar etapas, tocar em pontos da cena e alternar visões são permitidos. Inputs, respostas e pontuação são proibidos. |
| Aprovação | Automática, só pelo lint determinístico. O Jev Judge foi removido do lab porque reprovava labs bons (recebia o HTML cortado em 14.000 caracteres; em testes reais, labs aprovados no lint tiveram confiança 0,09–0,58). |
| Lab reprovado | Nunca é publicado. O step é removido e a sessão segue. |
| Bee | Enxerga o lab só por `title` + `summary`. |
| Mermaid | Mantido no `concept_explainer`; remoção só depois da validação (ver Migration Plan). |

**Alternativas descartadas:** gerar o lab dentro do `concept_explainer` (prompt grande demais e acoplado); Hydrogen (~30% mais caro que Terra); Jev como gate de qualidade (falsos negativos e custo extra).

## Fluxo (do plano até o aluno)

1. O `generating-tasks` cria a sessão e escolhe as `requiredTools`, incluindo `interactive_lab` quando fizer sentido. O agente do lab não cria aula nem acessa o app.
2. O blueprint gera o step `interactive_lab` com um `goal` específico (ex.: "Mostrar como cabeça, ombros, tronco e passada se alinham durante um trote confortável") e os minutos.
3. O agente recebe `goal`, `sessionTitle`, `refinedGoal`, perfil do aluno e `model: "fast"`. Sem pesquisa na web.
4. Terra gera `title`, `summary` e `html` em uma única chamada (`generateText` + `Output.object`).
5. O lint roda no servidor (sem IA). Reprovou: os erros voltam no prompt e Terra tenta de novo, até 2 tentativas.
6. Passou no lint: o lab é usado. Falhou em todas: o step é removido, os minutos vão ao step anterior e o log registra as tentativas.
7. Quiz e walkthrough recebem `title` + `summary`, o conteúdo é validado por `TaskContentSchema`, salvo em `PlanTask.content` e renderizado pelo `StepStage` no iframe. Depois disso não há nova chamada de IA.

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

As `requiredTools` são decididas na criação do plano e lidas de `PlanTask.requiredTools` a cada geração. Mudá-las à mão só tem efeito em task `PENDING`/`FAILED`; `planStructure.tasks[i].pedagogy.requiredTools` alimenta apenas a `/home` e o aceite do plano.

## Arquivos

| Arquivo | Papel |
|---------|-------|
| `lib/interactive-lab/kit.ts` | Tokens (`LAB_PALETTE`), hex permitidos, `LAB_KIT_CSS` (iframe) e `LAB_KIT_REFERENCE` (prompt). |
| `lib/interactive-lab/prompts.ts` | System prompt com exemplo few-shot (cena SVG + painel de detalhe) e builder do prompt com `previousIssues`. |
| `lib/interactive-lab/lint.ts` | Lint determinístico, função pura, problemas em pt-BR. |
| `lib/interactive-lab/document.ts` | `srcdoc`: CSP + viewport + fontes + kit + fragmento + script de auto-altura. |
| `lib/interactive-lab/schema.ts` | `InteractiveLabSchema` e `LAB_MAX_HTML_CHARS` (30.000), sem dependência do prompt. |
| `lib/step-agents/interactive-lab-agent.ts` | `runInteractiveLabAgent()`: geração, lint, retry e relatório por tentativa. |
| `lib/step-agents/index.ts` | `resolveInteractiveLab` e `removeStep` no `runEnrichTaskPipeline`. |
| `.../tasks/components/tools/interactive-lab.tsx` | `<InteractiveLab />`, usado pela sessão e pelo preview. |
| `app/(platform)/preview-ai/` + `app/actions/preview-ai.ts` | Preview interno para gerar e comparar modelos. |

## Risks / Trade-offs

- **Sem avaliação de qualidade automática** → um lab genérico, um SVG desalinhado ou um bug de JS podem passar no lint. Mitigação: prompt detalhado e acompanhamento no `/preview-ai`.
- **Código gerado por IA no navegador** → iframe sem `allow-same-origin`, CSP sem rede e lint de APIs proibidas.
- **Bee e walkthrough só conhecem o resumo** → instrução explícita para não inventar detalhes visuais.
- **Custo** → estimativa por lab (~7 mil tokens de entrada, 3–6 mil de saída, menores preços do OpenRouter), sem tokens de raciocínio; uma segunda tentativa pode dobrar e outros provedores do Terra cobram até 2×:

| Modelo | Por lab | Por mil labs |
|--------|--------:|-------------:|
| Terra (`fast`, padrão) | ~US$ 0,011–0,019 | ~US$ 11–19 |
| Haiku (`lowCost`, comparação) | ~US$ 0,002–0,004 | ~US$ 2–4 |
| Hydrogen (`architect`, não usado) | ~US$ 0,016–0,028 | ~US$ 16–28 |

## Migration Plan

Sem migration de banco. Sessões antigas continuam válidas (tool opcional). Remoção do Mermaid, depois de validar o lab em sessões reais:
1. Remover a instrução de Mermaid do prompt do `concept_explainer` e as menções no walkthrough.
2. Decidir o conteúdo já salvo com blocos ` ```mermaid `: manter o `MermaidBlock` só para leitura legada ou remover a dependência `mermaid` e renderizar blocos antigos como código.

## Open Questions

1. Um lab por sessão ou vários? O blueprint hoje usa 1 step por tool.
2. A Bee deve receber também uma descrição textual por etapa do visual?
3. Registrar tokens por geração do Terra para confirmar a estimativa de custo.
