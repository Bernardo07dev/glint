"use server";

import { getSessionUser } from "@/lib/auth/session";
import {
  InteractiveLabGenerationError,
  runInteractiveLabAgent,
  type InteractiveLabAttemptReport,
  type InteractiveLabModelKey,
  type RunInteractiveLabResult,
} from "@/lib/step-agents/interactive-lab-agent";

export interface PreviewLabState {
  status: "idle" | "success" | "error";
  goal?: string;
  sessionTitle?: string;
  model?: InteractiveLabModelKey;
  result?: RunInteractiveLabResult;
  attempts?: InteractiveLabAttemptReport[];
  error?: string;
  totalMs?: number;
}

const MIN_GOAL_CHARS = 5;
const MAX_GOAL_CHARS = 400;
const MAX_SESSION_TITLE_CHARS = 120;
const MODEL_KEYS: ReadonlySet<string> = new Set(["lowCost", "architect"]);

export async function generatePreviewLabAction(
  _prev: PreviewLabState,
  formData: FormData,
): Promise<PreviewLabState> {
  const user = await getSessionUser();
  if (!user) {
    return { status: "error", error: "Sessão expirada. Entre novamente." };
  }

  const goal = String(formData.get("goal") ?? "").trim();
  const sessionTitle = String(formData.get("sessionTitle") ?? "").trim();
  const modelRaw = String(formData.get("model") ?? "lowCost");
  const model: InteractiveLabModelKey = MODEL_KEYS.has(modelRaw)
    ? (modelRaw as InteractiveLabModelKey)
    : "lowCost";

  const base: PreviewLabState = {
    status: "idle",
    goal,
    sessionTitle,
    model,
  };

  if (goal.length < MIN_GOAL_CHARS || goal.length > MAX_GOAL_CHARS) {
    return {
      ...base,
      status: "error",
      error: `Descreva o objetivo do visual entre ${MIN_GOAL_CHARS} e ${MAX_GOAL_CHARS} caracteres.`,
    };
  }
  if (sessionTitle.length > MAX_SESSION_TITLE_CHARS) {
    return {
      ...base,
      status: "error",
      error: `O título da sessão deve ter no máximo ${MAX_SESSION_TITLE_CHARS} caracteres.`,
    };
  }

  const startedAt = Date.now();
  try {
    const result = await runInteractiveLabAgent({
      goal,
      sessionTitle: sessionTitle || undefined,
      model,
    });
    return {
      ...base,
      status: "success",
      result,
      totalMs: Date.now() - startedAt,
    };
  } catch (error) {
    if (error instanceof InteractiveLabGenerationError) {
      return {
        ...base,
        status: "error",
        error: error.message,
        attempts: error.attempts,
        totalMs: Date.now() - startedAt,
      };
    }
    console.error("[preview-ai] Falha ao gerar visual:", error);
    return {
      ...base,
      status: "error",
      error: "Algo deu errado ao gerar o visual. Tente novamente.",
      totalMs: Date.now() - startedAt,
    };
  }
}
