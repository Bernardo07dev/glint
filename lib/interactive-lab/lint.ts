import { LAB_ALLOWED_HEX } from "./kit";
import { LAB_MAX_HTML_CHARS } from "./schema";

const FORBIDDEN_TAGS = [
  "html",
  "head",
  "body",
  "meta",
  "link",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "base",
  "form",
  "textarea",
  "select",
  "img",
  "video",
  "audio",
  "source",
  "foreignobject",
  "image",
];

const FORBIDDEN_JS_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /fetch\s*\(/, label: "fetch()" },
  { pattern: /XMLHttpRequest/, label: "XMLHttpRequest" },
  { pattern: /WebSocket/, label: "WebSocket" },
  { pattern: /EventSource/, label: "EventSource" },
  { pattern: /\bimport\s*\(/, label: "import()" },
  { pattern: /\beval\s*\(/, label: "eval()" },
  { pattern: /new\s+Function/, label: "new Function" },
  { pattern: /window\.(parent|top|opener|open)\b/, label: "window.$1" },
  { pattern: /\bparent\.(postMessage|location|document)/, label: "parent.$1" },
  { pattern: /postMessage/, label: "postMessage" },
  { pattern: /localStorage/, label: "localStorage" },
  { pattern: /sessionStorage/, label: "sessionStorage" },
  { pattern: /indexedDB/, label: "indexedDB" },
  { pattern: /document\.cookie/, label: "document.cookie" },
  { pattern: /sendBeacon/, label: "sendBeacon" },
  { pattern: /\b(alert|confirm|prompt)\s*\(/, label: "alert/confirm/prompt()" },
  { pattern: /location\.(href|assign|replace)/, label: "location.$1" },
  { pattern: /\blocation\s*=[^=]/, label: "location =" },
];

const ALLOWED_INLINE_STYLE_PROPS = new Set(["transform", "width", "opacity"]);
const SATURATED_FILL_CLASSES = new Set([
  "g-fill-cobalt",
  "g-fill-coral",
  "g-fill-butter",
  "g-fill-pistachio",
]);
const ALLOWED_SVG_PAINT_VALUES = new Set(["none", "transparent", "currentcolor"]);

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

/**
 * Conta quantos elementos filhos diretos `<div class="g-root">` possui (ignorando `<script>`).
 */
function countRootDirectChildren(markupOnly: string): number {
  const withoutComments = markupOnly.replace(/<!--[\s\S]*?-->/g, "").trim();
  const rootMatch = withoutComments.match(/^<div\s+class="g-root[\s">][^>]*>/i);
  if (!rootMatch) return 0;

  const inner = withoutComments
    .slice(rootMatch[0].length)
    .replace(/<\/div\s*>\s*$/i, "");

  let depth = 0;
  let directChildren = 0;
  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9:-]*)\b[^>]*>/g;

  for (const match of inner.matchAll(tagRegex)) {
    const rawTag = match[0];
    const tagName = match[1].toLowerCase();
    const isClosing = rawTag.startsWith("</");
    const isSelfClosing = rawTag.endsWith("/>") || VOID_TAGS.has(tagName);

    if (!isClosing) {
      if (depth === 0) {
        directChildren++;
      }
      if (!isSelfClosing) {
        depth++;
      }
    } else if (depth > 0) {
      depth--;
    }
  }

  return directChildren;
}

function short(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  return cleaned.length > 40 ? `${cleaned.slice(0, 40)}…` : cleaned;
}

function stripScriptsAndStyles(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "");
}

function extractVisibleText(markupOnly: string): string {
  return markupOnly
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z0-9#]+;/gi, " ");
}

function getAttr(attrs: string, name: string): string | null {
  const match = attrs.match(
    new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"),
  );
  if (!match) return null;
  return match[1] ?? match[2] ?? "";
}

function isAllowedInlineProp(prop: string): boolean {
  const normalized = prop.trim().toLowerCase();
  return normalized.startsWith("--") || ALLOWED_INLINE_STYLE_PROPS.has(normalized);
}

/**
 * Lint determinístico v2 do HTML gerado pelo agente `interactive_lab`.
 * Retorna a lista de problemas (pt-BR); array vazio = aprovado.
 */
