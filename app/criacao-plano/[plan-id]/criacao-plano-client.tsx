"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowRotateRight,
  Check,
  ChevronDown,
  Xmark,
} from "@gravity-ui/icons";
import type { PlanStage } from "@prisma/client";
import { getLoaderPhrases } from "@/app/api/plan/random-loaders";
import { AnimatedLogo } from "@/app/components/animated-logo";
import { PlanCreationAnimation } from "@/app/components/animations";
import { HoneycombLoader } from "@/app/components/honeycomb-loader";
import { MascotBee } from "@/app/components/mascot-bee";
import { QuestionRenderer } from "@/app/components/ai/question-renderer";
import { StepFlightTrail } from "@/app/components/ai/step-flight-trail";
import type {
  QuestionAnswer,
  QuestionPayload,
  StepProgress,
} from "@/app/components/ai/types";
import {
  formatAnswerToText,
  type PlanStructure,
} from "@/lib/agents/types";

interface CriacaoPlanoClientProps {
  plan: {
    id: string;
    stage: PlanStage;
    rawInput: string;
    refinedGoal: string | null;
  };
  loaderHeadlines: {
    planCreation: string;
    waitingFrontTap: string;
  };
}

interface PlanApiResponse {
  question?: QuestionPayload;
  stage?: PlanStage;
  refinedGoal?: string | null;
  stepProgress?: StepProgress | null;
  planStructure?: PlanStructure | null;
  error?: string;
}

const DAY_LABELS: Record<string, string> = {
  monday: "Seg",
  tuesday: "Ter",
  wednesday: "Qua",
  thursday: "Qui",
  friday: "Sex",
  saturday: "Sáb",
  sunday: "Dom",
};

interface ScheduleConflictSlot {
  dayOfWeek: string;
  startTime: string;
  durationMinutes: number;
}

const ADJUST_PLAN_QUESTION: QuestionPayload = {
  id: "adjust_plan_feedback",
  question: "O que você gostaria de mudar ou melhorar neste plano?",
  inputType: "single_choice",
  allowCustom: true,
  options: [
    {
      id: "more_practice",
      label: "Deixar as sessões mais práticas",
      description:
        "Menos teoria e mais mão na massa desde as primeiras aulas",
    },
    {
      id: "start_simpler",
      label: "Começar mais do básico",
      description: "Incluir passos mais fundamentais antes de avançar",
    },
    {
      id: "more_advanced",
      label: "Ir para pontos mais avançados",
      description: "Pular o básico e focar direto nos desafios mais complexos",
    },
    {
      id: "change_topics",
      label: "Mudar a ordem ou o foco dos temas",
      description: "Priorizar outros assuntos dentro do meu objetivo",
    },
  ],
};

interface TrailTaskItem {
  taskId: string;
  order: number;
  title: string;
  scheduleLabel: string;
}

function buildTrailTasks(planStructure: PlanStructure): TrailTaskItem[] {
  const sortedTasks = [...planStructure.tasks].sort(
    (a, b) => a.order - b.order,
  );

  return sortedTasks.map((task) => {
    const dayLabel =
      DAY_LABELS[task.schedule.dayOfWeek] ?? task.schedule.dayOfWeek;
    const parts = task.schedule.date.split("-");
    const dateShort =
      parts.length === 3 ? `${parts[2]}/${parts[1]}` : task.schedule.date;

    return {
      taskId: task.taskId,
      order: task.order,
      title: task.title,
      scheduleLabel: `${dayLabel} ${dateShort} · ${task.schedule.startTime}`,
    };
  });
}

function formatRoutinePace(planStructure: PlanStructure): string {
  const durations = planStructure.tasks
    .map((t) => t.schedule.durationMinutes)
    .filter((d) => d > 0);

  if (durations.length > 0) {
    const avgMinutes = Math.round(
      durations.reduce((sum, d) => sum + d, 0) / durations.length,
    );
    return `${avgMinutes} min por dia`;
  }

  return `${planStructure.routineContract.weeklyHours}h por semana`;
}

