import type { Metadata } from "next";
import { PreviewAiClient } from "./preview-ai-client";

export const metadata: Metadata = {
  title: "Glint · Preview AI",
};

export default function PreviewAiPage() {
  return <PreviewAiClient />;
}
