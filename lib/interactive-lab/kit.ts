// Glint Canvas Kit v2: fonte única do brand do `interactive_lab`.
// `LAB_KIT_CSS` é injetado pela moldura dentro do iframe e `LAB_KIT_REFERENCE`
// documenta as mesmas classes no prompt do agente, para nunca divergirem.

export const LAB_PALETTE = {
  "--g-cobalt": "#5B8DEF",
  "--g-cobalt-ink": "#3E6FD6",
  "--g-coral": "#FF9B85",
  "--g-coral-ink": "#C4553F",
  "--g-butter": "#FFE07D",
  "--g-butter-ink": "#8A6D1F",
  "--g-butter-tint": "#FFF7D6",
  "--g-pistachio": "#95E1B0",
  "--g-pistachio-ink": "#2B6E47",
  "--g-mint-tint": "#EAF8EF",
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
html,body{margin:0;background:var(--g-white);color:var(--g-ink);font-family:var(--g-font-sans);font-size:13.5px;line-height:1.6;-webkit-font-smoothing:antialiased;}
button{font:inherit;}
.g-defs-only{width:0;height:0;position:absolute;overflow:hidden;pointer-events:none;}
.g-root{display:grid;gap:16px;padding:16px;max-width:960px;margin:0 auto;}
.g-subtitle{font-family:var(--g-font-display);font-weight:500;font-size:16px;line-height:1.3;margin:0;color:var(--g-ink);}
.g-text{margin:0;max-width:65ch;font-size:13.5px;line-height:1.6;color:var(--g-ink);}
.g-muted{color:var(--g-muted);}
.g-small{font-size:12px;line-height:1.5;}
.g-num{font-variant-numeric:tabular-nums;}
.g-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;}
.g-col{display:flex;flex-direction:column;gap:12px;}
.g-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;}
.g-center{display:flex;align-items:center;justify-content:center;}
.g-stretch{flex:1 1 0;min-width:0;}
.g-panel{background:var(--g-white);border:1px solid var(--g-line);border-radius:16px;padding:16px;}
.g-panel--sand{background:var(--g-sand);border-color:transparent;}
.g-panel--cream{background:var(--g-cream);}
.g-controls{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:12px 16px;border-radius:16px;background:var(--g-sand);}
.g-slider{display:flex;align-items:center;gap:10px;min-width:180px;flex:1 1 200px;font-size:13px;font-weight:500;color:var(--g-ink);}
.g-slider label{white-space:nowrap;color:var(--g-muted);font-size:12px;font-weight:600;}
.g-slider input[type="range"]{flex:1 1 auto;min-width:90px;height:6px;margin:0;accent-color:var(--g-cobalt);cursor:pointer;background:var(--g-line);border-radius:999px;-webkit-appearance:none;appearance:none;}
.g-slider input[type="range"]::-webkit-slider-runnable-track{height:6px;border-radius:999px;background:var(--g-line);}
.g-slider input[type="range"]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:18px;height:18px;margin-top:-6px;border-radius:999px;background:var(--g-white);border:2px solid var(--g-cobalt);cursor:pointer;transition:transform .15s ease;}
.g-slider input[type="range"]::-webkit-slider-thumb:hover{transform:scale(1.08);}
.g-slider input[type="range"]::-moz-range-track{height:6px;border-radius:999px;background:var(--g-line);}
.g-slider input[type="range"]::-moz-range-thumb{width:18px;height:18px;border-radius:999px;background:var(--g-white);border:2px solid var(--g-cobalt);cursor:pointer;}
.g-slider input[type="range"]:focus-visible{outline:2px solid var(--g-cobalt);outline-offset:4px;}
.g-slider .g-num{min-width:44px;text-align:right;font-weight:600;color:var(--g-ink);}
.g-chips{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}
.g-chip{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:0 12px;border:1px solid var(--g-line);border-radius:999px;background:var(--g-white);color:var(--g-ink);font-size:13px;font-weight:600;cursor:pointer;transition:background-color .2s ease,border-color .2s ease,color .2s ease;}
.g-chip:hover{background:var(--g-sand);border-color:var(--g-line);}
.g-chip.is-active{background:var(--g-ice);border-color:var(--g-cobalt);color:var(--g-cobalt-ink);}
.g-chip:focus-visible{outline:2px solid var(--g-cobalt);outline-offset:2px;}
.g-preview{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:14px 16px;border-radius:16px;background:var(--g-cream);border:1px solid var(--g-line);font-size:14px;line-height:1.6;color:var(--g-ink);}
.g-token{display:inline-block;padding:2px 6px;border-radius:6px;transition:background-color .2s ease,color .2s ease;}
.g-token.is-hl{background:var(--g-butter-tint);color:var(--g-ink);font-weight:600;}
.g-status{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-radius:14px;border:1px solid var(--g-line);background:var(--g-sand);font-size:13px;line-height:1.5;color:var(--g-ink);}
.g-status--ok{background:var(--g-mint-tint);border-color:var(--g-pistachio);color:var(--g-pistachio-ink);}
.g-status--warn{background:var(--g-peach);border-color:var(--g-coral);color:var(--g-coral-ink);}
.g-compare{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:stretch;}
.g-compare-col{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:16px;background:var(--g-white);border:1px solid var(--g-line);min-width:0;}
.g-compare-head{display:inline-flex;align-items:center;align-self:flex-start;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:var(--g-sand);color:var(--g-ink);}
.g-compare-head--a{background:var(--g-ice);color:var(--g-cobalt-ink);}
.g-compare-head--b{background:var(--g-peach);color:var(--g-coral-ink);}
.g-toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-top:12px;border-top:1px solid var(--g-line);}
.g-node{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:8px 14px;border-radius:12px;background:var(--g-white);border:1px solid var(--g-line);color:var(--g-ink);font-weight:500;font-size:13px;text-align:center;transition:transform .25s ease,box-shadow .25s ease,opacity .25s ease,background-color .25s ease,border-color .25s ease;}
.g-node--sand{background:var(--g-sand);border-color:transparent;color:var(--g-muted);}
.g-node.is-active{background:var(--g-ice);border-color:var(--g-cobalt);color:var(--g-cobalt-ink);box-shadow:0 0 0 3px rgba(91,141,239,.14);}
.g-node.is-dim{opacity:.45;}
.g-node[data-hint]{cursor:pointer;}
.g-edge{position:relative;flex:1 1 24px;min-width:24px;height:1.5px;background:var(--g-line);transition:background-color .25s ease;}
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
.g-pill--butter{background:var(--g-butter-tint);color:var(--g-butter-ink);}
.g-pill--pistachio{background:var(--g-mint-tint);color:var(--g-pistachio-ink);}
.g-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:0 14px;border:1px solid transparent;border-radius:12px;background:var(--g-sand);color:var(--g-ink);font-size:13px;font-weight:600;cursor:pointer;transition:background-color .2s ease,color .2s ease,border-color .2s ease;}
.g-btn:hover{background:var(--g-ice);color:var(--g-cobalt-ink);}
.g-btn--primary{background:var(--g-coral);color:var(--g-ink);}
.g-btn--primary:hover{background:var(--g-peach);border-color:var(--g-coral);color:var(--g-coral-ink);}
.g-btn.is-active{background:var(--g-ice);color:var(--g-cobalt-ink);}
.g-btn:disabled{opacity:.45;cursor:default;}
.g-btn:focus-visible,.g-node:focus-visible{outline:2px solid var(--g-cobalt);outline-offset:2px;}
.g-segmented{display:inline-flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:14px;background:var(--g-white);border:1px solid var(--g-line);}
.g-segmented .g-btn{min-height:30px;background:transparent;border-color:transparent;}
.g-segmented .g-btn:hover{background:var(--g-sand);color:var(--g-ink);}
.g-segmented .g-btn.is-active{background:var(--g-ice);color:var(--g-cobalt-ink);}
.g-steps{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none;}
.g-step{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 8px;border-radius:999px;background:var(--g-sand);color:var(--g-muted);font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;transition:background-color .25s ease,color .25s ease;}
.g-step.is-active{background:var(--g-cobalt);color:var(--g-white);}
.g-step.is-done{background:var(--g-mint-tint);color:var(--g-pistachio-ink);}
.g-progress{height:6px;border-radius:999px;background:var(--g-sand);overflow:hidden;}
.g-progress>span{display:block;height:100%;width:0;border-radius:inherit;background:var(--g-cobalt);transition:width .35s ease;}
.g-code{margin:0;padding:12px 14px;border-radius:12px;background:var(--g-sand);font-family:var(--g-font-mono);font-size:12.5px;line-height:1.6;white-space:pre;overflow-x:auto;}
.g-code .is-hl{background:var(--g-butter-tint);border-radius:4px;}
.g-table{width:100%;border-collapse:collapse;font-size:13px;background:var(--g-white);border-radius:16px;overflow:hidden;border:1px solid var(--g-line);}
.g-table th{background:var(--g-sand);text-align:left;font-weight:600;padding:10px 12px;}
.g-table td{border-top:1px solid var(--g-line);padding:10px 12px;vertical-align:top;}
.g-callout{padding:12px 14px;border-left:3px solid var(--g-coral);border-radius:0 14px 14px 0;background:var(--g-peach);font-size:13px;}
.g-legend{display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--g-muted);}
.g-swatch{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:middle;}
.g-split{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(240px,1fr);gap:16px;align-items:stretch;}
.g-scene{position:relative;display:flex;align-items:center;justify-content:center;border-radius:16px;background:var(--g-cream);border:1px solid var(--g-line);padding:12px;overflow:hidden;min-width:0;}
.g-scene--grid{background-color:var(--g-cream);background-image:radial-gradient(rgba(45,49,66,.09) 1px,transparent 1px);background-size:16px 16px;}
.g-scene svg{display:block;width:100%;height:auto;max-height:70vh;}
.g-detail{display:flex;flex-direction:column;justify-content:flex-start;gap:12px;padding:16px;min-height:240px;border-radius:16px;background:var(--g-white);border:1px solid var(--g-line);min-width:0;}
.g-detail-label{font-size:12px;font-weight:600;color:var(--g-muted);}
.g-list{margin:0;padding-left:18px;display:grid;gap:6px;font-size:13px;line-height:1.55;max-width:65ch;}
.g-kv{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0;font-size:13px;}
.g-kv dt{color:var(--g-muted);}
.g-kv dd{margin:0;font-weight:500;}
.g-hot{cursor:pointer;transition:opacity .25s ease,transform .25s ease;}
.g-hot.is-dim{opacity:.35;}
.g-hot:focus-visible{outline:2px solid var(--g-cobalt);outline-offset:2px;}
svg path,svg rect,svg circle,svg line,svg polyline,svg polygon{stroke-linecap:round;stroke-linejoin:round;}
.g-stroke-ink,.g-stroke-muted,.g-stroke-cobalt,.g-stroke-coral,.g-stroke-pistachio,.g-stroke-line{vector-effect:non-scaling-stroke;}
.g-pin-svg{cursor:pointer;}
.g-pin-dot{fill:var(--g-white);stroke:var(--g-cobalt);stroke-width:2;transition:fill .2s ease,stroke .2s ease;}
.g-pin-label{font-family:var(--g-font-sans);font-size:11px;font-weight:700;fill:var(--g-cobalt-ink);pointer-events:none;}
.g-pin-svg:hover .g-pin-dot{fill:var(--g-ice);}
.g-pin-svg.is-active .g-pin-dot{fill:var(--g-cobalt);stroke:var(--g-cobalt);}
.g-pin-svg.is-active .g-pin-label{fill:var(--g-white);}
.g-pin-svg.is-done .g-pin-dot{fill:var(--g-mint-tint);stroke:var(--g-pistachio);}
.g-pin-svg.is-done .g-pin-label{fill:var(--g-pistachio-ink);}
.g-fill-cobalt{fill:var(--g-cobalt);}.g-fill-coral{fill:var(--g-coral);}.g-fill-butter{fill:var(--g-butter);}.g-fill-butter-tint{fill:var(--g-butter-tint);}.g-fill-pistachio{fill:var(--g-pistachio);}.g-fill-mint{fill:var(--g-mint-tint);}
.g-fill-ice{fill:var(--g-ice);}.g-fill-peach{fill:var(--g-peach);}.g-fill-sand{fill:var(--g-sand);}.g-fill-white{fill:var(--g-white);}.g-fill-ink{fill:var(--g-ink);}.g-fill-none{fill:none;}
.g-stroke-ink{stroke:var(--g-ink);}.g-stroke-muted{stroke:var(--g-muted);}.g-stroke-cobalt{stroke:var(--g-cobalt);}.g-stroke-coral{stroke:var(--g-coral);}.g-stroke-pistachio{stroke:var(--g-pistachio);}.g-stroke-line{stroke:var(--g-line);}
.g-svg-label{font-family:var(--g-font-sans);font-size:12px;font-weight:500;fill:var(--g-ink);}
.g-svg-sublabel{font-family:var(--g-font-sans);font-size:11px;font-weight:500;fill:var(--g-muted);}
.g-hidden{display:none !important;}
.g-fade{transition:opacity .25s ease;}
.g-pulse{animation:g-pulse 1.6s ease-in-out infinite;}
.g-float{animation:g-float 2.4s ease-in-out infinite;}
@keyframes g-flow{to{background-position:28px 0;}}
@keyframes g-pulse{0%,100%{box-shadow:0 0 0 0 rgba(91,141,239,.28);}50%{box-shadow:0 0 0 6px rgba(91,141,239,0);}}
@keyframes g-float{0%,100%{transform:translateY(0);}50%{transform:translateY(-4px);}}
@media (max-width:580px){.g-root{padding:12px;}.g-split,.g-compare{grid-template-columns:1fr;}.g-detail{min-height:auto;}.g-scene{padding:8px;}.g-btn,.g-chip{min-height:40px;}.g-row.g-row--stack{flex-direction:column;align-items:stretch;}.g-row--stack>.g-edge{width:2px;height:24px;flex:0 0 auto;margin:0 auto;}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none !important;transition:none !important;}}
`;

/** Documentação do kit v2 para o prompt do agente (mesmas classes do CSS acima). */
export const LAB_KIT_REFERENCE = `
GLINT CANVAS KIT v2 (ZERO <style> livre — use apenas as classes abaixo):