export function CriacaoPlanoClient({
  plan,
  loaderHeadlines,
}: CriacaoPlanoClientProps) {
  const router = useRouter();
  const [question, setQuestion] = useState<QuestionPayload | null>(null);
  const [stage, setStage] = useState<PlanStage>(plan.stage);
  const [refinedGoal, setRefinedGoal] = useState<string | null>(
    plan.refinedGoal,
  );
  const [stepProgress, setStepProgress] = useState<StepProgress | null>(null);
  const [planStructure, setPlanStructure] = useState<PlanStructure | null>(
    null,
  );
  const [isAdjustingPlan, setIsAdjustingPlan] = useState(false);
  const [lastAdjustAnswer, setLastAdjustAnswer] =
    useState<QuestionAnswer | null>(null);
  const [isCriteriaPopupOpen, setIsCriteriaPopupOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [awaitingAgent, setAwaitingAgent] = useState(false);
  const [scheduleConflicts, setScheduleConflicts] = useState<
    ScheduleConflictSlot[]
  >([]);
  const trailListRef = useRef<HTMLOListElement | null>(null);
  const trailItemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [beeY, setBeeY] = useState(0);
  const [trailEndY, setTrailEndY] = useState(0);
  const [nodeThresholds, setNodeThresholds] = useState<number[]>([]);
  const [isDescentComplete, setIsDescentComplete] = useState(false);

  const requestNextStep = useCallback(
    async (answer?: QuestionAnswer) => {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: plan.id,
          ...(answer ? { answer } : {}),
        }),
      });

      if (!response.ok) {
        throw new Error("Não foi possível continuar a criação do plano");
      }

      return (await response.json()) as PlanApiResponse;
    },
    [plan.id],
  );

  const runAndChain = useCallback(
    async (answer?: QuestionAnswer): Promise<PlanApiResponse> => {
      const data = await requestNextStep(answer);

      if (data.stage === "GENERATING_TASKS" && !data.planStructure) {
        setStage("GENERATING_TASKS");
        setQuestion(null);
        return requestNextStep();
      }

      return data;
    },
    [requestNextStep],
  );

  const applyApiResponse = useCallback((data: PlanApiResponse) => {
    if (data.stage) {
      setStage(data.stage);
    }
    if (data.refinedGoal !== undefined) {
      setRefinedGoal(data.refinedGoal);
    }
    if (data.stepProgress !== undefined) {
      setStepProgress(data.stepProgress);
    } else if (data.stage === "REFINING_GOAL") {
      setStepProgress(null);
    }

    if (data.planStructure) {
      setPlanStructure(data.planStructure);
      setQuestion(null);
      setAwaitingAgent(false);
      return;
    }

    if (data.question) {
      setQuestion(data.question);
      setAwaitingAgent(false);
    } else {
      setQuestion(null);
      setAwaitingAgent(true);
    }
  }, []);

  const loadInitialStep = useCallback(async () => {
    setError(null);
    setAwaitingAgent(false);
    setIsLoading(true);

    try {
      const data = await runAndChain();
      applyApiResponse(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Erro inesperado ao falar com o mentor";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [applyApiResponse, runAndChain]);

  const submitAnswer = useCallback(
    async (answer: QuestionAnswer) => {
      setError(null);
      setAwaitingAgent(false);
      setIsSubmitting(true);

      try {
        const data = await runAndChain(answer);
        applyApiResponse(data);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Erro inesperado ao falar com o mentor";
        setError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [applyApiResponse, runAndChain],
  );

  const handleAcceptPlan = useCallback(async () => {
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: plan.id,
          action: "accept_plan",
        }),
      });

      if (response.status === 409) {
        const data = (await response.json()) as {
          error?: string;
          conflicts?: ScheduleConflictSlot[];
        };
        setScheduleConflicts(data.conflicts ?? []);
        setIsSubmitting(false);
        return;
      }

      if (!response.ok) {
        throw new Error("Não foi possível confirmar seu plano");
      }

      const data = (await response.json()) as { redirectTo?: string };
      router.push(data.redirectTo ?? "/home");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Erro inesperado ao confirmar seu plano";
      setError(message);
      setIsSubmitting(false);
    }
  }, [plan.id, router]);

  const sendAdjustFeedback = useCallback(
    async (feedback: string, answer?: QuestionAnswer) => {
      setError(null);
      setLastAdjustAnswer(answer ?? null);
      setIsAdjustingPlan(false);
      setScheduleConflicts([]);
      setStage("GENERATING_TASKS");
      setIsSubmitting(true);

      try {
        const response = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planId: plan.id,
            action: "adjust_plan",
            feedback,
          }),
        });

        if (!response.ok) {
          throw new Error("Não foi possível ajustar seu plano");
        }

        const data = (await response.json()) as PlanApiResponse;
        setLastAdjustAnswer(null);
        applyApiResponse(data);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Erro inesperado ao ajustar seu plano";
        setError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [applyApiResponse, plan.id],
  );

  const handleAdjustPlanSubmit = useCallback(
    async (answer: QuestionAnswer) => {
      const feedback = formatAnswerToText(answer, ADJUST_PLAN_QUESTION);
      await sendAdjustFeedback(feedback, answer);
    },
    [sendAdjustFeedback],
  );

  const handleConflictAdjust = useCallback(async () => {
    const conflictList = scheduleConflicts
      .map(
        (slot) =>
          `${DAY_LABELS[slot.dayOfWeek] ?? slot.dayOfWeek} ${slot.startTime} (${slot.durationMinutes} min)`,
      )
      .join(", ");
    await sendAdjustFeedback(
      `Os horários gerados conflitam com outro plano ativo: ${conflictList}. Reagende essas sessões para outros dias ou horários livres, mantendo a rotina real do aluno.`,
    );
  }, [scheduleConflicts, sendAdjustFeedback]);

  useEffect(() => {
    let cancelled = false;

    requestNextStep()
      .then(async (firstData) => {
        if (cancelled) return;
        if (
          firstData.stage === "GENERATING_TASKS" &&
          !firstData.planStructure
        ) {
          setStage("GENERATING_TASKS");
          setQuestion(null);
          const secondData = await requestNextStep();
          if (!cancelled) {
            applyApiResponse(secondData);
          }
          return;
        }
        applyApiResponse(firstData);
      })
      .catch((err) => {
        if (cancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : "Erro inesperado ao falar com o mentor";
        setError(message);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyApiResponse, requestNextStep]);

  useEffect(() => {
    if (!planStructure) {
      setBeeY(0);
      setTrailEndY(0);
      setNodeThresholds([]);
      setIsDescentComplete(false);
      return;
    }

    let rafId = 0;

    const startAnimation = () => {
      const listEl = trailListRef.current;
      if (!listEl) return;

      const thresholds = planStructure.tasks.map((_, idx) => {
        const itemEl = trailItemRefs.current[idx];
        return itemEl ? itemEl.offsetTop + 14 : idx * 56 + 14;
      });

      const lastThreshold = thresholds[thresholds.length - 1] ?? 14;
      const finalY = Math.max(lastThreshold + 24, listEl.offsetHeight - 8);
      setNodeThresholds(thresholds);
      setTrailEndY(finalY);
      setBeeY(thresholds[0] ?? 14);
      setIsDescentComplete(false);

      const startY = thresholds[0] ?? 14;
      const distance = Math.max(0, finalY - startY);
      if (distance === 0) {
        setBeeY(finalY);
        setIsDescentComplete(true);
        return;
      }

      const duration = Math.min(
        2400,
        Math.max(1150, planStructure.tasks.length * 210),
      );
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const rawProgress = Math.min(1, Math.max(0, elapsed / duration));
        const eased =
          rawProgress < 0.25
            ? 2 * rawProgress * rawProgress
            : 1 - Math.pow(-2 * rawProgress + 2, 2) / 2;

        const currentY = startY + distance * eased;
        setBeeY(currentY);

        if (rawProgress < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          setBeeY(finalY);
          setIsDescentComplete(true);
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    const timeoutId = window.setTimeout(startAnimation, 60);

    return () => {
      window.clearTimeout(timeoutId);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [planStructure]);

  const renderCriteriaButton = (visibilityClassName: string) => {
    if (!planStructure) return null;

    return (
      <button
        type="button"
        aria-expanded={isCriteriaPopupOpen}
        onClick={() => setIsCriteriaPopupOpen((prev) => !prev)}
        className={`${visibilityClassName} items-center gap-1.5 rounded-full bg-white hover:bg-[#F5FCF7] border border-[#95E1B0]/70 hover:border-[#95E1B0] px-3 py-1.5 font-sans text-xs font-medium text-[#2D3142] transition-colors cursor-pointer shrink-0`}
      >
        <span className="size-4 rounded-full bg-[#95E1B0]/40 flex items-center justify-center shrink-0">
          <Check className="size-2.5 text-[#2B6E47]" />
        </span>
        <span className="text-[#2D3142]/80">
          {planStructure.objective.successCriteria.length} metas do plano
        </span>
        <ChevronDown
          className={`size-3.5 text-[#646B82] transition-transform duration-200 ${
            isCriteriaPopupOpen ? "rotate-180" : ""
          }`}
        />
      </button>
    );
  };

  const header = (
    <header className="sticky top-0 z-30 py-2.5 sm:py-3 bg-[#FFFDF8] w-full max-w-[1040px] mx-auto flex items-center justify-between gap-3">
      <AnimatedLogo className="hidden sm:block h-11 w-auto shrink-0" />

      {question && stepProgress && stepProgress.totalSteps > 0 && (
        <StepFlightTrail stepProgress={stepProgress} />
      )}

      <div className="flex items-center gap-2 shrink-0 ml-auto sm:ml-0">
        {planStructure &&
          !isAdjustingPlan &&
          !question &&
          !isLoading &&
          !isSubmitting &&
          renderCriteriaButton("inline-flex sm:hidden")}

        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-sans text-xs font-medium text-[#646B82] hover:text-[#2D3142] hover:bg-[#F3EFE6] transition-colors cursor-pointer"
        >
          <span>Pular por enquanto</span>
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </header>
  );

  if (isLoading || isSubmitting) {
    const isInitialNewPlanLoad =
      isLoading && !isSubmitting && stage === "REFINING_GOAL";

    if (isInitialNewPlanLoad) {
      return (
        <div className="fixed inset-0 z-50">
          <PlanCreationAnimation headline={loaderHeadlines.planCreation} />
        </div>
      );
    }

    return (
      <>
        {header}
        <div className="my-auto py-12 w-full max-w-2xl mx-auto flex justify-center">
          <HoneycombLoader phrases={getLoaderPhrases(stage)} />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        {header}
        <div className="my-auto py-12 w-full max-w-md mx-auto text-center">
          <MascotBee pose="curious" glasses className="w-20 h-20 mx-auto" />
          <p className="font-display text-xl font-medium text-[#2D3142]">
            Algo saiu do ritmo por aqui
          </p>
          <p className="font-sans text-sm text-[#646B82] mb-4 mt-1">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              onPress={() => {
                if (lastAdjustAnswer) {
                  void handleAdjustPlanSubmit(lastAdjustAnswer);
                  return;
                }
                void loadInitialStep();
              }}
              className="h-11 px-5 rounded-xl bg-[#FF9B85] hover:bg-[#ff8a70] font-sans text-[#FFFFFF] font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowRotateRight className="size-4" />
              <span>Tentar novamente</span>
            </Button>
            {planStructure && (
              <Button
                type="button"
                onPress={() => {
                  setError(null);
                  setLastAdjustAnswer(null);
                }}
                className="h-11 px-5 rounded-xl bg-[#F3EFE6] hover:bg-[#e8e2d5] font-sans text-[#2D3142] font-semibold text-sm transition-colors inline-flex items-center justify-center cursor-pointer"
              >
                Voltar para o plano
              </Button>
            )}
          </div>
        </div>
      </>
    );
  }

  if (question) {
    return (
      <>
        {header}
        <div className="mt-2 sm:my-auto py-2 sm:py-8 w-full max-w-2xl mx-auto space-y-6">
          <div key={question.id} className="animate-question-enter">
            <QuestionRenderer
              question={question}
              isSubmitting={isSubmitting}
              onSubmit={(answer) => void submitAnswer(answer)}
            />
          </div>
        </div>
      </>
    );
  }

  if (isAdjustingPlan) {
    return (
      <>
        {header}
        <div className="mt-6 sm:my-auto py-2 sm:py-8 w-full max-w-2xl mx-auto space-y-3 sm:space-y-5 animate-question-enter">
          <QuestionRenderer
            question={ADJUST_PLAN_QUESTION}
            isSubmitting={isSubmitting}
            secondaryAction={
              <Button
                type="button"
                isDisabled={isSubmitting}
                onPress={() => setIsAdjustingPlan(false)}
                className="h-9 px-4 rounded-lg bg-[#F3EFE6] hover:bg-[#e8e2d5] font-sans text-[#2D3142]/80 font-semibold text-xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <ArrowLeft className="size-3.5" />
                <span>Voltar para o plano</span>
              </Button>
            }
            onSubmit={(answer) => void handleAdjustPlanSubmit(answer)}
          />
        </div>
      </>
    );
  }

  if (planStructure) {
    const trailTasks = buildTrailTasks(planStructure);
    const routinePace = formatRoutinePace(planStructure);
    const weeklyHoursLabel = `${planStructure.routineContract.weeklyHours}h por semana`;

    return (
      <>
        {header}
        <div className="mt-3 sm:mt-6 py-2 pb-10 w-full max-w-xl mx-auto space-y-5 animate-question-enter">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-sans text-xs font-medium text-[#646B82]">
                Seu objetivo
              </p>
              {renderCriteriaButton("hidden sm:inline-flex")}
            </div>

            <h1 className="font-display text-lg sm:text-xl font-medium text-[#2D3142] leading-snug max-w-[55ch]">
              {planStructure.objective.clearGoal}
            </h1>

            {/* Compact Routine Pill */}
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0FE] px-2.5 py-1">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="size-3 shrink-0"
              >
                <path
                  d="M12 2 L14.4 9.6 L22 12 L14.4 14.4 L12 22 L9.6 14.4 L2 12 L9.6 9.6 Z"
                  fill="#FFE07D"
                />
              </svg>
              <p className="font-sans text-[11px] sm:text-xs font-medium text-[#5B8DEF] tabular-nums">
                <span>{weeklyHoursLabel}</span>
                <span className="mx-1 opacity-75">·</span>
                <span>{routinePace}</span>
              </p>
            </div>

            {/* Vertical Flight Trail */}
            <div className="relative pt-0 pb-8">
              <style>{`
                @keyframes trail-bee-idle {
                  0%, 100% { transform: translateY(0px); }
                  50% { transform: translateY(3px); }
                }
                @keyframes trail-wing-flap {
                  0%, 100% { transform: rotate(-18deg) scaleY(1); }
                  50% { transform: rotate(-8deg) scaleY(0.78); }
                }
              `}</style>

              {/* Top solid connector from pill to Node 1 */}
              <span
                aria-hidden="true"
                className="absolute left-4 -translate-x-1/2 -top-2.5 h-6 w-0.5 bg-[#5B8DEF]"
              />

              {/* Faint background guide dotted line for the full trail */}
              {trailEndY > 8 && (
                <span
                  aria-hidden="true"
                  style={{ height: `${Math.max(0, trailEndY - 8)}px` }}
                  className="absolute left-4 -translate-x-1/2 top-[14px] border-l-2 border-dotted border-[#2D3142]/12 pointer-events-none"
                />
              )}

              {/* Active coral dotted line drawn progressively by the descending bee */}
              {beeY > 8 && (
                <span
                  aria-hidden="true"
                  style={{ height: `${Math.max(0, beeY - 8)}px` }}
                  className="absolute left-4 -translate-x-1/2 top-[14px] border-l-2 border-dotted border-[#FF9B85] pointer-events-none"
                />
              )}

              <ol ref={trailListRef} className="relative">
                {trailTasks.map((task, index) => {
                  const isFirst = index === 0;
                  const threshold = nodeThresholds[index] ?? index * 56 + 14;
                  const isUnlocked =
                    isFirst || isDescentComplete || beeY >= threshold - 4;

                  return (
                    <li
                      key={task.taskId}
                      ref={(el) => {
                        trailItemRefs.current[index] = el;
                      }}
                      className="relative pl-10"
                    >
                      {/* Node circle centered on left-4 */}
                      {isFirst ? (
                        <span
                          aria-hidden="true"
                          className="absolute left-4 -translate-x-1/2 top-3.5 -translate-y-1/2 size-3.5 rounded-full bg-[#5B8DEF] ring-[4px] ring-[#E8F0FE] z-10"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`absolute left-4 -translate-x-1/2 top-3.5 -translate-y-1/2 size-3 rounded-full border-2 transition-all duration-300 z-10 ${
                            isUnlocked
                              ? "bg-[#FFFDF8] border-[#5B8DEF] scale-100 ring-2 ring-[#E8F0FE]"
                              : "bg-[#F3EFE6] border-[#646B82]/35 scale-75"
                          }`}
                        />
                      )}

                      <div
                        className={`pt-1 pb-4 transition-all duration-300 ${
                          isUnlocked
                            ? "opacity-100 translate-x-0"
                            : "opacity-35 translate-x-1"
                        }`}
                      >
                        <p className="font-sans text-[11px] font-medium text-[#646B82] tabular-nums">
                          <span>Sessão {task.order}</span>
                          <span className="mx-1 text-[#646B82]/70">·</span>
                          {isFirst ? (
                            <span className="font-semibold text-[#5B8DEF]">
                              agora
                            </span>
                          ) : (
                            <span>{task.scheduleLabel}</span>
                          )}
                        </p>
                        <p className="font-sans text-sm sm:text-[15px] font-semibold text-[#2D3142] leading-snug mt-0.5">
                          {task.title}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Single continuous descending & landing Profile Bee centered on left-4 */}
              {trailEndY > 0 && (
                <div
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(-50%, ${beeY}px, 0)`,
                  }}
                  className="absolute left-4 top-0 z-20 pointer-events-none will-change-transform"
                >
                  <svg
                    viewBox="-18 -4 36 36"
                    className={`w-9 h-9 overflow-visible ${
                      isDescentComplete
                        ? "animate-[trail-bee-idle_2.4s_ease-in-out_infinite]"
                        : ""
                    }`}
                  >
                    {/* Translated so the bee levels horizontally at the end */}
                    <g
                      style={{
                        transform: isDescentComplete
                          ? "translate(2px, 10px) rotate(0deg)"
                          : "translate(6.9px, 11px) rotate(58deg)",
                      }}
                      className="transition-transform duration-500 ease-out"
                    >
                      <ellipse
                        cx="-2"
                        cy="-12"
                        rx="7.5"
                        ry="4.6"
                        fill="#95E1B0"
                        transform="rotate(-18 -2 -12)"
                      />
                      <ellipse
                        cx="3"
                        cy="-11"
                        rx="6.2"
                        ry="3.8"
                        transform="rotate(-8 3 -11)"
                        fill="#95E1B0"
                        opacity="0.88"
                      />
                      <rect
                        x="-13"
                        y="-8.5"
                        width="26"
                        height="17"
                        rx="8.5"
                        fill="#FFE07D"
                      />
                      <path
                        d="M -4 -8.2 L -4 8.2 M 2.5 -8.2 L 2.5 8.2"
                        stroke="#5B8DEF"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      />
                      <circle cx="8.2" cy="-1.4" r="1.7" fill="#2D3142" />
                      <path
                        d="M 7.5 2.4 Q 9.3 3.9 10.8 2.2"
                        fill="none"
                        stroke="#2D3142"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 10.5 -5.8 Q 14.5 -10.5 17.5 -8.2"
                        fill="none"
                        stroke="#2D3142"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      <circle cx="17.8" cy="-8.1" r="2" fill="#FF9B85" />
                    </g>
                  </svg>
                </div>
              )}
            </div>
          </div>

          {scheduleConflicts.length > 0 && (
            <div className="rounded-2xl border border-[#FF9B85] bg-[#FFF0E5] p-4 space-y-3">
              <p className="font-sans text-sm font-semibold text-[#2D3142]">
                Estes horários já estão reservados por outro plano seu:
              </p>
              <ul className="space-y-1">
                {scheduleConflicts.map((slot) => (
                  <li
                    key={`${slot.dayOfWeek}-${slot.startTime}`}
                    className="font-sans text-xs text-[#646B82] tabular-nums"
                  >
                    {DAY_LABELS[slot.dayOfWeek] ?? slot.dayOfWeek} ·{" "}
                    {slot.startTime} · {slot.durationMinutes} min
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                isDisabled={isSubmitting}
                onPress={() => void handleConflictAdjust()}
                className="h-9 px-4 rounded-lg bg-[#FF9B85] hover:bg-[#ff8a70] font-sans text-[#FFFFFF] font-semibold text-xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowRotateRight className="size-3.5" />
                <span>Ajustar cronograma</span>
              </Button>
            </div>
          )}

          <div className="flex flex-row items-center gap-2.5 sm:gap-3 pt-1">
            <Button
              type="button"
              isDisabled={isSubmitting}
              onPress={() => setIsAdjustingPlan(true)}
              className="flex-1 sm:flex-initial h-11 px-4 sm:px-5 rounded-xl bg-[#F3EFE6] hover:bg-[#e8e2d5] font-sans text-[#2D3142] font-semibold text-xs sm:text-sm transition-colors inline-flex items-center justify-center cursor-pointer"
            >
              Recusar e ajustar
            </Button>

            <Button
              type="button"
              isDisabled={isSubmitting}
              onPress={() => void handleAcceptPlan()}
              className="flex-1 sm:flex-initial h-11 px-4 sm:px-6 rounded-xl bg-[#FF9B85] hover:bg-[#ff8a70] font-sans text-[#FFFFFF] font-semibold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Aceitar plano</span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>

        {isCriteriaPopupOpen && (
          <>
            <div
              className="fixed inset-0 z-40 bg-[#2D3142]/15 backdrop-blur-[1px]"
              onClick={() => setIsCriteriaPopupOpen(false)}
              aria-hidden="true"
            />
            <aside
              role="dialog"
              aria-label="Metas do plano"
              className="fixed top-20 left-4 right-4 sm:left-auto sm:top-20 sm:right-8 sm:w-96 z-50 rounded-2xl bg-[#FFFFFF] border-2 border-[#5B8DEF]/30 shadow-lg p-5 space-y-3 max-h-[75vh] overflow-y-auto animate-question-enter"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-medium text-[#2D3142]">
                  O que você vai conquistar
                </h2>
                <button
                  type="button"
                  aria-label="Fechar metas do plano"
                  onClick={() => setIsCriteriaPopupOpen(false)}
                  className="p-1 rounded-lg text-[#646B82] hover:text-[#2D3142] hover:bg-[#F3EFE6] transition-colors cursor-pointer"
                >
                  <Xmark className="size-4" />
                </button>
              </div>

              <ul className="space-y-2.5">
                {planStructure.objective.successCriteria.map((criterion) => (
                  <li
                    key={criterion}
                    className="flex items-start gap-2.5 font-sans font-medium text-xs leading-relaxed text-[#2D3142]/80"
                  >
                    <span className="mt-0.5 size-5 rounded-full bg-[#95E1B0]/35 flex items-center justify-center shrink-0">
                      <Check className="size-3.5 text-[#2D3142]" />
                    </span>
                    <span>{criterion}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </>
        )}
      </>
    );
  }

  if (awaitingAgent) {
    return (
      <>
        {header}
        <div className="my-auto py-12 w-full max-w-xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center">
            <MascotBee
              pose="curious"
              glasses
              lookAtUser
              className="w-20 h-20 shrink-0"
            />
            <div>
              <h1 className="font-display text-2xl font-medium text-[#2D3142]">
                Objetivo definido
              </h1>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFFFFF] border border-[#2D3142]/10 p-5 space-y-2">
            <p className="font-sans text-xs font-medium text-[#646B82]">
              Seu objetivo
            </p>
            <p className="font-sans text-sm leading-relaxed text-[#2D3142]">
              {refinedGoal ?? plan.rawInput}
            </p>
          </div>
        </div>
      </>
    );
  }

  return header;
}
