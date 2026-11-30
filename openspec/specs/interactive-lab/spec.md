# interactive-lab Specification

## Purpose

Prover a tool de step `interactive_lab`: um **visual explicativo em HTML/CSS/JS** gerado por IA, renderizado dentro da sessão com o brand do Glint em um iframe isolado. Funciona como "um Mermaid muito mais bonito e mais vivo": uma cena desenhada do assunto (corpo, máquina, gráfico, mapa, fluxo) que o aluno explora etapa por etapa, com conteúdo real em cada ponto. Não é quiz, exercício, formulário nem simulador com resultado, e não gera dados, progresso ou eventos para o app. Tools com ações do usuário continuam sendo codadas à mão pelo time.

## Requirements

### Requirement: Contrato de Dados do Lab (`InteractiveLabSchema`)
`lib/interactive-lab/schema.ts` SHALL ser a fonte única de `LAB_MAX_HTML_CHARS` (`30_000`) e de `InteractiveLabSchema` (`title`, `summary` e `html` com até `LAB_MAX_HTML_CHARS` caracteres), sem importar prompt nem kit, para que o contrato da sessão (`TaskContentSchema.tools.interactive_lab`, opcional) possa ser usado no client sem levar o prompt ao bundle.

#### Scenario: Sessão antiga sem lab
- **WHEN** um `PlanTask.content` salvo antes da integração não possui `tools.interactive_lab`
- **THEN** `TaskContentSchema` continua aceitando o conteúdo, porque a tool é opcional.

### Requirement: Agente Visual Dedicado com Terra (`runInteractiveLabAgent`)
`runInteractiveLabAgent` (`lib/step-agents/interactive-lab-agent.ts`) SHALL gerar `title` (título do visual, não da aula), `summary` (1–2 frases), `designPlan` (`{ archetype, visualMetaphor, interactionModel }` posicionado antes do HTML como planejamento estruturado) e `html` (fragmento iniciado em `<div class="g-root">`) em **uma única chamada** `generateText` + `Output.object`, recebendo `goal` do step, `sessionTitle`, `refinedGoal` do plano e o perfil resumido do aluno, sem pesquisa na web. O `designPlan` é registrado em `InteractiveLabAttemptReport` (visível no `/preview-ai`) e descartado antes de persistir `InteractiveLabSchema`. O modelo padrão MUST ser `models.fast` (Terra); `lowCost` (Haiku) é aceito apenas como comparação no `/preview-ai`, e `architect` (Hydrogen) MUST NOT ser usado nos labs por custo.

#### Scenario: Geração aprovada no lint
- **WHEN** a tentativa retorna um HTML que passa em `lintLabHtml`
- **THEN** o agente remove cercas Markdown do HTML, valida com `InteractiveLabSchema.parse` e retorna `{ lab, attempts }` imediatamente.

#### Scenario: Lint reprova a tentativa
- **WHEN** `lintLabHtml` retorna problemas
- **THEN** os problemas são enviados como `previousIssues` no prompt da próxima tentativa, até `maxAttempts` (padrão 2) no total.

#### Scenario: Nenhuma tentativa válida
- **WHEN** todas as tentativas falham na geração ou no lint
- **THEN** o agente lança `InteractiveLabGenerationError` com o relatório de cada tentativa (`attempt`, `model`, `durationMs`, `htmlChars`, `lintIssues`, `error`).

### Requirement: Aprovação Automática Somente pelo Lint Determinístico
A aprovação do lab SHALL ser automática, sem dev no loop e **somente** pelo lint determinístico de `lib/interactive-lab/lint.ts` (função pura, problemas em pt-BR, sem IA e sem custo). O agente MUST NOT usar o Jev Judge nem outra avaliação por LLM; o Jev continua existindo apenas nos agentes de planejamento.

