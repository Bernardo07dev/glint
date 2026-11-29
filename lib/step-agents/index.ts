import { runBlueprintAgent } from "./blueprint";
import { runConceptExplainerStepAgent } from "./concept-explainer-agent";
import {
  InteractiveLabGenerationError,
  runInteractiveLabAgent,
} from "./interactive-lab-agent";
import { runQuizAndWalkthroughAgent } from "./quiz-and-walkthrough-agent";
import {
  formatLearnerProfileSummary,
  type StepAgentTaskContext,
  type StepBlueprintItem,
  type StepsPlan,
  type TaskContent,
} from "./types";
import { runVideoStepAgent } from "./video-agent";
import type { InteractiveLabData } from "@/lib/interactive-lab/schema";

export * from "./blueprint";
export * from "./concept-explainer-agent";
export * from "./interactive-lab-agent";
export * from "./quiz-and-walkthrough-agent";
export * from "./types";
export * from "./video-agent";

async function resolveInteractiveLab(
  context: StepAgentTaskContext,
  step: StepBlueprintItem,
): Promise<InteractiveLabData | undefined> {
  try {
    const { lab } = await runInteractiveLabAgent({
      goal: step.goal,
      sessionTitle: context.title,
      refinedGoal: context.refinedGoal,
      learnerProfile: formatLearnerProfileSummary(context.executableMeta),
      model: "fast",
    });
    return lab;
  } catch (error) {
    console.warn(
      "[interactive_lab] geração falhou; step removido",
      JSON.stringify({
        taskKey: context.taskKey,
        attempts: error instanceof InteractiveLabGenerationError ? error.attempts : undefined,
        error: error instanceof Error ? error.message : String(error),
      }),
    );
    return undefined;
  }
}

/** Remove um step, devolve os minutos ao anterior e renumera stepId/order. */
function removeStep(stepsPlan: StepsPlan, stepId: string): StepsPlan {
  const index = stepsPlan.steps.findIndex((s) => s.stepId === stepId);
  const remaining = stepsPlan.steps.filter((s) => s.stepId !== stepId);
  if (remaining.length === 0) {
    throw new Error("O interactive_lab era o único step da sessão e não foi aprovado.");
  }
  const receiver = Math.max(0, index - 1);
  const freed = stepsPlan.steps[index].estimatedMinutes;
  return {
    ...stepsPlan,
    steps: remaining.map((s, i) => ({
      ...s,
      stepId: `step_${String(i + 1).padStart(2, "0")}`,
      order: i + 1,
      estimatedMinutes: i === receiver ? s.estimatedMinutes + freed : s.estimatedMinutes,
    })),
  };
}

export interface RunEnrichTaskPipelineOptions {
  onBlueprintReady?: (stepsPlan: StepsPlan) => Promise<void> | void;
}

export interface RunEnrichTaskPipelineResult {
  stepsPlan: StepsPlan;
  content: TaskContent;
  jevAlignmentScore: number;
}

/**
 * Pure 3-stage JIT pipeline for enriching a single `PlanTask`:
 * 1. Blueprint (`stepsPlan`)
 * 2. Parallel tool resolution (`video` + `concept_explainer` + `interactive_lab`)
 * 3. Quiz generation + `Tool -> Walkthrough` synthesis + Jev alignment score
 */
export async function runEnrichTaskPipeline(
  context: StepAgentTaskContext,
  options?: RunEnrichTaskPipelineOptions,
): Promise<RunEnrichTaskPipelineResult> {
  const stepsPlan = await runBlueprintAgent(context);
  if (options?.onBlueprintReady) {
    await options.onBlueprintReady(stepsPlan);
  }

  const videoStep = stepsPlan.steps.find((s) => s.tool === "video");
  const explainerStep = stepsPlan.steps.find(
    (s) => s.tool === "concept_explainer",
  );
  const labStep = stepsPlan.steps.find((s) => s.tool === "interactive_lab");

  const [video, conceptExplainer, interactiveLab] = await Promise.all([
    videoStep ? runVideoStepAgent({ context, step: videoStep }) : Promise.resolve(undefined),
    explainerStep
      ? runConceptExplainerStepAgent({ context, step: explainerStep })
      : Promise.resolve(undefined),
    labStep ? resolveInteractiveLab(context, labStep) : Promise.resolve(undefined),
  ]);

  const finalPlan =
    labStep && !interactiveLab ? removeStep(stepsPlan, labStep.stepId) : stepsPlan;

  const { taskContent, jevAlignmentScore } = await runQuizAndWalkthroughAgent({
    context,
    stepsPlan: finalPlan,
    resolvedTools: {
      ...(video ? { video } : {}),
      ...(conceptExplainer ? { concept_explainer: conceptExplainer } : {}),
      ...(interactiveLab ? { interactive_lab: interactiveLab } : {}),
    },
  });

  return {
    stepsPlan: finalPlan,
    content: taskContent,
    jevAlignmentScore,
  };
}
