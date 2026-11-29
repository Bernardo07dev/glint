## 1. Base do lab

- [x] 1.1 Glint Canvas Kit (`lib/interactive-lab/kit.ts`) com tokens, CSS do iframe e referência de classes
- [x] 1.2 Prompt com cena SVG, painel de detalhe, 4–7 etapas, estilo leve e mobile crítico (`lib/interactive-lab/prompts.ts`)
- [x] 1.3 Lint determinístico de segurança, brand e tamanho (`lib/interactive-lab/lint.ts`)
- [x] 1.4 `srcdoc` com CSP e auto-altura (`lib/interactive-lab/document.ts`) e `<InteractiveLab />` em iframe sandbox
- [x] 1.5 `InteractiveLabSchema` e `LAB_MAX_HTML_CHARS` em `lib/interactive-lab/schema.ts`

## 2. Agente

- [x] 2.1 `runInteractiveLabAgent` com `models.fast` como padrão, lint e até 2 tentativas
- [x] 2.2 Remover o Jev Judge do lab (aprovação só pelo lint) e o log de tentativas no pipeline

## 3. Integração no pipeline

- [x] 3.1 `interactive_lab` em `ToolIdSchema`, `TaskContentSchema.tools`, `RequiredToolSchema` e enums do replan
- [x] 3.2 Regra de escolha no prompt do `generating-tasks`
- [x] 3.3 Blueprint: ordem pedagógica, minutos padrão, fase `consume` e `StepsPlanSchema` até 4 steps
- [x] 3.4 `resolveInteractiveLab` em paralelo e `removeStep` quando o lab não é aprovado
- [x] 3.5 Quiz e walkthrough com `title` + `summary` do lab
- [x] 3.6 `StepStage`, rótulo "Visual interativo" (`Flask`) em `session-step.tsx` e `next-task-hero.tsx`
- [x] 3.7 Contexto e atalhos da Bee

## 4. Ferramentas e documentação

- [x] 4.1 `/preview-ai` no layout de workspace das tasks com `fast` vs `lowCost`
- [x] 4.2 Atualizar `AGENTS.md` e migrar `steering/NEW_INTERACTIVE_LAB.md` para o OpenSpec

## 5. Pendências

- [ ] 5.1 Validar a qualidade do lab em sessões reais (desktop e mobile)
- [ ] 5.2 Medir tokens e custo real por geração
- [ ] 5.3 Decidir e executar a remoção do Mermaid
