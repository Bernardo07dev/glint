import { LAB_FONTS_HREF, LAB_KIT_CSS } from "./kit";

export const LAB_HEIGHT_MESSAGE = "glint-lab:height";

const LAB_SVG_DEFS = `<svg class="g-defs-only" aria-hidden="true" focusable="false">
  <defs>
    <marker id="g-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5" fill="none" stroke="#646B82" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="g-arrow-cobalt" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5" fill="none" stroke="#5B8DEF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="g-arrow-coral" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5" fill="none" stroke="#FF9B85" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
</svg>`;

/**
 * Monta o documento completo que vai no `srcdoc` do iframe sandbox:
 * CSP restritiva, fontes do brand, CSS do Glint Canvas Kit v2, markers SVG oficiais,
 * o fragmento da IA e um script de auto-altura controlado pela moldura (não pela IA).
 */
export function buildLabDocument(html: string, frameId: string): string {
  const frameIdJson = JSON.stringify(frameId);
  const typeJson = JSON.stringify(LAB_HEIGHT_MESSAGE);

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<link rel="stylesheet" href="${LAB_FONTS_HREF}">
<style>${LAB_KIT_CSS}</style>
</head>
<body>
${LAB_SVG_DEFS}
${html}
<script>
(function () {
  var id = ${frameIdJson};
  function measureHeight() {
    var root = document.querySelector(".g-root");
    if (root) {
      return Math.ceil(root.getBoundingClientRect().height) + 2;
    }
    return Math.ceil(document.body.scrollHeight);
  }
  function sendHeight() {
    parent.postMessage(
      { type: ${typeJson}, id: id, height: measureHeight() },
      "*"
    );
  }
  window.addEventListener("load", sendHeight);
  window.addEventListener("resize", sendHeight);
  if (typeof ResizeObserver !== "undefined") {
    var target = document.querySelector(".g-root") || document.body;
    new ResizeObserver(sendHeight).observe(target);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(sendHeight);
  }
  sendHeight();
})();
</script>
</body>
</html>`;
}
