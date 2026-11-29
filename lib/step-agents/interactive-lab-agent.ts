import { generateText, Output } from "ai";
import { z } from "zod";
import { checkWithJev, models } from "@/lib/infra/llm";
import { lintLabHtml } from "@/lib/interactive-lab/lint";
import {
  buildInteractiveLabJevState,
  buildInteractiveLabPrompt,
  INTERACTIVE_LAB_JEV_INSTRUCTIONS,
  INTERACTIVE_LAB_SYSTEM_PROMPT,
  type InteractiveLabPromptInput,
} from "@/lib/interactive-lab/prompts";
import {
  InteractiveLabSchema,
  type InteractiveLabData,
} from "@/lib/interactive-lab/schema";

export type InteractiveLabModelKey = "lowCost" | "architect";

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
  lintIssues: string[];
  jevConfidence: number | null;
  jevApproved: boolean | null;
  error?: string;
}

export interface RunInteractiveLabResult {
  lab: InteractiveLabData;
  jevApproved: boolean;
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
  html: z.string().min(1),
});

const JEV_THRESHOLD = 0.7;

function stripHtmlFence(html: string): string {
  const trimmed = html.trim();
  const fenced = trimmed.match(/^```(?:html)?\s*\n([\s\S]*?)\n?```$/i);
  return (fenced ? fenced[1] : trimmed).trim();
}

interface LintPassingCandidate {
  lab: InteractiveLabData;
  confidence: number | null;
}

/**
 * Agente visual da tool `interactive_lab`: gera o fragmento HTML, valida com o
 * lint determinístico e só então submete ao Jev Judge (threshold 0.7). Se o Jev
 * reprovar todas as tentativas, retorna o melhor candidato que passou no lint
 * sinalizado com `jevApproved: false`. Se nenhum passou no lint, lança
 * `InteractiveLabGenerationError`.
 */
export async function runInteractiveLabAgent(
  input: RunInteractiveLabInput,
): Promise<RunInteractiveLabResult> {
  const modelKey: InteractiveLabModelKey = input.model ?? "lowCost";
  const maxAttempts = input.maxAttempts ?? 2;
  const attempts: InteractiveLabAttemptReport[] = [];

  let previousIssues: string[] | undefined;
  let bestCandidate: LintPassingCandidate | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const startedAt = Date.now();
    const report: InteractiveLabAttemptReport = {
      attempt,
      model: modelKey,
      durationMs: 0,
      htmlChars: 0,
      lintIssues: [],
      jevConfidence: null,
      jevApproved: null,
    };

    let raw: z.infer<typeof InteractiveLabLlmSchema>;
    try {
      const { output } = await generateText({
        model: models[modelKey],
        output: Output.object({
          schema: InteractiveLabLlmSchema,
          name: "InteractiveLabVisual",
          description:
            "Visual explicativo em HTML usando o Glint Canvas Kit.",
        }),
        system: INTERACTIVE_LAB_SYSTEM_PROMPT,
        prompt: buildInteractiveLabPrompt({ ...input, previousIssues }),
      });
      raw = { ...output, html: stripHtmlFence(output.html) };
    } catch (error) {
      report.durationMs = Date.now() - startedAt;
      report.error =
        error instanceof Error ? error.message : "Erro desconhecido na geração";
      attempts.push(report);
      previousIssues = [
        "A resposta anterior não veio no formato esperado (title, summary e html).",
      ];
      continue;
    }

    report.htmlChars = raw.html.length;

    const lintIssues = lintLabHtml(raw.html);
    if (lintIssues.length > 0) {
      report.durationMs = Date.now() - startedAt;
      report.lintIssues = lintIssues;
      attempts.push(report);
      previousIssues = lintIssues;
      continue;
    }

    const lab = InteractiveLabSchema.parse(raw);

    let jevApproved = false;
    let jevConfidence: number | null = null;
    try {
      const jev = await checkWithJev({
        state: buildInteractiveLabJevState({
          goal: input.goal,
          title: lab.title,
          summary: lab.summary,
          html: lab.html,
        }),
        instructions: INTERACTIVE_LAB_JEV_INSTRUCTIONS,
        threshold: JEV_THRESHOLD,
      });
      jevApproved = jev.approved;
      jevConfidence = jev.confidence;
    } catch {
      jevApproved = false;
      jevConfidence = null;
    }

    report.durationMs = Date.now() - startedAt;
    report.jevConfidence = jevConfidence;
    report.jevApproved = jevApproved;
    attempts.push(report);

    if (jevApproved) {
      return { lab, jevApproved: true, attempts };
    }

    if (
      !bestCandidate ||
      (jevConfidence ?? -1) > (bestCandidate.confidence ?? -1)
    ) {
      bestCandidate = { lab, confidence: jevConfidence };
    }

    previousIssues = [
      `O Jev Judge reprovou o visual (confiança ${(jevConfidence ?? 0).toFixed(2)}). Reforce: explicação específica do tema com termos reais, um único foco visual claro, nenhum pedido de resposta ao aluno e uso estrito das classes g- e das variáveis --g-*.`,
    ];
  }

  if (bestCandidate) {
    return { lab: bestCandidate.lab, jevApproved: false, attempts };
  }

  throw new InteractiveLabGenerationError(
    "Não foi possível gerar um visual válido.",
    attempts,
  );
}
