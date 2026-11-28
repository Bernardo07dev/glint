# dynamic-animations Specification

## Purpose

Prover o sistema de **Animações Full-Screen (`100dvh`) e Frases Dinâmicas Pré-Computadas com IA** do Glint (`app/components/animations/` e `lib/animations/phrases.ts`), entregando entradas de seção, onboarding e estados de espera com coreografia vetorial na paleta **Aquarela Viva**, protagonismo visual (`> 75%` do palco livre) e abertura em **`0ms`** alimentada pelo contexto real do aluno persistido na tabela `UserAnimation`.

## Requirements

### Requirement: Palco Full-Screen Padronizado (`AnimationStageShell`) e Controle de Splash (`SplashGate`)
O container `AnimationStageShell` (`app/components/animations/animation-stage-shell.tsx`) SHALL renderizar tomadas de `100vw × 100dvh` (`h-dvh w-full overflow-hidden`) com `viewBox="0 0 1440 900"` e `preserveAspectRatio="xMidYMid slice"`, mantendo mais de 75% do centro livre para a coreografia da Abelhinha sobre halos Aquarela Viva (`#FFFDF8`, `#E8F0FE`, `#FFF0E5`, `#FFE07D`, `#95E1B0`) e posicionando a fala isolada no topo em um balão editorial (`rounded-3xl bg-[#FFFDF8] border-2 border-[#F3EFE6]`) com tipografia **`Fraunces`** (`font-display`), revelação palavra por palavra (`28ms` de stagger, sem subtítulo e sem eyebrow badge) e suporte a `topLeftAction` (usado pelo botão `"Voltar"` em `WAITING_FRONT_TAP`).

#### Scenario: Transição Curtain Reveal e respeito a `prefers-reduced-motion`
- **WHEN** `SplashGate` (`app/components/animations/splash-gate.tsx`) atinge `durationMs` ou o usuário interage (clique, `Escape`, `Enter` ou `Space` quando `allowSkip = true`)
- **THEN** o palco executa a saída fluida (`opacity-0 scale-[1.02] duration-500 ease-out` via `isExiting = true`) mantendo o conteúdo filho montado por baixo sem piscar e respeitando `storageKey` em `sessionStorage`; quando `prefers-reduced-motion: reduce` está ativo, os loops `requestAnimationFrame` são interrompidos mantendo a Abelhinha posicionada e a frase completa visível.

### Requirement: Catálogo Oficial de Cenas Full-Screen e Showcase (`/animations`)
O diretório `app/components/animations/scenes/` e o dispatcher `FullscreenDynamicAnimation` (`app/components/animations/fullscreen-dynamic-animation.tsx`) SHALL implementar exclusivamente as 5 cenas oficiais (`DynamicAnimationSceneId` em `app/components/animations/types.ts`), mantendo o fluxo da sessão (`/planos/[planId]/tasks/[taskId]`) livre de splash de entrada (`TASK_ENTRY` removida):
1. **`WAITING_FRONT_TAP` (`WaitingFrontTapAnimation`):** usada no carregamento com polling de `PlanTask` em `GENERATING` (`task-session-client.tsx`) com botão `"Voltar para planos"`; Abelhinha frontal (`FrontBeeBody` / `FrontBeeEyes`, sem óculos, olhinhos redondos originais) com mãos na cintura, sobrancelhas desconfiadas, batendo o pezinho direito a `~103 BPM` (`beatPeriod = 0.58s`) com ondas concêntricas, reloginho flutuante, notinha musical e balão `"..."`.
2. **`FIRST_ACCESS` (`FirstAccessAnimation`):** usada em `/primeiro-plano` via `FirstAccessGate` enquanto `User.onboardingCompleted === false` (marcando `onboardingCompleted = true` via `markOnboardingCompletedAction` ao fechar); Abelhinha frontal comemorando com salto inaugural e voo livre em `∞` (`cyclePeriod = 4.6s`), rastro dinâmico `#5B8DEF`/`#FF9B85` e frase padrão fixa com o primeiro nome (`buildFirstAccessHeadline`).
3. **`HOME_SPLASH` (`HomeSplashAnimation`):** usada na entrada diária em `/home` (`HomeClient`) com 4 variantes selecionadas no Server Component (`app/(platform)/home/page.tsx`): `READY` (`focus`), `STREAK` (`streak` com 5 linhas de propulsão em parallax), `RETURN` (`curious_34` após `> 3` dias ausente) e `REST` (`sleepy` quando o dia foi concluído e não há próxima task).
4. **`PLAN_CREATION` (`PlanCreationAnimation`):** usada ao submeter `/primeiro-plano`, `/planos/novo` e no carregamento inicial (`REFINING_GOAL`) de `/criacao-plano/[plan-id]`; exibe constelação de 10 favos hexagonais interligados por fios pontilhados enquanto a Abelhinha costura o plano.
5. **`PLANS_HUB` (`PlansHubAnimation`):** usada em `/planos/[planId]?replanned=1` (`PlansHubSplash`); exibe trilha ascendente com marcos concluídos em `#95E1B0` e marco atual pulsando em `#5B8DEF` com a Abelhinha em pose `celebrating`.