#### Scenario: Regras rejeitadas pelo lint
- **WHEN** o HTML contém qualquer item abaixo
- **THEN** o lint rejeita a tentativa:
  - tags `<html>`, `<head>`, `<body>`, `<meta>`, `<link>`, `<iframe>`, `<object>`, `<embed>`, `<base>`, `<form>`, `<textarea>`, `<select>`, `<img>`, `<video>`, `<audio>`, `<foreignObject>`, `<image>`, e `<input>` sem `type="range"`;
  - qualquer bloco `<style>` livre (Kit v2 fecha 100% do Design System no CSS da moldura), mais de um `<script>`, `<script src>`, handlers inline (`onclick=`), `javascript:`;
  - propriedades CSS inline fora de `transform`, `width`, `opacity` e custom properties (`--*`);
  - no script: `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `import(`, `eval`, `new Function`, `window.parent/top/opener`, `postMessage`, storage, `document.cookie`, `alert/confirm/prompt`, navegação por `location`, `setInterval` sem `clearInterval`;
  - referências externas em `src`/`href`/`url()` e `@import`;
  - hex fora da paleta, `rgb()/hsl()` literais, atributos `fill`/`stroke` hardcoded com cores nomeadas/hex (fora de `none`, `transparent`, `currentColor` ou `url(#g-arrow...)`);
  - `<svg>` sem `viewBox` com largura entre `420` e `640`, com altura acima de `320`, ou com `width`/`height` fixos;
  - mais de `3` sliders (`<input type="range">`) ou mais de `3` blocos filhos diretos em `<div class="g-root">` (ignorando `<script>`);
  - `>= 3` `<rect>` grandes (`width >= 150`, `height >= 36`) com preenchimento saturado ou `>= 4` classes `.g-fill-*` distintas em `<rect>` no mesmo `<svg>` (regra anti-arco-íris);
  - título duplicado (`<h1>` ou `<h2 class="g-title">`), emojis ou pontos de exclamação (`!`) no texto visível;
  - ausência da raiz `g-root` ou HTML acima de 30.000 caracteres.

#### Scenario: Limitação conhecida
- **WHEN** um lab com SVG desalinhado, bug de JS ou conteúdo genérico respeita todas as regras
- **THEN** ele é aprovado, porque o lint não renderiza o visual nem avalia a qualidade pedagógica; a qualidade depende do prompt e é acompanhada pelo time no `/preview-ai`.

### Requirement: Glint Canvas Kit v2 como Fonte Única de Estilo
`lib/interactive-lab/kit.ts` SHALL concentrar os tokens Aquarela Viva (`LAB_PALETTE`, incluindo `--g-mint-tint` e `--g-butter-tint`), o CSS injetado no iframe (`LAB_KIT_CSS`) e a documentação de classes enviada ao prompt (`LAB_KIT_REFERENCE`), para que prompt e render nunca divirjam. A IA MUST NOT declarar `<style>` livre nem decidir cores, fontes ou espaçamentos: usa apenas as classes do kit, com Fraunces em `.g-subtitle` e Plus Jakarta Sans no resto. `lib/interactive-lab/document.ts` injeta `<svg class="g-defs-only">` com os markers `#g-arrow`, `#g-arrow-cobalt` e `#g-arrow-coral`, e mede `.g-root` via `getBoundingClientRect().height` no `ResizeObserver` para expandir e encolher sem travar altura.

#### Scenario: Estrutura visual esperada (4 Arquétipos)
- **WHEN** o prompt de `lib/interactive-lab/prompts.ts` é montado
- **THEN** ele exige a escolha de 1 dos 4 arquétipos (`manipulator`, `comparator`, `flow`, `anatomy`) via `designPlan`, separação estrita HTML vs. SVG (geometria no SVG com `viewBox` 460–560 e markers `#g-arrow*`; texto/controles no HTML com `.g-controls`, `.g-slider`, `.g-chips`, `.g-preview`, `.g-status`, `.g-compare`, `.g-split` com `align-items: stretch`, `.g-detail`, `.g-toolbar` e pinos `.g-pin-svg`), semântica estrita de cor (anti-arco-íris), sem título duplicado e em pt-BR sem exclamação ou emojis.

#### Scenario: Interatividade permitida e proibida
- **WHEN** o lab define interações
- **THEN** sliders (`<input type="range">`), chips/segmented controls, comparadores A vs. B, navegação de fluxo e pinos SVG são permitidos; campos de texto, quizzes com pontuação, formulários e ações persistidas são proibidos.

### Requirement: Mobile como Requisito Crítico
O prompt SHALL tratar mobile como requisito crítico: o lab MUST funcionar de 320px a 900px sem rolagem horizontal, texto cortado ou sobreposição, com componentes agnósticos de viewport, SVG com `viewBox` de 460–560 unidades sem `width`/`height` fixos, rótulos de SVG curtos (até 14 caracteres), `.g-split` e `.g-compare` empilhando abaixo de 580px, toque em vez de hover e alvos de toque >= 40px (inclusive pinos SVG com círculo invisível `r="22"`). O CSS base MUST respeitar `prefers-reduced-motion`.

#### Scenario: Tela de 320px
- **WHEN** o lab é aberto em um celular estreito
- **THEN** cena e detalhe aparecem empilhados e todos os controles funcionam por toque.

### Requirement: Renderização Isolada em Iframe Sandbox
`<InteractiveLab />` (`app/(platform)/planos/[planId]/tasks/components/tools/interactive-lab.tsx`) SHALL renderizar o lab em iframe com `sandbox="allow-scripts"` **sem** `allow-same-origin`, usando o `srcdoc` montado por `lib/interactive-lab/document.ts` (CSP + meta viewport + fontes + `LAB_KIT_CSS` + fragmento + script de auto-altura da moldura). A CSP MUST ser `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; connect-src 'none'`.

#### Scenario: Auto-altura da moldura
- **WHEN** o conteúdo do iframe muda de tamanho
- **THEN** o único `postMessage` permitido é o do script confiável da moldura, e o pai valida `event.source` e limita a altura entre 160px e 1600px.

#### Scenario: Isolamento do app
- **WHEN** o código gerado executa
- **THEN** ele não acessa cookies, sessão, DOM do app nem rede, e não envia telemetria.

### Requirement: Integração no Pipeline JIT
`interactive_lab` SHALL ser a 4ª tool oficial (`ToolIdSchema`, `RequiredToolSchema`, enums do replan), escolhida pelo `generating-tasks` quando a sessão tiver processo, fluxo, anatomia, arquitetura ou comparação mais claro de forma visual (no máximo uma vez por task e não em todas). As `requiredTools` são decididas na criação do plano e lidas de `PlanTask.requiredTools` a cada geração; `planStructure.tasks[i].pedagogy.requiredTools` só alimenta a `/home` e o aceite do plano. Em `runEnrichTaskPipeline`, `resolveInteractiveLab` MUST chamar `runInteractiveLabAgent` com `model: "fast"` em paralelo com `video` e `concept_explainer`.

#### Scenario: Lab gerado com sucesso
- **WHEN** o agente retorna um lab
- **THEN** ele entra em `tools.interactive_lab`, o quiz e o walkthrough recebem `title` + `summary` como contexto, e o conteúdo é validado por `TaskContentSchema` e salvo em `PlanTask.content`.

#### Scenario: Lab não aprovado
- **WHEN** o agente lança erro
- **THEN** o pipeline registra `[interactive_lab] geração falhou; step removido` com as tentativas, `removeStep` remove o step, devolve os minutos ao step anterior e renumera `stepId`/`order`, e o `stepsPlan` persistido já é o final; o lab nunca é publicado.

#### Scenario: Lab era o único step
- **WHEN** o step removido era o único da sessão
- **THEN** a preparação falha e a task fica `FAILED`, como nas outras falhas de tool.

### Requirement: Exibição na Sessão e Contexto da Bee
O `StepStage` SHALL renderizar `case "interactive_lab"` com `<InteractiveLab />`, com rótulo "Visual interativo" e ícone `Flask` em `session-step.tsx` e `next-task-hero.tsx`. O lab usa o checklist do walkthrough como os demais steps não-quiz. A Bee (`bee/route.ts`) MUST receber apenas `title` + `summary` do lab, com instrução de não inventar detalhes visuais, e o zero-state de `bee-helper-panel.tsx` SHALL oferecer atalhos próprios do lab.

#### Scenario: Aluno pergunta sobre o visual
- **WHEN** o step ativo é `interactive_lab` e o aluno aciona a Bee
- **THEN** a Bee responde com base no título e no resumo do visual, sem descrever elementos que não estejam no resumo.

### Requirement: Preview Interno de Labs (`/preview-ai`)
`/preview-ai` (`app/(platform)/preview-ai/` + `app/actions/preview-ai.ts`) SHALL permitir ao time gerar e comparar labs com `fast` (padrão) e `lowCost`, no layout de workspace das tasks (configuração e resumo à esquerda, palco à direita, empilhando no mobile), com relatório técnico (modelo, tempo, tamanho do HTML e problemas do lint por tentativa) e HTML bruto recolhidos. O preview serve para avaliar qualidade durante o desenvolvimento, não para aprovar cada lab.

#### Scenario: Comparação de modelos
- **WHEN** o time escolhe "Low cost (Haiku)" ou "Fast (Terra)" e gera um lab
- **THEN** a página renderiza o lab no mesmo `<InteractiveLab />` da sessão e mostra o relatório das tentativas.
