// Glint Canvas Kit: fonte única do brand do `interactive_lab`.
// `LAB_KIT_CSS` é injetado pela moldura dentro do iframe e `LAB_KIT_REFERENCE`
// documenta as mesmas classes no prompt do agente, para nunca divergirem.

export const LAB_PALETTE = {
  "--g-cobalt": "#5B8DEF",
  "--g-cobalt-ink": "#3E6FD6",
  "--g-coral": "#FF9B85",
  "--g-coral-ink": "#C4553F",
  "--g-butter": "#FFE07D",
  "--g-butter-ink": "#8A6D1F",
  "--g-pistachio": "#95E1B0",
  "--g-pistachio-ink": "#2B6E47",
  "--g-cream": "#FFFDF8",
  "--g-sand": "#F3EFE6",
  "--g-ice": "#E8F0FE",
  "--g-peach": "#FFF0E5",
  "--g-white": "#FFFFFF",
  "--g-ink": "#2D3142",
  "--g-muted": "#646B82",
} as const;

/** Hex permitidos no HTML gerado (minúsculos, sem `#`). */
export const LAB_ALLOWED_HEX = new Set(
  Object.values(LAB_PALETTE).map((hex) => hex.slice(1).toLowerCase()),
);

export const LAB_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";

const tokens = Object.entries(LAB_PALETTE)
  .map(([name, hex]) => `${name}:${hex};`)
  .join("");