SEMÂNTICA DE CORES (anti-arco-íris):
- Neutro/Inativo: --g-white, --g-sand, borda --g-line.
- Ativo/Foco/Lado A: --g-cobalt, --g-ice, --g-cobalt-ink.
- Contraste/Lado B/Alerta/CTA: --g-coral, --g-peach, --g-coral-ink.
- Válido/Concluído/Acerto: --g-pistachio, --g-mint-tint, --g-pistachio-ink.
- Faísca/Destaque inline: --g-butter, --g-butter-tint, --g-butter-ink.
- Nunca pinte contêineres ou blocos grandes com cores saturadas (--g-cobalt, --g-coral, --g-butter, --g-pistachio).

CLASSES HTML DISPONÍVEIS:
- Raiz obrigatória: <div class="g-root"> (sem título/resumo duplicado; nunca use <h1> ou <h2 class="g-title">).
- Tipografia: .g-subtitle (título de etapa/estado em Fraunces 16px), .g-text (máx 65ch), .g-muted, .g-small, .g-num (tabular-nums).
- Controles (arquétipo manipulator / comparator):
  - .g-controls (barra superior em --g-sand)
  - .g-slider (<div class="g-slider"><label>...</label><input type="range" ...><span class="g-num">...</span></div>)
  - .g-chips com <button type="button" class="g-chip"> (estado .is-active)
  - .g-segmented com <button type="button" class="g-btn"> (estado .is-active)
