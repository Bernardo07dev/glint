## MODIFIED Requirements

### Requirement: Planejamento de Blueprint com Unicidade de Tool por Sessão
O `runBlueprintAgent` (`lib/step-agents/blueprint.ts`) SHALL distribuir o orçamento de minutos da task em `PlanTask.stepsPlan` garantindo no máximo 1 step por `ToolId` oficial (até 4 steps em `StepsPlanSchema`) na ordem pedagógica `video` → `concept_explainer` → `interactive_lab` → `active_recall_quiz`, com `video` e `interactive_lab` na fase `consume` e registrando `adaptationNote` quando houver feedback da sessão anterior.

#### Scenario: Sessão com feedback anterior de dificuldade alta
- **WHEN** `runBlueprintAgent` recebe `previousFeedback` com `difficultyRating = "too_hard"` ou anotações em `userNotes`
- **THEN** o agente preenche `adaptationNote` orientando o reforço prático e gera exatamente 1 step para cada tool única de `requiredTools` somando `durationMinutes`.

#### Scenario: Minutos padrão do lab
- **WHEN** `requiredTools` inclui `interactive_lab`
- **THEN** o lab recebe ~20% da sessão (entre 4 e 8 min) quando há `video` ou `concept_explainer`; sem eles, recebe o tempo que sobra do quiz, e o `goal` descreve o que o visual deve mostrar (partes, etapas ou comparação concreta).

### Requirement: Quiz Dinâmico e Síntese Final `Tool → Walkthrough`
O `runQuizAndWalkthroughAgent` (`lib/step-agents/quiz-and-walkthrough-agent.ts`) MUST ser executado somente após a resolução de `video`, `concept_explainer` e `interactive_lab` (o lab entra apenas como `title` + `summary`), gerando de 2 a 5 questões dinâmicas em `active_recall_quiz` (com `correctOptionId` existente em `options` e explicações por alternativa), sintetizando o `walkthrough` de cada step ancorado nos timestamps e seções reais e validando o payload completo com `TaskContentSchema`.

#### Scenario: Montagem final da sessão após resolução paralela das tools
- **WHEN** `runEnrichTaskPipeline` conclui `runVideoStepAgent`, `runConceptExplainerStepAgent` e `runInteractiveLabAgent` em paralelo
- **THEN** `runQuizAndWalkthroughAgent` gera o quiz e os roteiros citando os minutos reais do vídeo e as seções do guia, valida o resultado em `TaskContentSchema.parse` e calcula `jevAlignmentScore` via `checkWithJev`.