export const LAB_KIT_CSS = `
:root{${tokens}--g-line:rgba(45,49,66,.10);--g-radius:16px;--g-font-display:"Fraunces",Georgia,serif;--g-font-sans:"Plus Jakarta Sans",system-ui,sans-serif;--g-font-mono:ui-monospace,SFMono-Regular,Menlo,monospace;}
*,*::before,*::after{box-sizing:border-box;}
html,body{margin:0;background:var(--g-cream);color:var(--g-ink);font-family:var(--g-font-sans);font-size:14px;line-height:1.6;-webkit-font-smoothing:antialiased;}
button{font:inherit;}
.g-root{display:grid;gap:16px;padding:20px;max-width:960px;margin:0 auto;}
.g-title{font-family:var(--g-font-display);font-weight:500;font-size:20px;line-height:1.25;letter-spacing:-.01em;margin:0;}
.g-subtitle{font-family:var(--g-font-display);font-weight:500;font-size:16px;line-height:1.3;margin:0;}
.g-text{margin:0;max-width:72ch;color:var(--g-ink);}
.g-muted{color:var(--g-muted);}
.g-small{font-size:12px;line-height:1.5;}
.g-num{font-variant-numeric:tabular-nums;}
.g-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;}
.g-col{display:flex;flex-direction:column;gap:12px;}
.g-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;}
.g-center{display:flex;align-items:center;justify-content:center;}
.g-stretch{flex:1 1 0;min-width:0;}
.g-panel{background:var(--g-white);border:1px solid var(--g-line);border-radius:20px;padding:20px;}
.g-panel--sand{background:var(--g-sand);border-color:transparent;}
.g-panel--ice{background:var(--g-ice);border-color:transparent;}
.g-panel--peach{background:var(--g-peach);border-color:transparent;}
.g-panel--cream{background:var(--g-cream);}
.g-node{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:8px 14px;border-radius:12px;background:var(--g-ice);border:1px solid transparent;color:var(--g-ink);font-weight:500;font-size:13px;text-align:center;transition:transform .3s ease,box-shadow .3s ease,opacity .3s ease,background-color .3s ease,border-color .3s ease;}
.g-node--coral{background:var(--g-peach);}
.g-node--butter{background:var(--g-cream);border-color:var(--g-line);}
.g-node--pistachio{background:var(--g-white);border-color:var(--g-line);}
.g-node--sand{background:var(--g-sand);border-color:var(--g-line);color:var(--g-muted);}
.g-node.is-active{border-color:var(--g-cobalt);box-shadow:0 0 0 4px rgba(91,141,239,.12);transform:translateY(-1px);}
.g-node.is-dim{opacity:.55;}
.g-node[data-hint]{cursor:pointer;}
.g-edge{position:relative;flex:1 1 24px;min-width:24px;height:1.5px;background:var(--g-line);transition:background-color .3s ease;}
.g-edge::after{content:"";position:absolute;right:-1px;top:50%;width:7px;height:7px;border-top:2px solid currentColor;border-right:2px solid currentColor;color:var(--g-muted);transform:translateY(-50%) rotate(45deg);}
.g-edge--down{flex:0 0 auto;width:2px;height:28px;min-width:0;margin:0 auto;}
.g-edge--down::after{right:auto;top:auto;bottom:-1px;left:50%;transform:translateX(-50%) rotate(135deg);}
.g-edge--dashed{background:repeating-linear-gradient(90deg,var(--g-coral) 0 6px,transparent 6px 11px);}
.g-edge.is-active{background:var(--g-cobalt);}
.g-edge.is-active::after{color:var(--g-cobalt);}
.g-edge.is-flowing{background:repeating-linear-gradient(90deg,var(--g-cobalt) 0 8px,transparent 8px 14px);background-size:28px 2px;animation:g-flow .9s linear infinite;}
.g-dot{display:inline-block;width:12px;height:12px;border-radius:999px;background:var(--g-butter);border:2px solid var(--g-ink);}
.g-pill{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;background:var(--g-sand);color:var(--g-ink);font-size:12px;font-weight:500;}
.g-pill--cobalt{background:var(--g-ice);color:var(--g-cobalt-ink);}
.g-pill--coral{background:var(--g-peach);color:var(--g-coral-ink);}
.g-pill--butter{background:var(--g-butter);color:var(--g-ink);}
.g-pill--pistachio{background:var(--g-pistachio);color:var(--g-ink);}
.g-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 14px;border:0;border-radius:12px;background:var(--g-sand);color:var(--g-ink);font-size:13px;font-weight:600;cursor:pointer;transition:background-color .2s ease,color .2s ease;}
.g-btn:hover{background:var(--g-ice);color:var(--g-cobalt-ink);}
.g-btn--primary{background:var(--g-coral);color:var(--g-ink);}
.g-btn--primary:hover{background:var(--g-coral);color:var(--g-ink);filter:brightness(.97);}
.g-btn.is-active{background:var(--g-ice);color:var(--g-cobalt-ink);}
.g-btn:disabled{opacity:.45;cursor:default;}
.g-btn:focus-visible,.g-node:focus-visible{outline:2px solid var(--g-cobalt);outline-offset:2px;}
.g-segmented{display:inline-flex;gap:4px;padding:4px;border-radius:14px;background:var(--g-sand);}
.g-segmented .g-btn{height:30px;background:transparent;}
.g-segmented .g-btn.is-active{background:var(--g-white);color:var(--g-cobalt-ink);}
.g-steps{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none;}
.g-step{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 8px;border-radius:999px;background:var(--g-sand);color:var(--g-muted);font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;transition:background-color .3s ease,color .3s ease;}
.g-step.is-active{background:var(--g-cobalt);color:var(--g-white);}
.g-step.is-done{background:var(--g-pistachio);color:var(--g-ink);}
.g-progress{height:6px;border-radius:999px;background:var(--g-sand);overflow:hidden;}
.g-progress>span{display:block;height:100%;width:0;border-radius:inherit;background:var(--g-cobalt);transition:width .4s ease;}
.g-code{margin:0;padding:12px 14px;border-radius:12px;background:var(--g-sand);font-family:var(--g-font-mono);font-size:12.5px;line-height:1.6;white-space:pre;overflow-x:auto;}
.g-code .is-hl{background:var(--g-butter);border-radius:4px;}
.g-table{width:100%;border-collapse:collapse;font-size:13px;background:var(--g-white);border-radius:16px;overflow:hidden;}
.g-table th{background:var(--g-sand);text-align:left;font-weight:600;padding:10px 12px;}
.g-table td{border-top:1px solid var(--g-line);padding:10px 12px;vertical-align:top;}
.g-callout{padding:12px 14px;border-left:3px solid var(--g-coral);border-radius:0 14px 14px 0;background:var(--g-peach);font-size:13px;}
.g-caption{min-height:44px;padding:12px 16px;border-radius:14px;background:var(--g-ice);color:var(--g-ink);font-size:13px;line-height:1.6;}
.g-legend{display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--g-muted);}
.g-swatch{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:middle;}
.g-split{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(220px,1fr);gap:16px;align-items:start;}
.g-scene{position:relative;border-radius:18px;background:var(--g-cream);padding:12px;overflow:hidden;}
.g-scene svg{display:block;width:100%;height:auto;max-height:70vh;}
.g-detail{display:grid;gap:10px;padding:16px;border-radius:16px;background:var(--g-white);border:1px solid var(--g-line);min-width:0;}
.g-detail-label{font-size:11px;font-weight:600;color:var(--g-muted);}
.g-list{margin:0;padding-left:18px;display:grid;gap:6px;font-size:13px;line-height:1.55;}
.g-kv{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0;font-size:13px;}
.g-kv dt{color:var(--g-muted);}
.g-kv dd{margin:0;font-weight:500;}
.g-hot{cursor:pointer;transition:opacity .3s ease,transform .3s ease;}
.g-hot.is-dim{opacity:.35;}
.g-hot:focus-visible{outline:2px solid var(--g-cobalt);outline-offset:2px;}
.g-fill-cobalt{fill:var(--g-cobalt);}.g-fill-coral{fill:var(--g-coral);}.g-fill-butter{fill:var(--g-butter);}.g-fill-pistachio{fill:var(--g-pistachio);}
.g-fill-ice{fill:var(--g-ice);}.g-fill-peach{fill:var(--g-peach);}.g-fill-sand{fill:var(--g-sand);}.g-fill-white{fill:var(--g-white);}.g-fill-ink{fill:var(--g-ink);}.g-fill-none{fill:none;}
.g-stroke-ink{stroke:var(--g-ink);}.g-stroke-muted{stroke:var(--g-muted);}.g-stroke-cobalt{stroke:var(--g-cobalt);}.g-stroke-coral{stroke:var(--g-coral);}.g-stroke-line{stroke:var(--g-line);}
.g-svg-label{font-family:var(--g-font-sans);font-size:13px;font-weight:500;fill:var(--g-ink);}
.g-hidden{display:none !important;}
.g-fade{transition:opacity .3s ease;}
.g-pulse{animation:g-pulse 1.6s ease-in-out infinite;}
.g-float{animation:g-float 2.4s ease-in-out infinite;}
@keyframes g-flow{to{background-position:28px 0;}}
@keyframes g-pulse{0%,100%{box-shadow:0 0 0 0 rgba(91,141,239,.28);}50%{box-shadow:0 0 0 6px rgba(91,141,239,0);}}
@keyframes g-float{0%,100%{transform:translateY(0);}50%{transform:translateY(-4px);}}
@media (max-width:520px){.g-root{padding:14px;}.g-split{grid-template-columns:1fr;}.g-scene{padding:8px;}.g-btn{min-height:40px;}.g-row.g-row--stack{flex-direction:column;align-items:stretch;}.g-row--stack>.g-edge{width:2px;height:24px;flex:0 0 auto;margin:0 auto;}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none !important;transition:none !important;}}
`;

