import { LAB_ALLOWED_HEX } from "./kit";
import { LAB_MAX_HTML_CHARS } from "./prompts";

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
  "input",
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

function short(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  return cleaned.length > 40 ? `${cleaned.slice(0, 40)}…` : cleaned;
}

function collectStyleContexts(html: string): string[] {
  const contexts: string[] = [];

  for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) {
    contexts.push(match[1]);
  }
  for (const match of html.matchAll(/\bstyle\s*=\s*"([^"]*)"/gi)) {
    contexts.push(match[1]);
  }
  for (const match of html.matchAll(/\bstyle\s*=\s*'([^']*)'/gi)) {
    contexts.push(match[1]);
  }
  for (const match of html.matchAll(
    /\b(?:fill|stroke|stop-color|color)\s*=\s*"([^"]*)"/gi,
  )) {
    contexts.push(match[1]);
  }
  for (const match of html.matchAll(
    /\b(?:fill|stroke|stop-color|color)\s*=\s*'([^']*)'/gi,
  )) {
    contexts.push(match[1]);
  }

  return contexts;
}

/**
 * Lint determinístico do HTML gerado pelo agente `interactive_lab`.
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

  for (const tag of FORBIDDEN_TAGS) {
    const match = trimmed.match(new RegExp(`<\\s*${tag}\\b[^>]*>`, "i"));
    if (match) {
      issues.push(`Tag proibida encontrada: "${short(match[0])}".`);
    }
  }

  const styleCount = (trimmed.match(/<style\b/gi) ?? []).length;
  if (styleCount > 1) {
    issues.push(`Foram encontrados ${styleCount} blocos <style>; use no máximo um.`);
  }

  const scriptCount = (trimmed.match(/<script\b/gi) ?? []).length;
  if (scriptCount > 1) {
    issues.push(`Foram encontrados ${scriptCount} blocos <script>; use no máximo um.`);
  }
  const scriptSrc = trimmed.match(/<script\b[^>]*\bsrc\s*=/i);
  if (scriptSrc) {
    issues.push(`<script> com src externo não é permitido: "${short(scriptSrc[0])}".`);
  }

  const inlineHandler = trimmed.match(/\son[a-z]+\s*=\s*["']?[^\s>]{0,20}/i);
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

  // APIs de JS só são checadas dentro do <script>: o texto visível pode citar
  // "WebSocket", "fetch()" ou "localStorage" ao explicar esses conceitos.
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

  for (const context of collectStyleContexts(trimmed)) {
    const externalUrlFn = context.match(/url\(\s*["']?\s*(?:https?:|\/\/)[^)]{0,40}/i);
    if (externalUrlFn) {
      issues.push(`url() com recurso externo não é permitido: "${short(externalUrlFn[0])}".`);
    }
    const importRule = context.match(/@import[^;]{0,40}/i);
    if (importRule) {
      issues.push(`@import não é permitido: "${short(importRule[0])}".`);
    }
    for (const hexMatch of context.matchAll(/#([0-9a-fA-F]{3,8})\b/g)) {
      const hex = hexMatch[1].toLowerCase();
      if (!LAB_ALLOWED_HEX.has(hex)) {
        issues.push(
          `Cor hex fora da paleta Glint: "#${hexMatch[1]}" (use var(--g-*) dos tokens).`,
        );
      }
    }
    const rgbHsl = context.match(/(?:rgba?|hsla?)\([^)]{0,30}/i);
    if (rgbHsl) {
      issues.push(`Função de cor literal não é permitida: "${short(rgbHsl[0])})".`);
    }
    const fontFamily = context.match(/font-family\s*:[^;]{0,40}/i);
    if (fontFamily) {
      issues.push(`font-family próprio não é permitido: "${short(fontFamily[0])}".`);
    }
  }

  return [...new Set(issues)];
}
