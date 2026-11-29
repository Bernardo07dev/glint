"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Flask } from "@gravity-ui/icons";
import {
  buildLabDocument,
  LAB_HEIGHT_MESSAGE,
} from "@/lib/interactive-lab/document";
import type { InteractiveLabData } from "@/lib/interactive-lab/schema";

const MIN_IFRAME_HEIGHT = 160;
const MAX_IFRAME_HEIGHT = 1600;
const INITIAL_IFRAME_HEIGHT = 360;

export function InteractiveLab({ lab }: { lab: InteractiveLabData }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(INITIAL_IFRAME_HEIGHT);

  const frameId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const srcDoc = useMemo(
    () => buildLabDocument(lab.html, frameId),
    [lab.html, frameId],
  );

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as {
        type?: unknown;
        id?: unknown;
        height?: unknown;
      } | null;
      if (!data || data.type !== LAB_HEIGHT_MESSAGE || data.id !== frameId) {
        return;
      }
      if (typeof data.height !== "number" || !Number.isFinite(data.height)) {
        return;
      }
      setHeight(
        Math.min(
          MAX_IFRAME_HEIGHT,
          Math.max(MIN_IFRAME_HEIGHT, Math.round(data.height)),
        ),
      );
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frameId]);

  return (
    <article className="space-y-4">
      <header className="flex items-center gap-2.5 border-b border-[#2D3142]/8 pb-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#E8F0FE] text-[#5B8DEF]">
          <Flask className="size-4" />
        </span>
        <h3 className="font-display text-lg sm:text-xl font-medium leading-snug text-[#2D3142]">
          {lab.title}
        </h3>
      </header>

      <p className="max-w-[78ch] text-sm text-[#2D3142]/80">{lab.summary}</p>

      <div className="overflow-hidden rounded-2xl border border-[#2D3142]/10 bg-[#FFFFFF]">
        <iframe
          ref={iframeRef}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          title={lab.title}
          srcDoc={srcDoc}
          className="block w-full border-0"
          style={{ height }}
        />
      </div>
    </article>
  );
}
