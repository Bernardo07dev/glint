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
      <header className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#E8F0FE] text-[#5B8DEF]">
            <Flask className="size-3.5" />
          </span>
          <h3 className="font-display text-base sm:text-lg font-medium leading-snug text-[#2D3142]">
            {lab.title}
          </h3>
        </div>
        <p className="text-xs sm:text-[13px] leading-relaxed text-[#646B82]">
          {lab.summary}
        </p>
      </header>

      <iframe
        ref={iframeRef}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        title={lab.title}
        srcDoc={srcDoc}
        className="block w-full border-0 bg-transparent"
        style={{ height }}
      />
    </article>
  );
}
