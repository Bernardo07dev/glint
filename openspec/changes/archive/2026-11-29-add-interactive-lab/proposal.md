## Why

O `concept_explainer` explica com texto e diagramas Mermaid, que são estáticos e pouco expressivos. Faltava uma forma de **explicar visualmente** um processo, uma anatomia, um fluxo ou uma comparação: uma cena desenhada do assunto que o aluno explora etapa por etapa, com o brand do Glint e funcionando bem no celular.

## What Changes

- Nova tool de step **`interactive_lab`**: visual explicativo em HTML/CSS/JS gerado por IA, renderizado em iframe isolado (sandbox + CSP) com o Glint Canvas Kit injetado. Não é quiz, exercício nem simulador.
- Agente visual dedicado (`runInteractiveLabAgent`) com **`models.fast` (Terra)** como padrão; Hydrogen não é usado nos labs por custo.
- Aprovação **somente pelo lint determinístico** (tamanho, estilo do kit e segurança), com até 2 tentativas. O Jev Judge foi testado e **removido** do lab porque reprovava labs bons (recebia o HTML cortado em 14.000 caracteres).
- Integração no pipeline JIT como 4ª tool oficial: `generating-tasks`, replan, blueprint (até 4 steps), execução em paralelo, quiz/walkthrough, `StepStage`, rótulos e Bee.
- Lab não aprovado nunca é publicado: o step é removido e a sessão segue.
- Página interna `/preview-ai` para gerar e comparar labs (`fast` vs `lowCost`).

Fora de escopo: telemetria/eventos do lab para o app, labs com ações persistidas, remoção do Mermaid.

## Capabilities

### New Capabilities
- `interactive-lab`: geração, validação, renderização e integração da tool `interactive_lab`.

### Modified Capabilities
- `step-agents-engine`: blueprint com a 4ª tool e quiz/walkthrough recebendo o lab como contexto.
- `bee-helper`: atalhos de zero-state para `interactive_lab`.

## Impact

- Código: `lib/interactive-lab/` (`kit.ts`, `prompts.ts`, `lint.ts`, `document.ts`, `schema.ts`), `lib/step-agents/` (`interactive-lab-agent.ts`, `blueprint.ts`, `index.ts`, `quiz-and-walkthrough-agent.ts`, `types.ts`), `lib/tasks/task-content.ts`, `lib/agents/` (`generating-tasks.ts`, `types/generating-tasks.ts`, `replan.ts`), `app/api/plan/[planId]/replan/route.ts`, `app/api/plan/[planId]/tasks/[taskId]/bee/route.ts`, componentes da sessão e `/preview-ai`.
- Banco: sem migration; `PlanTask.content` é JSON e a tool é opcional no schema.
- Custo: ~US$ 0,011–0,019 por lab com Terra (estimativa).
