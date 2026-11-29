import { generateText, Output } from "ai";
import { z } from "zod";
import { models } from "@/lib/infra/llm";
import { lintLabHtml } from "@/lib/interactive-lab/lint";
import {
  buildInteractiveLabPrompt,
  INTERACTIVE_LAB_SYSTEM_PROMPT,
  type InteractiveLabPromptInput,
} from "@/lib/interactive-lab/prompts";
import {
  InteractiveLabSchema,
  type InteractiveLabData,
} from "@/lib/interactive-lab/schema";

export type InteractiveLabModelKey = "lowCost" | "fast";

export const InteractiveLabDesignPlanSchema = z.object({
  archetype: z.enum(["manipulator", "comparator", "flow", "anatomy"]),
  visualMetaphor: z.string().min(10).max(180),
  interactionModel: z.string().min(10).max(180),
});

export type InteractiveLabDesignPlan = z.infer<
  typeof InteractiveLabDesignPlanSchema
>;

export interface RunInteractiveLabInput
  extends Omit<InteractiveLabPromptInput, "previousIssues"> {
  model?: InteractiveLabModelKey;
  maxAttempts?: number;
}

export interface InteractiveLabAttemptReport {
  attempt: number;
  model: InteractiveLabModelKey;
  durationMs: number;
  htmlChars: number;
  designPlan?: InteractiveLabDesignPlan;
  lintIssues: string[];
  error?: string;
}

export interface RunInteractiveLabResult {
  lab: InteractiveLabData;
  attempts: InteractiveLabAttemptReport[];
}

export class InteractiveLabGenerationError extends Error {
  constructor(
    message: string,
    public attempts: InteractiveLabAttemptReport[],
  ) {
    super(message);
    this.name = "InteractiveLabGenerationError";
  }
}

const InteractiveLabLlmSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  designPlan: InteractiveLabDesignPlanSchema,
  html: z.string().min(1),
});

function stripHtmlFence(html: string): string {
  const trimmed = html.trim();
  const fenced = trimmed.match(/^```(?:html)?\s*\n([\s\S]*?)\n?```$/i);
  return (fenced ? fenced[1] : trimmed).trim();
}

/**
 * Agente visual da tool `interactive_lab`: planeja o arquétipo via `designPlan`,
 * gera o fragmento HTML e valida com o lint determinístico v2.
 */
export async function runInteractiveLabAgent(
  input: RunInteractiveLabInput,
): Promise<RunInteractiveLabResult> {
  const modelKey: InteractiveLabModelKey = input.model ?? "fast";
  const maxAttempts = input.maxAttempts ?? 2;
  const attempts: InteractiveLabAttemptReport[] = [];

  let previousIssues: string[] | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const startedAt = Date.now();
    const report: InteractiveLabAttemptReport = {
      attempt,
      model: modelKey,
      durationMs: 0,
      htmlChars: 0,
      lintIssues: [],
    };

    let raw: z.infer<typeof InteractiveLabLlmSchema>;
    try {
      const { output } = await generateText({
        model: models[modelKey],
        output: Output.object({
          schema: InteractiveLabLlmSchema,
          name: "InteractiveLabVisual",
          description:
            "Visual explicativo interativo em HTML usando o Glint Canvas Kit v2.",
        }),
        system: INTERACTIVE_LAB_SYSTEM_PROMPT,
        prompt: buildInteractiveLabPrompt({ ...input, previousIssues }),
      });
      raw = { ...output, html: stripHtmlFence(output.html) };
      report.designPlan = raw.designPlan;
    } catch (error) {
      report.durationMs = Date.now() - startedAt;
      report.error =
        error instanceof Error ? error.message : "Erro desconhecido na geração";
      attempts.push(report);
      previousIssues = [
        "A resposta anterior não veio no formato esperado (title, summary, designPlan e html).",
      ];
      continue;
    }

    report.htmlChars = raw.html.length;
    report.lintIssues = lintLabHtml(raw.html);
    report.durationMs = Date.now() - startedAt;
    attempts.push(report);

    if (report.lintIssues.length === 0) {
      return {
        lab: InteractiveLabSchema.parse({
          title: raw.title,
          summary: raw.summary,
          html: raw.html,
        }),
        attempts,
      };
    }
    previousIssues = report.lintIssues;
  }

  throw new InteractiveLabGenerationError(
    "Não foi possível gerar um visual válido.",
    attempts,
  );
}
