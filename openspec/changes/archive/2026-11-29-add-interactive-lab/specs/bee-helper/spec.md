## MODIFIED Requirements

### Requirement: Painel de Chat Efêmero Saindo de Baixo (`BeeHelperPanel`)
Ao abrir `openWidget === "bee"`, `BeeHelperPanel` (`app/(platform)/planos/[planId]/tasks/components/tools/bee-helper-panel.tsx`) SHALL renderizar um container saindo de baixo (`bottom-0 rounded-t-3xl` com transição `translate-y-full → translate-y-0`), posicionado no desktop ao lado do card principal cobrindo a coluna de widgets (`lg:top-[4.75rem] lg:left-[calc(50%+23.25rem)] lg:right-3`), mantendo histórico 100% efêmero em memória no cliente.

#### Scenario: Barra superior com reinício de conversa e indicador circular de progresso do roteiro
- **WHEN** o painel da Bee está aberto
- **THEN** o topo esquerdo exibe o botão `"Nova sessão"` com ícone `Plus` (que aborta streams ativos e limpa `messages[]`) ao lado de um anel circular (`conic-gradient`) preenchido conforme `{completedWalkthrough}/{totalWalkthrough}` itens concluídos pelo aluno, e o topo direito exibe o botão de fechar (`Xmark`, também acionável via `Escape`).

#### Scenario: Zero-State com atalhos contextuais e textarea auto-expansível
- **WHEN** `messages` está vazio
- **THEN** o painel exibe a `MascotBee` (`curious`), chamada em `Fraunces` e atalhos rápidos específicos da `toolRef` ativa (`video`, `concept_explainer`, `interactive_lab` ou `active_recall_quiz`), além de um `<textarea rows={1}>` leve na base que cresce para cima até `max-h-28` antes de criar scroll interno e envia com `Enter`.
