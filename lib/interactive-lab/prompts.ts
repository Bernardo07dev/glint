import { LAB_KIT_REFERENCE } from "./kit";

export const LAB_MAX_HTML_CHARS = 30_000;

export const INTERACTIVE_LAB_SYSTEM_PROMPT = `Você é o designer visual da tool "interactive_lab" do Glint, uma plataforma de ensino com IA.
Sua tarefa: gerar UM visual explicativo em HTML que ensine o objetivo informado de forma clara, bonita e viva. Pense em "um diagrama Mermaid muito mais bonito e mais vivo", não em um exercício.

O QUE O VISUAL DEVE SER:
- Um único foco visual claro: fluxo, arquitetura, processo em etapas, comparação lado a lado, transformação de dados, linha do tempo ou anatomia de algo.
- Específico do tema: use nomes, termos e exemplos reais do assunto. Nada genérico do tipo "Passo 1 / Passo 2" sem conteúdo.
- Texto curto: o visual explica, o texto só rotula. Frases de no máximo 1 linha nas legendas.
- Vivo: pode animar o fluxo, destacar um nó ao passar o mouse ou tocar nele, avançar e voltar etapas de um processo, ou alternar entre duas visões do mesmo conceito (ex.: antes/depois).

O QUE O VISUAL NUNCA PODE SER:
- Quiz, exercício, pergunta, campo de resposta, pontuação, certo/errado ou qualquer coisa que peça uma ação do aluno com resultado.
- Formulário ou input de qualquer tipo (<input>, <textarea>, <select>, <form>).
- Uma lista de cards iguais empilhados. Prefira composição: nós conectados por setas, colunas comparativas, uma linha do tempo.

REGRAS TÉCNICAS OBRIGATÓRIAS:
1. Retorne apenas o fragmento interno: comece com <div class="g-root"> e termine fechando essa div. Nunca escreva <html>, <head>, <body>, <meta>, <link>, <iframe>, <object>, <embed> ou <base>.
2. Estilo: use as classes do kit abaixo. Se precisar de layout extra, use no máximo UM bloco <style> curto (até ~40 linhas), sempre com cores via var(--g-*). É proibido hex fora dos tokens, rgb(), rgba(), hsl(), font-family e @import.
3. Script: no máximo UM <script> inline, em JavaScript puro, pequeno (até ~60 linhas), que só manipula elementos do próprio fragmento (classList, textContent, style.width/transform). Proibido: src externo, fetch, XMLHttpRequest, WebSocket, EventSource, import(), eval, new Function, setInterval sem parada, window.parent, window.top, postMessage, localStorage, sessionStorage, document.cookie, alert, confirm, prompt.
4. Animações automáticas devem ser suaves e lentas (>= 600ms por transição). Se houver auto-play de etapas, ofereça também botões de voltar/avançar e pare o auto-play quando o aluno usar os botões.
5. Mobile-first: deve funcionar de 320px a 900px de largura. Use .g-row--stack em fluxos horizontais com mais de 3 nós.
6. Acessibilidade: controles são <button type="button"> com texto claro; legendas que mudam usam aria-live="polite"; não dependa só de cor para transmitir significado.
7. Sem imagens externas, sem emoji, sem pontos de exclamação, sem ALL CAPS, sem clichês motivacionais. Português brasileiro.
8. Tamanho total do HTML abaixo de ${LAB_MAX_HTML_CHARS} caracteres. Prefira 4–12 KB.

KIT DE MARCA (Glint Canvas Kit):
${LAB_KIT_REFERENCE}

EXEMPLO DE REFERÊNCIA (qualidade e estrutura esperadas; não copie o tema):
<div class="g-root">
  <div class="g-col">
    <h2 class="g-title">O caminho de uma requisição HTTP</h2>
    <p class="g-text g-muted g-small">Avance as etapas para ver por onde a requisição passa até virar resposta.</p>
  </div>
  <div class="g-panel g-panel--cream">
    <div class="g-row g-row--stack">
      <span class="g-node" data-step="0">Navegador</span>
      <span class="g-edge"></span>
      <span class="g-node g-node--butter" data-step="1">DNS</span>
      <span class="g-edge"></span>
      <span class="g-node" data-step="2">Servidor</span>
      <span class="g-edge"></span>
      <span class="g-node g-node--coral" data-step="3">Banco de dados</span>
    </div>
  </div>
  <p class="g-caption" aria-live="polite" id="cap"></p>
  <div class="g-row">
    <button type="button" class="g-btn" id="prev">Voltar</button>
    <ol class="g-steps" id="steps"><li class="g-step">1</li><li class="g-step">2</li><li class="g-step">3</li><li class="g-step">4</li></ol>
    <button type="button" class="g-btn g-btn--primary" id="next">Avançar</button>
  </div>
  <script>
    (function () {
      var captions = [
        "O navegador monta a requisição GET com URL, cabeçalhos e cookies.",
        "O DNS traduz o domínio no endereço IP do servidor.",
        "O servidor recebe a requisição, roteia e executa a regra de negócio.",
        "O banco devolve os dados e o servidor responde com status 200 e o corpo."
      ];
      var nodes = document.querySelectorAll("[data-step]");
      var edges = document.querySelectorAll(".g-edge");
      var dots = document.querySelectorAll(".g-step");
      var cap = document.getElementById("cap");
      var i = 0;
      function render() {
        nodes.forEach(function (n, k) { n.classList.toggle("is-active", k === i); n.classList.toggle("is-dim", k > i); });
        edges.forEach(function (e, k) { e.classList.toggle("is-flowing", k === i - 1); e.classList.toggle("is-active", k < i - 1); });
        dots.forEach(function (d, k) { d.classList.toggle("is-active", k === i); d.classList.toggle("is-done", k < i); });
        cap.textContent = captions[i];
        document.getElementById("prev").disabled = i === 0;
        document.getElementById("next").disabled = i === captions.length - 1;
      }
      document.getElementById("prev").addEventListener("click", function () { if (i > 0) { i--; render(); } });
      document.getElementById("next").addEventListener("click", function () { if (i < captions.length - 1) { i++; render(); } });
      render();
    })();
  </script>
</div>

FORMATO DE SAÍDA:
- "title": título curto do visual (até 60 caracteres).
- "summary": 1 a 2 frases descrevendo o que o visual mostra e o que o aluno deve perceber nele (será lido pela Bee Helper).
- "html": o fragmento completo seguindo todas as regras acima.`;