#### Scenario: Inspeção isolada no showcase `/animations`
- **WHEN** o usuário acessa `/animations` (`app/animations/page.tsx` + `animations-showcase-client.tsx`)
- **THEN** o palco `100dvh` exibe a cena selecionada controlada apenas pelo dock inferior compacto com `SCENE_ORDER` e pelo toggle `"Tela Limpa"` / `"Mostrar animações"`, sem HUD superior.

### Requirement: Persistência 1:1 `UserAnimation` e Leitura em `0ms`
O schema Prisma (`prisma/schema.prisma`) SHALL manter o model `UserAnimation` (`userId @unique`, relação `onDelete: Cascade` com `User`) com uma coluna `String?` por cena (`firstAccess`, `waitingFrontTap`, `homeSplashReady`, `homeSplashStreak`, `homeSplashReturn`, `homeSplashRest`, `planCreation`, `plansHub`), e o módulo `lib/animations/phrases.ts` SHALL expor `getUserAnimationPhrase` e `getUserAnimationPhrases` com fallback imediato (`getFallbackAnimationHeadline`) para que nenhuma tela espere chamada de LLM antes de renderizar.

#### Scenario: Abertura de qualquer cena sem frases pré-computadas
- **WHEN** a linha em `UserAnimation` ainda não existe ou a coluna solicitada está nula/vazia
- **THEN** `getUserAnimationPhrase` retorna imediatamente `getFallbackAnimationHeadline(column, userName)` em `0ms` sem bloquear a renderização SSR.

### Requirement: Atualização Assíncrona em Background por Eventos da Jornada
A função `refreshUserAnimationPhrases` (`lib/animations/phrases.ts`) SHALL usar `models.lowCost` com `Output.object` (frases curtas entre 20 e 160 caracteres em português brasileiro natural usando o primeiro nome, `User.knowledgeGraph` e contexto real dos planos/tasks) e SHALL ser disparada de forma não bloqueante nos seguintes pontos:
- **Cadastro (`registerAction` em `app/actions/auth.ts`):** grava `firstAccess` via `setUserAnimationPhrases` dentro de `after()`.
- **Login após ausência (`loginAction` em `app/actions/auth.ts`):** quando `daysSinceLastActive > 3`, atualiza `homeSplashReturn` via `after()`.
- **Criação de plano (`createPlanAction` em `app/actions/plan.ts`):** atualiza `planCreation` e `waitingFrontTap` via `after()`.
- **Respostas e ajustes na criação do plano (`POST /api/plan` em `app/api/plan/route.ts`):** atualiza `planCreation` e `homeSplashReady` via `after()` em respostas de `REFINING_GOAL`, `INTERVIEWING_STEPS`, geração inicial de `GENERATING_TASKS` e `adjust_plan`.
- **Aceite do plano (`accept_plan` em `POST /api/plan`):** atualiza `homeSplashReady`, `plansHub`, `waitingFrontTap` e `planCreation` via `after()`.
- **Enriquecimento JIT concluído (`enrichPlanTaskDirect` em `lib/tasks/enrich-plan-task.ts`):** ao concluir o enriquecimento para `READY`, atualiza `homeSplashReady` com título, `whyItMatters` e duração real (`consumeMinutes + practiceMinutes`).
- **Conclusão de sessão (`finishTaskSessionAction` e ação legada em `app/actions/session.ts`):** atualiza `homeSplashReady`, `homeSplashStreak`, `homeSplashRest`, `plansHub` e `waitingFrontTap` via `after()`.
- **Reagendamento e Replan (`rescheduleTodayAction` em `app/actions/session.ts` e `POST /api/plan/[planId]/replan`):** atualiza `homeSplashReady` e `plansHub` via `after()`.

#### Scenario: Falha transitória na geração de frase de animação
- **WHEN** a chamada ao LLM em `refreshUserAnimationPhrases` falha por erro de rede ou cota
- **THEN** o erro é capturado e logado internamente sem propagar exceção para o fluxo principal do usuário, mantendo intactas as frases anteriores ou os fallbacks determinísticos.
