import { LAB_FONTS_HREF, LAB_KIT_CSS } from "./kit";

export const LAB_HEIGHT_MESSAGE = "glint-lab:height";

/**
 * Monta o documento completo que vai no `srcdoc` do iframe sandbox:
 * CSP restritiva, fontes do brand, CSS do Glint Canvas Kit, o fragmento da IA
 * e um script de auto-altura controlado pela moldura (não pela IA).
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
${html}
<script>
(function () {
  var id = ${frameIdJson};
  function sendHeight() {
    parent.postMessage(
      { type: ${typeJson}, id: id, height: Math.ceil(document.body.scrollHeight) },
      "*"
    );
  }
  window.addEventListener("load", sendHeight);
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(sendHeight).observe(document.body);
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