- Saída viva e feedback:
  - .g-preview com <span class="g-token"> (destaque .is-hl em --g-butter-tint)
  - .g-status com variantes .g-status--ok (válido) e .g-status--warn (conflito/alerta)
- Comparador (arquétipo comparator):
  - .g-compare (2 colunas iguais no desktop, empilha em <=580px)
  - .g-compare-col com .g-compare-head--a (Lado A, azul) ou .g-compare-head--b (Lado B, coral)
- Palco e detalhe (arquétipos flow / anatomy):
  - .g-split (palco à esquerda + .g-detail à direita, mesma altura; empilha em <=580px)
  - .g-scene (palco SVG em --g-cream) e .g-scene--grid (malha técnica pontilhada opcional)
  - .g-detail com .g-detail-label, .g-subtitle, .g-text, .g-list, .g-kv (<dl><dt>/<dd>)
  - .g-toolbar (barra inferior fixa com Voltar, .g-steps e Avançar .g-btn--primary)
- Etapas e botões: .g-btn, .g-btn--primary, .is-active, :disabled; <ol class="g-steps"> com <li class="g-step"> (.is-active / .is-done); .g-progress > <span style="width:50%">.
- Utilitários: .g-row, .g-row--stack, .g-col, .g-grid, .g-panel, .g-panel--sand, .g-panel--cream, .g-pill (--cobalt|--coral|--butter|--pistachio), .g-code (.is-hl), .g-table, .g-callout, .g-legend, .g-hidden, .g-fade.

