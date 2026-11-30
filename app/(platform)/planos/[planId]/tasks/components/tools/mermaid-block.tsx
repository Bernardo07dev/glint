"use client";

import { useEffect, useId, useRef, useState } from "react";
import mermaid from "mermaid";

mermaid.initialize({
  startOnLoad: false,
  theme: "base",
  securityLevel: "loose",
  flowchart: {
    htmlLabels: true,
    curve: "monotoneY",
    nodeSpacing: 28,
    rankSpacing: 34,
    padding: 10,
    useMaxWidth: false,
  },
  themeVariables: {
    fontSize: "12.5px",
    primaryColor: "#EEF3FF",
    primaryBorderColor: "#6B97F2",
    primaryTextColor: "#2D3142",
    secondaryColor: "#FFF0E5",
    secondaryBorderColor: "#F28B74",
    secondaryTextColor: "#2D3142",
    tertiaryColor: "#F3EFE6",
    tertiaryBorderColor: "#646B82",
    tertiaryTextColor: "#2D3142",
    noteBkgColor: "#FFF0E5",
    noteBorderColor: "#F28B74",
    noteTextColor: "#2D3142",
    lineColor: "#7E869E",
    textColor: "#2D3142",
    mainBkg: "#EEF3FF",
    nodeBorder: "#6B97F2",
    clusterBkg: "#FFFDF8",
    clusterBorder: "#E6E0D3",
    edgeLabelBackground: "#F3EFE6",
    actorBkg: "#EEF3FF",
    actorBorder: "#6B97F2",
    actorTextColor: "#2D3142",
    actorLineColor: "#7E869E",
    signalColor: "#2D3142",
    signalTextColor: "#2D3142",
    labelBoxBkgColor: "#FFF0E5",
    labelBoxBorderColor: "#F28B74",
    labelTextColor: "#2D3142",
    loopTextColor: "#2D3142",
    fontFamily: "var(--font-jakarta), system-ui, sans-serif",
  },
});

function polishMermaidSvg(rawSvg: string): string {
  if (typeof window === "undefined") return rawSvg;
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawSvg, "image/svg+xml");
    const svgEl = doc.querySelector("svg");
    if (!svgEl) return rawSvg;

    // Ajusta escala para nunca ficar gigante na tela
    const viewBox = svgEl.getAttribute("viewBox");
    if (viewBox) {
      const parts = viewBox
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        const [, , vbW, vbH] = parts;
        const aspect = vbW / vbH;
        const targetMaxW = aspect < 0.95 ? Math.min(vbW, 640) : Math.min(vbW, 820);
        svgEl.removeAttribute("width");
        svgEl.removeAttribute("height");
        svgEl.setAttribute(
          "style",
          `width: 100%; max-width: ${Math.round(targetMaxW)}px; max-height: 560px; height: auto; display: block; margin: 0 auto;`,
        );
      }
    }

    // Estiliza nós com paleta Aquarela Viva (Início -> Decisão -> Etapa -> Conclusão)
    const nodes = Array.from(svgEl.querySelectorAll(".node"));
    const outcomeStartIdx = Math.max(1, nodes.length - Math.ceil(nodes.length / 3));

    nodes.forEach((node, idx) => {
      const polygon = node.querySelector("polygon");
      const shapes = node.querySelectorAll("rect, path.label-container, circle");

      if (polygon) {
        // Losango de decisão: Pêssego Coral
        polygon.setAttribute(
          "style",
          "fill: #FFF0E5 !important; stroke: #F08A73 !important; stroke-width: 1.75px !important; stroke-linejoin: round !important; filter: drop-shadow(0 2px 4px rgba(45,49,66,0.05));",
        );
        return;
      }

      const isStart = idx === 0;
      const isOutcome = idx >= outcomeStartIdx && nodes.length >= 3;

      const fill = isStart ? "#FFF7D6" : isOutcome ? "#EAF8EE" : "#EEF3FF";
      const stroke = isStart ? "#DFB434" : isOutcome ? "#58BF7E" : "#6B97F2";

      shapes.forEach((shape) => {
        if (shape.tagName.toLowerCase() === "rect") {
          shape.setAttribute("rx", "11");
          shape.setAttribute("ry", "11");
        }
        shape.setAttribute(
          "style",
          `fill: ${fill} !important; stroke: ${stroke} !important; stroke-width: 1.75px !important; filter: drop-shadow(0 2px 4px rgba(45,49,66,0.04));`,
        );
      });
    });

    // Arredonda os rótulos das arestas (Sim / Não)
    svgEl.querySelectorAll(".edgeLabel rect").forEach((rect) => {
      rect.setAttribute("rx", "6");
      rect.setAttribute("ry", "6");
      rect.setAttribute(
        "style",
        "fill: #F3EFE6 !important; stroke: #E2DDD2 !important; stroke-width: 1px !important;",
      );
    });

    return svgEl.outerHTML;
  } catch {
    return rawSvg;
  }
}

export function MermaidBlock({ chart }: { chart: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    mermaid
      .render(`mmd${rawId}`, chart.trim())
      .then(({ svg }) => {
        if (!cancelled && ref.current) {
          ref.current.innerHTML = polishMermaidSvg(svg);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [chart, rawId]);

  if (failed) {
    return (
      <pre className="my-4 overflow-x-auto rounded-2xl border border-[#2D3142]/8 bg-[#F3EFE6]/70 px-4 py-3.5 text-xs leading-relaxed text-[#2D3142]/80">
        <code>{chart}</code>
      </pre>
    );
  }

  return (
    <figure className="my-4 w-full overflow-hidden rounded-2xl border border-[#2D3142]/10 bg-[#FFFDF8] bg-[radial-gradient(#2D3142_0.65px,transparent_0.65px)] [background-size:14px_14px] bg-opacity-5">
      <div
        ref={ref}
        className="mermaid-diagram flex min-h-20 w-full items-center justify-center overflow-x-auto bg-[#FFFDF8]/92 px-4 py-4 sm:px-5 sm:py-5 [&_svg]:h-auto [&_svg]:max-w-full [&_foreignObject_div]:font-medium [&_foreignObject_div]:leading-snug [&_.edgeLabel]:rounded-md [&_.edgeLabel]:!bg-[#F3EFE6] [&_.edgeLabel]:px-1.5 [&_.edgeLabel]:py-0.5 [&_.edgeLabel]:text-[11px] [&_.edgeLabel]:font-medium [&_.edgeLabel]:!text-[#4F566B] [&_.edgePath_path]:!stroke-[#8A92A8] [&_.edgePath_path]:!stroke-[1.5px]"
      />
    </figure>
  );
}