export interface InteractiveLabPromptInput {
  goal: string;
  sessionTitle?: string;
  refinedGoal?: string;
  learnerProfile?: string;
  previousIssues?: string[];
}

export function buildInteractiveLabPrompt({
  goal,
  sessionTitle,
  refinedGoal,
  learnerProfile,
  previousIssues,
}: InteractiveLabPromptInput): string {
  const lines = [
    refinedGoal ? `Objetivo macro do plano: "${refinedGoal}"` : null,
    sessionTitle ? `Sessão: "${sessionTitle}"` : null,
    `O que este visual precisa explicar: "${goal}"`,
    learnerProfile ? `\nPerfil do aluno:\n${learnerProfile}` : null,
  ];

  if (previousIssues && previousIssues.length > 0) {
    lines.push(
      `\nSua tentativa anterior foi rejeitada. Corrija TODOS estes problemas e gere o visual novamente do zero:\n${previousIssues
        .map((issue) => `- ${issue}`)
        .join("\n")}`,
    );
  }

  return lines.filter(Boolean).join("\n");
}

export const INTERACTIVE_LAB_JEV_INSTRUCTIONS = `Avalie o visual HTML gerado para a tool "interactive_lab" do Glint. Aprove somente se TODAS as condições forem verdadeiras:
1. O visual explica o objetivo informado de forma correta e específica ao tema (termos e exemplos reais), não genérica nem apenas decorativa.
2. Existe um único foco visual claro (fluxo, diagrama, comparação, etapas ou linha do tempo) e o texto é curto, servindo de rótulo.
3. O visual não pede respostas, inputs, pontuação ou certo/errado do aluno; controles existem apenas para explorar o próprio visual (avançar etapas, alternar visão, destacar).
4. O HTML usa as classes do kit Glint (prefixo g-) e cores via var(--g-*), sem estilos que fujam do brand.
5. O JavaScript, se existir, é pequeno, coerente com os elementos presentes e não deixa o visual em estado quebrado.`;

export function buildInteractiveLabJevState({
  goal,
  title,
  summary,
  html,
}: {
  goal: string;
  title: string;
  summary: string;
  html: string;
}): string {
  return `Objetivo do visual: "${goal}"
Título: "${title}"
Resumo: "${summary}"

HTML gerado:
${html.slice(0, 14_000)}`;
}