CLASSES E MARKERS SVG (viewBox obrigatório entre 460 e 560 de largura, sem width/height na tag <svg>):
- Preenchimento: .g-fill-cobalt, .g-fill-coral, .g-fill-butter, .g-fill-butter-tint, .g-fill-pistachio, .g-fill-mint, .g-fill-ice, .g-fill-peach, .g-fill-sand, .g-fill-white, .g-fill-ink, .g-fill-none.
- Traço (já com stroke-linecap/linejoin round e non-scaling-stroke): .g-stroke-ink, .g-stroke-muted, .g-stroke-cobalt, .g-stroke-coral, .g-stroke-pistachio, .g-stroke-line.
- Texto SVG: .g-svg-label (12px, máx 14 chars), .g-svg-sublabel (11px muted).
- Markers de seta já injetados no documento (não redeclare <defs>): marker-end="url(#g-arrow)", marker-end="url(#g-arrow-cobalt)", marker-end="url(#g-arrow-coral)".
- Pinos SVG (arquétipo anatomy):
  <g class="g-hot g-pin-svg" data-step="0" tabindex="0" role="button" aria-label="...">
    <circle r="22" class="g-fill-none" pointer-events="all"/>
    <circle r="13" class="g-pin-dot"/>
    <text class="g-pin-label" text-anchor="middle" dy="0.35em">1</text>
  </g>
`;