/** Documentação do kit para o prompt do agente (mesmas classes do CSS acima). */
export const LAB_KIT_REFERENCE = `
TOKENS (use sempre via var(), nunca hex direto):
- Cores: --g-cobalt (primária), --g-cobalt-ink (texto azul), --g-coral (destaque/CTA), --g-coral-ink, --g-butter (brilho/tags), --g-butter-ink, --g-pistachio (concluído/sucesso), --g-pistachio-ink, --g-ink (texto), --g-muted (texto secundário).
- Superfícies: --g-cream (fundo), --g-sand, --g-ice, --g-peach, --g-white. Linha sutil: --g-line.
- Fontes já aplicadas: títulos com .g-title/.g-subtitle (Fraunces); o resto já usa Plus Jakarta Sans. Nunca declare font-family.

CLASSES DISPONÍVEIS:
- Raiz obrigatória: <div class="g-root"> envolvendo tudo.
- Texto: .g-title, .g-subtitle, .g-text, .g-muted, .g-small, .g-num (números tabulares).
- Layout: .g-row (flex com wrap), .g-row--stack (vira coluna no mobile, edges viram verticais), .g-col, .g-grid (cards responsivos), .g-center, .g-stretch.
- Superfícies: .g-panel (branco com borda sutil) e variantes .g-panel--sand | --ice | --peach | --cream.
- Diagrama: .g-node (nó azul) e variantes .g-node--coral | --butter | --pistachio | --sand; estados .is-active (destaque) e .is-dim (apagado).
  .g-edge (seta horizontal entre nós, dentro de .g-row), .g-edge--down (seta vertical, dentro de .g-col), .g-edge--dashed (rastro pontilhado coral), estados .is-active e .is-flowing (fluxo animado).
  .g-dot (pacote/partícula amarela que você pode mover com transform).
- Rótulos: .g-pill e variantes .g-pill--cobalt | --coral | --butter | --pistachio.
- Controles de exploração: .g-btn, .g-btn--primary, estado .is-active, :disabled; .g-segmented (grupo de .g-btn para alternar visões).
- Etapas: <ol class="g-steps"> com <li class="g-step">1</li> e estados .is-active / .is-done; .g-progress com um <span> interno cuja width você controla.
- Conteúdo: .g-code (bloco de código, use <span class="is-hl"> para destacar trecho), .g-table, .g-callout (nota curta), .g-caption (legenda que muda conforme a etapa; use aria-live="polite"), .g-legend com .g-swatch (style="background:var(--g-cobalt)").
- Cena e detalhe: .g-split (visual à esquerda, detalhe à direita; empilha automaticamente no mobile), .g-scene (palco para um <svg> inline), .g-detail com .g-detail-label, .g-list e .g-kv (<dl> com <dt>/<dd>).
- SVG: cores só via classes .g-fill-* (cobalt, coral, butter, pistachio, ice, peach, sand, white, ink, none) e .g-stroke-* (ink, muted, cobalt, coral, line); texto com .g-svg-label. Atributos fill="var(...)" não funcionam em SVG; use as classes.
- Áreas clicáveis do SVG: .g-hot (com data-step, tabindex="0" e role="button"), estados .is-dim e .is-active.
- Utilitários: .g-hidden, .g-fade, .g-pulse, .g-float.
`;