export function lintLabHtml(html: string): string[] {
  const issues: string[] = [];

  if (!html || html.trim().length === 0) {
    return ["O HTML está vazio."];
  }

  if (html.length > LAB_MAX_HTML_CHARS) {
    issues.push(
      `O HTML tem ${html.length} caracteres e ultrapassa o teto de ${LAB_MAX_HTML_CHARS}.`,
    );
  }

  const trimmed = html.trim();
  if (!/^<div\s+class="g-root[\s">]/i.test(trimmed)) {
    issues.push(
      `O fragmento deve começar com <div class="g-root">; recebido: "${short(trimmed)}".`,
    );
  }
  if (!trimmed.toLowerCase().endsWith("</div>")) {
    issues.push(
      `O fragmento deve terminar fechando a div raiz (</div>); recebido: "${short(trimmed.slice(-40))}".`,
    );
  }

  const markupOnly = stripScriptsAndStyles(trimmed);

  for (const tag of FORBIDDEN_TAGS) {
    const match = markupOnly.match(new RegExp(`<\\s*${tag}\\b[^>]*>`, "i"));
    if (match) {
      issues.push(`Tag proibida encontrada: "${short(match[0])}".`);
    }
  }

  // <input> é permitido apenas com type="range", com limite de até 3 sliders para não poluir o widget.
  let rangeInputCount = 0;
  for (const match of markupOnly.matchAll(/<\s*input\b([^>]*)>/gi)) {
    const typeVal = getAttr(match[1], "type")?.trim().toLowerCase();
    if (typeVal !== "range") {
      issues.push(
        `Apenas <input type="range"> é permitido (recebido: "${short(match[0])}").`,
      );
    } else {
      rangeInputCount++;
    }
  }
  if (rangeInputCount > 3) {
    issues.push(
      `Foram encontrados ${rangeInputCount} sliders (<input type="range">); use no máximo 3 controles para manter o visual compacto.`,
    );
  }

  // Limite de blocos verticais filhos diretos de .g-root (evita "página longa" com scroll).
  const rootChildrenCount = countRootDirectChildren(markupOnly);
  if (rootChildrenCount > 3) {
    issues.push(
      `<div class="g-root"> tem ${rootChildrenCount} blocos filhos diretos; use no máximo 3 blocos de primeiro nível (ex.: .g-controls + .g-scene/.g-split + .g-status/.g-toolbar) para o componente caber na tela sem scroll.`,
    );
  }

  // Blocos <style> livres são proibidos no Kit v2.
  const styleCount = (trimmed.match(/<style\b/gi) ?? []).length;
  if (styleCount > 0) {
    issues.push(
      `Blocos <style> não são permitidos no Glint Canvas Kit v2 (encontrados: ${styleCount}). Use apenas as classes do kit.`,
    );
  }

  const scriptCount = (trimmed.match(/<script\b/gi) ?? []).length;
  if (scriptCount > 1) {
    issues.push(`Foram encontrados ${scriptCount} blocos <script>; use no máximo um.`);
  }
  const scriptSrc = trimmed.match(/<script\b[^>]*\bsrc\s*=/i);
  if (scriptSrc) {
    issues.push(`<script> com src externo não é permitido: "${short(scriptSrc[0])}".`);
  }

  const inlineHandler = markupOnly.match(/\son[a-z]+\s*=\s*["']?[^\s>]{0,20}/i);
  if (inlineHandler) {
    issues.push(
      `Handler de evento inline não é permitido (use addEventListener no <script>): "${short(inlineHandler[0])}".`,
    );
  }

  const javascriptUrl = trimmed.match(/javascript:[^\s"'<>]{0,30}/i);
  if (javascriptUrl) {
    issues.push(`URL "javascript:" encontrada: "${short(javascriptUrl[0])}".`);
  }

  const externalRef = trimmed.match(
    /\b(?:src|href|action|formaction|xlink:href|poster)\s*=\s*["']?\s*(?:https?:|\/\/|data:)[^\s>"']{0,40}/i,
  );
  if (externalRef) {
    issues.push(`Referência externa não é permitida: "${short(externalRef[0])}".`);
  }

  // APIs de JS só são checadas dentro do <script>.
  const scriptSource = [
    ...trimmed.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi),
  ]
    .map((match) => match[1])
    .join("\n");

  for (const { pattern, label } of FORBIDDEN_JS_PATTERNS) {
    const match = scriptSource.match(pattern);
    if (match) {
      const resolvedLabel = label.includes("$1")
        ? label.replace("$1", match[1] ?? match[0])
        : label;
      issues.push(`API de JavaScript proibida: ${resolvedLabel} ("${short(match[0])}").`);
    }
  }

  if (/setInterval\s*\(/.test(scriptSource) && !/clearInterval\s*\(/.test(scriptSource)) {
    issues.push("setInterval usado sem clearInterval correspondente.");
  }

  // Validação de atributos style="..." inline: apenas transform, width, opacity e --*.
  for (const match of markupOnly.matchAll(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const styleValue = match[1] ?? match[2] ?? "";
    const externalUrlFn = styleValue.match(/url\(\s*["']?\s*(?:https?:|\/\/)[^)]{0,40}/i);
    if (externalUrlFn) {
      issues.push(`url() com recurso externo não é permitido: "${short(externalUrlFn[0])}".`);
    }
    for (const hexMatch of styleValue.matchAll(/#([0-9a-fA-F]{3,8})\b/g)) {
      const hex = hexMatch[1].toLowerCase();
      if (!LAB_ALLOWED_HEX.has(hex)) {
        issues.push(
          `Cor hex fora da paleta Glint: "#${hexMatch[1]}" (use classes do kit).`,
        );
      }
    }
    const rgbHsl = styleValue.match(/(?:rgba?|hsla?)\([^)]{0,30}/i);
    if (rgbHsl) {
      issues.push(`Função de cor literal não é permitida: "${short(rgbHsl[0])})".`);
    }
    for (const decl of styleValue.split(";")) {
      const cleanDecl = decl.trim();
      if (!cleanDecl) continue;
      const colonIdx = cleanDecl.indexOf(":");
      if (colonIdx === -1) continue;
      const prop = cleanDecl.slice(0, colonIdx).trim();
      if (!isAllowedInlineProp(prop)) {
        issues.push(
          `Propriedade CSS inline não permitida: "${prop}" (apenas transform, width, opacity e --* são aceitos).`,
        );
      }
    }
  }

  // Validação de fill/stroke hardcoded em atributos HTML/SVG (fecha brecha de cores nomeadas).
  for (const match of markupOnly.matchAll(
    /\b(fill|stroke)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
  )) {
    const attrName = match[1].toLowerCase();
    const val = (match[2] ?? match[3] ?? "").trim();
    const lowerVal = val.toLowerCase();
    const isArrowUrl = /^url\(#g-arrow[a-z-]*\)$/i.test(val);
    if (!ALLOWED_SVG_PAINT_VALUES.has(lowerVal) && !isArrowUrl) {
      issues.push(
        `Atributo ${attrName}="${short(val)}" não é permitido; use as classes .g-fill-* e .g-stroke-* do kit.`,
      );
    }
  }

  // Validação de <svg>: viewBox obrigatório com largura 420–640, sem width/height fixos,
  // anti-pilha-de-rects saturados e anti-arco-íris.
  for (const svgMatch of markupOnly.matchAll(/<svg\b([^>]*)>([\s\S]*?)<\/svg\s*>/gi)) {
    const attrs = svgMatch[1];
    const body = svgMatch[2];

    if (/\b(?:width|height)\s*=/i.test(attrs)) {
      issues.push(
        `Tag <svg> não deve ter atributos width/height fixos; use apenas viewBox.`,
      );
    }

    const viewBox = getAttr(attrs, "viewBox");
    if (!viewBox) {
      issues.push(`Tag <svg> deve declarar viewBox="0 0 w h" com largura entre 420 e 640.`);
    } else {
      const parts = viewBox.trim().split(/[\s,]+/).map(Number);
      const vbWidth = parts[2];
      const vbHeight = parts[3];
      if (parts.length !== 4 || !Number.isFinite(vbWidth) || vbWidth < 420 || vbWidth > 640) {
        issues.push(
          `viewBox="${viewBox}" fora da escala 1:1 permitida (largura deve ficar entre 420 e 640).`,
        );
      }
      if (parts.length === 4 && Number.isFinite(vbHeight) && vbHeight > 320) {
        issues.push(
          `viewBox="${viewBox}" tem altura ${vbHeight} (máximo permitido: 320) — mantenha o SVG horizontal/compacto para evitar scroll vertical.`,
        );
      }
    }

    let saturatedLargeRects = 0;
    const rectFillClasses = new Set<string>();

    for (const rectMatch of body.matchAll(/<rect\b([^>]*)>/gi)) {
      const rectAttrs = rectMatch[1];
      const classAttr = getAttr(rectAttrs, "class") ?? "";
      const classes = classAttr.split(/\s+/).filter(Boolean);
      const w = Number(getAttr(rectAttrs, "width") ?? "0");
      const h = Number(getAttr(rectAttrs, "height") ?? "0");

      for (const cls of classes) {
        if (cls.startsWith("g-fill-") && cls !== "g-fill-none") {
          rectFillClasses.add(cls);
        }
      }

      if (w >= 150 && h >= 36 && classes.some((cls) => SATURATED_FILL_CLASSES.has(cls))) {
        saturatedLargeRects++;
      }
    }

    if (saturatedLargeRects >= 3) {
      issues.push(
        `Detectados ${saturatedLargeRects} <rect> grandes com preenchimento saturado no SVG; use superfícies neutras (--g-white/--g-sand) e reserve cores saturadas para foco.`,
      );
    }

    if (rectFillClasses.size >= 4) {
      issues.push(
        `Detectado efeito arco-íris no SVG (${rectFillClasses.size} classes .g-fill-* distintas em <rect>); limite as cores à semântica do kit.`,
      );
    }
  }

  // Higiene editorial e anti-duplicação (Unslop).
  if (/<h1\b/i.test(markupOnly) || /<h2\b[^>]*\bclass\s*=\s*["'][^"']*\bg-title\b/i.test(markupOnly)) {
    issues.push(
      `Não repita título principal (<h1> ou <h2 class="g-title">) dentro do fragmento; o cabeçalho já fica fora do iframe.`,
    );
  }

  const visibleText = extractVisibleText(markupOnly);
  if (visibleText.includes("!")) {
    issues.push(
      `Evite pontos de exclamação ("!") no texto visível; mantenha tom editorial calmo.`,
    );
  }
  if (/\p{Extended_Pictographic}/u.test(visibleText)) {
    issues.push(`Emojis não são permitidos no texto visível do Interactive Lab.`);
  }

  return [...new Set(issues)];
}
