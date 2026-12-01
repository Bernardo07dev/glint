"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronsCollapseUpRight,
  ChevronsExpandUpRight,
  CircleCheck,
  CircleQuestion,
  Flag,
  Flask,
  Target,
  Video,
} from "@gravity-ui/icons";
import { MascotBee } from "@/app/components/mascot-bee";
import { BeeHelperPanel, type BeeMessage } from "./bee-helper-panel";
import type { LiveQuizState } from "./recall-quiz";
import type { SessionStepData, ToolId } from "./types";

const TOOL_META: Record<ToolId, { label: string; icon: typeof Video }> = {
  video: { label: "Vídeo guiado", icon: Video },
  concept_explainer: { label: "Guia do mentor", icon: BookOpen },
  interactive_lab: { label: "Visual interativo", icon: Flask },
  active_recall_quiz: { label: "Quiz de fixação", icon: CircleQuestion },
};

const PHASE_LABEL: Record<SessionStepData["phase"], string> = {
  consume: "Consumo",
  practice: "Prática",
};

const STEP_INFO = [
  { id: "objective", label: "Objetivo deste passo", icon: Target },
  { id: "deliverable", label: "O que você precisa alcançar", icon: Flag },
] as const;

export interface GateNotice {
  type: "quiz";
  message: string;
  key: number;
}

interface SessionStepProps {
  planId: string;
  taskKey: string;
  taskTitle: string;
  step: SessionStepData;
  stepIndex: number;
  totalSteps: number;
  gateNotice?: GateNotice | null;
  quizState?: LiveQuizState;
  children: (videoSummary: ReactNode) => ReactNode;
  onSelectStep?: (index: number) => void;
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextPrimary?: boolean;
}

function StepTrail({
  stepIndex,
  totalSteps,
  onSelectStep,
}: {
  stepIndex: number;
  totalSteps: number;
  onSelectStep?: (index: number) => void;
}) {
  const progressRatio = totalSteps > 1 ? stepIndex / (totalSteps - 1) : 1;
  // Borda progressiva vertical da pill: começa abraçando o 1º passo e chega a 100% no último
  const borderFillPct =
    totalSteps > 1 ? Math.round(18 + progressRatio * 82) : 100;

  return (
    <div className="relative inline-flex flex-col items-center overflow-hidden rounded-full bg-[#2D3142]/10 p-[2px]">
      {/* Borda azul vertical com degradê suave na ponta (fecha sólida em 100%) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 transition-[height] duration-500 ease-[cubic-bezier(0.34,1.2,0.64,1)]"
        style={{
          height: `${borderFillPct}%`,
          background:
            borderFillPct >= 100
              ? "#5B8DEF"
              : "linear-gradient(180deg, #5B8DEF 0%, #5B8DEF 76%, rgba(91,141,239,0) 100%)",
        }}
      />

      <div className="relative z-10 inline-flex w-9 flex-col items-center gap-3 rounded-full bg-[#F3EFE6] py-3.5">
        <div
          className="relative flex h-36 w-6 flex-col items-center justify-between"
          role="progressbar"
          aria-label="Progresso da sessão"
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-valuenow={stepIndex + 1}
        >
          {/* Trilha base vertical arredondada */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-2.5 left-1/2 w-1 -translate-x-1/2 rounded-full bg-[#2D3142]/10"
          />

          {/* Preenchimento azul vertical animado (sobe e desce suavemente) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-1/2 w-1 -translate-x-1/2 rounded-full bg-[#5B8DEF] transition-[height] duration-500 ease-[cubic-bezier(0.34,1.2,0.64,1)]"
            style={{ height: `calc((100% - 20px) * ${progressRatio})` }}
          />

          {/* Nós clicáveis dos steps */}
          {Array.from({ length: totalSteps }).map((_, i) => {
            const isCurrent = i === stepIndex;
            const isPast = i < stepIndex;

            const nodeVisual = (
              <span
                className={`flex size-3.5 items-center justify-center rounded-full transition-all duration-300 ${
                  isCurrent
                    ? "scale-0 opacity-0"
                    : isPast
                      ? "bg-[#95E1B0] text-[#1F5134]"
                      : "border border-[#2D3142]/15 bg-white"
                }`}
              >
                {isPast && <Check className="size-2.5 stroke-[3]" />}
              </span>
            );

            if (onSelectStep) {
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onSelectStep(i)}
                  aria-label={`Ir para o passo ${i + 1}`}
                  aria-current={isCurrent ? "step" : undefined}
                  title={`Passo ${i + 1}`}
                  className="relative z-10 flex size-5 items-center justify-center rounded-full transition-transform hover:scale-115 cursor-pointer"
                >
                  {nodeVisual}
                </button>
              );
            }

            return (
              <span
                key={i}
                className="relative z-10 flex size-5 items-center justify-center"
              >
                {nodeVisual}
              </span>
            );
          })}

          {/* Abelhinha deslizando verticalmente entre os steps */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 z-20 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#5B8DEF]/30 bg-[#FFFDF8] shadow-[0_2px_8px_rgba(45,49,66,0.10)] transition-[top] duration-500 ease-[cubic-bezier(0.34,1.2,0.64,1)]"
            style={{
              top: `calc(10px + (100% - 20px) * ${progressRatio})`,
            }}
          >
            <MascotBee pose="standard" className="h-5 w-6 shrink-0" />
          </span>
        </div>

        <span className="shrink-0 text-[10px] font-semibold tabular-nums text-[#646B82]">
          {stepIndex + 1}/{totalSteps}
        </span>
      </div>
    </div>
  );
}

export function SessionStep({
  planId,
  taskKey,
  taskTitle,
  step,
  stepIndex,
  totalSteps,
  gateNotice,
  quizState,
  children,
  onSelectStep,
  onBack,
  onNext,
  nextLabel = "Próximo passo",
  nextPrimary = true,
}: SessionStepProps) {
  const [openInfo, setOpenInfo] = useState<"objective" | "deliverable" | null>(
    null,
  );
  const [mobileBeeOpen, setMobileBeeOpen] = useState(false);
  const [beeMessages, setBeeMessages] = useState<BeeMessage[]>([]);

  // Largura redimensionável do painel esquerdo (%) + colapso / modo tela cheia
  const [leftWidthPct, setLeftWidthPct] = useState(38);
  const [isDragging, setIsDragging] = useState(false);
  const [leftCollapsed, setLeftCollapsed] = useState(true);
  const [contentFullscreen, setContentFullscreen] = useState(false);
  const [browserFullscreen, setBrowserFullscreen] = useState(false);

  const infoRef = useRef<HTMLDivElement | null>(null);

  // Fecha o dropdown de objetivo/resultado ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!openInfo) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!infoRef.current?.contains(e.target as Node)) setOpenInfo(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenInfo(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openInfo]);

  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const leftAsideRef = useRef<HTMLElement | null>(null);
  const leftWidthPctRef = useRef(leftWidthPct);
  useEffect(() => {
    leftWidthPctRef.current = leftWidthPct;
  }, [leftWidthPct]);

  const tool = TOOL_META[step.toolRef];
  const ToolIcon = tool?.icon;

  // Drag handle estilo LeetCode para redimensionar as colunas em 60fps direto no DOM
  useEffect(() => {
    if (!isDragging) return;

    let rafId: number | null = null;

    const handleMouseMove = (e: MouseEvent) => {
      if ((e.buttons & 1) === 0) {
        setLeftWidthPct(leftWidthPctRef.current);
        setIsDragging(false);
        return;
      }

      if (rafId !== null) return;
      const clientX = e.clientX;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const container = splitContainerRef.current;
        const aside = leftAsideRef.current;
        if (!container || !aside) return;
        const rect = container.getBoundingClientRect();
        const rawPct = ((clientX - rect.left) / rect.width) * 100;
        const clamped = Math.min(62, Math.max(24, rawPct));
        leftWidthPctRef.current = clamped;
        aside.style.width = `${clamped}%`;
      });
    };

    const stopDragging = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      setLeftWidthPct(leftWidthPctRef.current);
      setIsDragging(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", stopDragging);
    window.addEventListener("blur", stopDragging);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", stopDragging);
      window.removeEventListener("blur", stopDragging);
    };
  }, [isDragging]);

  // Sincroniza estado do Fullscreen nativo do navegador
  useEffect(() => {
    const onFsChange = () => {
      setBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleBrowserFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback caso o browser bloqueie Fullscreen API
      setContentFullscreen((prev) => !prev);
    }
  }, []);

  const summarySection = (
    <div
      id="step-summary"
      ref={infoRef}
      className="flex flex-wrap items-center gap-2"
    >
      <span className="rounded-lg bg-[#F3EFE6] px-2.5 py-1 text-xs font-medium text-[#646B82]">
        {PHASE_LABEL[step.phase]}
      </span>
      <span className="rounded-lg bg-[#FFE07D]/45 px-2.5 py-1 text-xs font-semibold tabular-nums text-[#2D3142]">
        ~{step.estimatedMinutes} min
      </span>

      <div className="ml-auto flex items-center gap-1.5">
        {STEP_INFO.map(({ id, label, icon: Icon }) => {
          const isOpen = openInfo === id;
          return (
            <div key={id} className="relative">
              <button
                type="button"
                onClick={() => setOpenInfo(isOpen ? null : id)}
                aria-expanded={isOpen}
                aria-controls={`step-info-${id}`}
                aria-label={label}
                title={label}
                className={`inline-flex size-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  isOpen
                    ? "border-[#5B8DEF]/30 bg-[#E8F0FE] text-[#3E6FD6]"
                    : "border-[#2D3142]/10 bg-white text-[#2D3142]/85 hover:bg-[#F3EFE6]"
                }`}
              >
                <Icon className="size-3.5" />
              </button>

              {isOpen && (
                <div
                  id={`step-info-${id}`}
                  className="absolute right-0 top-full z-30 mt-1.5 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-[#2D3142]/10 bg-white px-3.5 py-3 shadow-[0_8px_24px_-10px_rgba(45,49,66,0.18)]"
                >
                  <p className="mb-1 text-[11px] font-semibold text-[#2D3142]">
                    {label}
                  </p>
                  <p className="text-[13px] leading-[1.6] text-[#2D3142]/85">
                    {id === "objective" ? step.objective : step.deliverable}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const showLeftColumn = !leftCollapsed && !contentFullscreen;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#F3EFE6]/65 text-[#2D3142]">
      {/* TOP BAR ESTILO LEETCODE */}
      <header className="flex h-13 shrink-0 items-center justify-between gap-2 sm:gap-3 bg-[#F7F3ED] px-3 sm:px-4">
        {/* Esquerda: Voltar + Título da Task */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <Link
            href={`/planos/${planId}`}
            title="Voltar ao plano"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#2D3142]/10 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2D3142] shadow-2xs transition-colors hover:border-[#5B8DEF]/35 hover:bg-[#E8F0FE] hover:text-[#3E6FD6] cursor-pointer"
          >
            <ArrowLeft className="size-3.5 shrink-0" />
            <span className="hidden sm:inline">Plano</span>
          </Link>

          <div className="h-4 w-px bg-[#2D3142]/10 hidden sm:block shrink-0" />

          <h1
            className="truncate font-display text-sm sm:text-base font-semibold tracking-tight text-[#2D3142]"
            title={taskTitle}
          >
            {taskTitle}
          </h1>
        </div>

        {/* Direita: Controles de Passo agrupados + Modo Tela Cheia */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="inline-flex items-center gap-1 rounded-2xl border border-[#2D3142]/10 bg-white/95 p-1 shadow-2xs">
            <button
              type="button"
              onClick={onBack}
              disabled={!onBack}
              title="Passo anterior"
              aria-label="Passo anterior"
              className="inline-flex size-7 items-center justify-center rounded-xl bg-[#E8F0FE]/80 text-[#3E6FD6] transition-colors hover:bg-[#D8E7FE] cursor-pointer disabled:bg-[#F3EFE6] disabled:text-[#646B82]/45 disabled:hover:bg-[#F3EFE6] disabled:cursor-not-allowed"
            >
              <ArrowLeft className="size-3.5" />
            </button>

            <span className="shrink-0 px-1.5 sm:px-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#2D3142]">
              <span className="hidden sm:inline text-[#646B82] font-medium">
                Passo{" "}
              </span>
              {stepIndex + 1}
              <span className="text-[#646B82]/60 font-normal">/</span>
              {totalSteps}
            </span>

            {onNext && (
              <button
                type="button"
                onClick={onNext}
                title={nextLabel}
                aria-label={nextLabel}
                className={`inline-flex h-7 items-center justify-center gap-1 rounded-xl px-2.5 sm:px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  nextPrimary
                    ? "bg-[#FF8C73] text-white shadow-xs hover:bg-[#F27A60]"
                    : "bg-[#E8F0FE] text-[#3E6FD6] hover:bg-[#D8E7FE]"
                }`}
              >
                <span className="sm:hidden">
                  {stepIndex + 1 < totalSteps ? "Próximo" : "Concluir"}
                </span>
                <span className="hidden sm:inline">{nextLabel}</span>
                {stepIndex + 1 < totalSteps ? (
                  <ArrowRight className="size-3.5 shrink-0" />
                ) : (
                  <CircleCheck className="size-3.5 shrink-0" />
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => void toggleBrowserFullscreen()}
            title={
              browserFullscreen ? "Sair da tela cheia (F11)" : "Modo Tela Cheia"
            }
            aria-label={
              browserFullscreen ? "Sair da tela cheia" : "Ativar Modo Tela Cheia"
            }
            className={`hidden lg:inline-flex size-8 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              browserFullscreen
                ? "border-[#5B8DEF]/35 bg-[#E8F0FE] text-[#3E6FD6]"
                : "border-[#2D3142]/10 bg-white text-[#646B82] hover:bg-[#F3EFE6] hover:text-[#2D3142]"
            }`}
          >
            {browserFullscreen ? (
              <ChevronsCollapseUpRight className="size-4" />
            ) : (
              <ChevronsExpandUpRight className="size-4" />
            )}
          </button>
        </div>
      </header>

      {/* WORKSPACE SPLIT-SCREEN (ESTILO LEETCODE) */}
      <div
        ref={splitContainerRef}
        className={`relative flex flex-1 min-h-0 w-full gap-0 p-0 sm:px-2.5 sm:pb-2.5 sm:pt-0 ${
          isDragging ? "select-none cursor-col-resize" : ""
        }`}
      >
        {/* BOTÃO CIRCULAR FLUTUANTE QUANDO O PAINEL ESQUERDO ESTÁ RECOLHIDO (DESKTOP) */}
        <div
          aria-hidden={showLeftColumn}
          className={`hidden lg:flex flex-col items-center self-start transition-all duration-300 ease-out ${
            showLeftColumn
              ? "w-0 overflow-hidden opacity-0 pointer-events-none mr-0"
              : "w-11 opacity-100 mr-2.5 pt-0.5"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setContentFullscreen(false);
              setLeftCollapsed(false);
            }}
            title="Abrir Bee IA"
            aria-label="Abrir Bee IA"
            className="relative flex size-10 items-center justify-center rounded-full border border-[#FFE07D]/80 bg-[#FFFDF8] shadow-[0_0_18px_2px_rgba(255,224,125,0.65),0_4px_12px_-4px_rgba(45,49,66,0.12)] transition-all hover:border-[#FFE07D] hover:bg-[#FFF9E6] hover:shadow-[0_0_24px_4px_rgba(255,224,125,0.85)] cursor-pointer"
          >
            <MascotBee pose="curious" className="h-7 w-8 shrink-0" />
            {beeMessages.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-[#5B8DEF]" />
            )}
          </button>
        </div>

        {/* PAINEL ESQUERDO: BEE IA */}
        <aside
          ref={leftAsideRef}
          aria-label="Bee IA"
          aria-hidden={!showLeftColumn}
          style={{
            width: showLeftColumn ? `${leftWidthPct}%` : "0%",
          }}
          className={`relative hidden lg:flex shrink-0 flex-col overflow-hidden rounded-none bg-white sm:rounded-2xl ${
            isDragging
              ? ""
              : "transition-[width,min-width,max-width,opacity,border-width] duration-300 ease-out"
          } ${
            showLeftColumn
              ? "border-0 sm:border sm:border-[#2D3142]/10 sm:shadow-2xs lg:min-w-[260px] lg:max-w-[680px] lg:opacity-100"
              : "lg:min-w-0 lg:max-w-0 lg:border-0 lg:opacity-0 lg:pointer-events-none"
          }`}
        >
            <BeeHelperPanel
              embedded
              planId={planId}
              taskKey={taskKey}
              stepId={step.id}
              toolRef={step.toolRef}
              quizState={quizState}
              messages={beeMessages}
              onMessagesChange={setBeeMessages}
              onClose={() => setLeftCollapsed(true)}
            />
          </aside>

        {/* DIVISOR REDIMENSIONÁVEL (RESIZE HANDLE ESTILO LEETCODE) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionar painéis"
          onMouseDown={(e) => {
            if (!showLeftColumn) return;
            e.preventDefault();
            setIsDragging(true);
          }}
          onDoubleClick={() => {
            if (!showLeftColumn) return;
            leftWidthPctRef.current = 38;
            setLeftWidthPct(38);
          }}
          title="Arraste para redimensionar (duplo clique para resetar)"
          className={`group hidden lg:flex shrink-0 items-center justify-center select-none transition-[width,opacity] duration-300 ease-out ${
            showLeftColumn
              ? "w-3.5 cursor-col-resize opacity-100"
              : "w-0 opacity-0 pointer-events-none"
          }`}
        >
          <span
            className={`h-12 w-1 rounded-full transition-colors ${
              isDragging
                ? "bg-[#5B8DEF]"
                : "bg-[#2D3142]/12 group-hover:bg-[#5B8DEF]"
            }`}
          />
        </div>

        {/* Overlay invisível durante o drag para o iframe do YouTube nunca engolir o mouse */}
        {isDragging && (
          <div
            aria-hidden="true"
            className="fixed inset-0 z-50 cursor-col-resize"
          />
        )}

        {/* PAINEL DIREITO: CONTEÚDO PRINCIPAL (VÍDEO, GUIA OU QUIZ) */}
        <section
          aria-label="Conteúdo do passo"
          className="flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden rounded-none border-0 bg-white sm:rounded-2xl sm:border sm:border-[#2D3142]/10 sm:shadow-2xs"
        >
          {/* Trilha horizontal de steps no mobile (< md, onde a StepTrail vertical fica oculta) */}
          {totalSteps > 1 && (
            <div
              role="navigation"
              aria-label="Passos da sessão"
              className="flex md:hidden items-center gap-1.5 border-b border-[#2D3142]/6 bg-[#FFFDF8]/70 px-4 py-2"
            >
              {Array.from({ length: totalSteps }).map((_, i) => {
                const isCurrent = i === stepIndex;
                const isPast = i < stepIndex;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onSelectStep?.(i)}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1 px-2 text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-[#E8F0FE] text-[#3E6FD6] ring-1 ring-[#5B8DEF]/35"
                        : isPast
                          ? "bg-[#95E1B0]/30 text-[#1F5134]"
                          : "bg-[#F3EFE6]/80 text-[#646B82]"
                    }`}
                  >
                    {isPast && <Check className="size-3 shrink-0 stroke-[2.5]" />}
                    <span>Passo {i + 1}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Barra superior do Painel Direito */}
          <div className="flex h-11 sm:h-12 shrink-0 items-center justify-between gap-3 px-4 sm:pt-1">
            <div className="flex min-w-0 items-center gap-2">
              {ToolIcon && (
                <span
                  title={tool?.label}
                  aria-label={tool?.label}
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#F3EFE6] text-[#646B82]"
                >
                  <ToolIcon className="size-3.5" />
                </span>
              )}
              <span className="truncate font-display text-sm font-medium text-[#2D3142]">
                {step.title}
              </span>
            </div>
          </div>

          {/* Palco com scroll na extrema direita e StepTrail vertical sempre visível */}
          <div className="relative flex-1 min-h-0">
            <div
              className={`h-full overflow-y-auto sm:px-8 sm:pt-4 sm:pb-7 md:pr-16 lg:px-10 lg:pr-18 ${
                step.toolRef === "video"
                  ? "px-0 pt-0 pb-24"
                  : "px-4 py-0 pb-24"
              }`}
            >
              <div className="mx-auto w-full max-w-5xl space-y-4">
                {step.toolRef !== "video" && (
                  <div className="pt-4 sm:p-0">
                    {summarySection}
                  </div>
                )}
                {gateNotice && gateNotice.type === "quiz" && (
                  <div
                    key={gateNotice.key}
                    className="relative pl-3 text-xs font-normal text-[#C85A54]/85"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-[3px] rounded-full bg-[#FF9B85] animate-pulse"
                    />
                    {gateNotice.message}
                  </div>
                )}
                {children(step.toolRef === "video" ? summarySection : null)}

                {/* Rodapé de navegação ao final do conteúdo */}
                <div
                  className={`flex items-center justify-between gap-3 border-t border-[#2D3142]/8 pt-5 mt-8 ${
                    step.toolRef === "video" ? "px-4 sm:px-0" : ""
                  }`}
                >
                  {onBack ? (
                    <button
                      type="button"
                      onClick={onBack}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3EFE6] px-3.5 py-2 text-xs font-semibold text-[#2D3142]/85 transition-colors hover:bg-[#EAE4D7] cursor-pointer"
                    >
                      <ArrowLeft className="size-3.5" />
                      <span>Passo anterior</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  {onNext && (
                    <button
                      type="button"
                      onClick={onNext}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        nextPrimary
                          ? "bg-[#FF9B85] text-white shadow-2xs hover:bg-[#f28972]"
                          : "bg-[#F3EFE6] text-[#646B82] hover:bg-[#EAE4D7]"
                      }`}
                    >
                      <span>{nextLabel}</span>
                      {stepIndex + 1 < totalSteps ? (
                        <ArrowRight className="size-3.5" />
                      ) : (
                        <CircleCheck className="size-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="pointer-events-none hidden md:flex absolute right-4 top-1/2 z-20 -translate-y-1/2 items-center">
              <div className="pointer-events-auto">
                <StepTrail
                  stepIndex={stepIndex}
                  totalSteps={totalSteps}
                  onSelectStep={onSelectStep}
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Botão flutuante circular da Bee no Mobile (< lg) */}
      <button
        type="button"
        onClick={() => setMobileBeeOpen((prev) => !prev)}
        aria-label="Tirar dúvida com a Bee"
        aria-expanded={mobileBeeOpen}
        className={`fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-40 flex size-14 items-center justify-center rounded-full border-2 shadow-[0_8px_24px_-6px_rgba(45,49,66,0.22)] transition-transform active:scale-95 cursor-pointer lg:hidden ${
          mobileBeeOpen
            ? "border-[#5B8DEF] bg-[#E8F0FE]"
            : "border-[#5B8DEF]/25 bg-white hover:bg-[#E8F0FE]"
        }`}
      >
        <MascotBee
          pose={mobileBeeOpen ? "focus" : "curious"}
          className="h-10 w-11"
        />
        {beeMessages.length > 0 && !mobileBeeOpen && (
          <span className="absolute top-0.5 right-0.5 size-2.5 rounded-full bg-[#5B8DEF] ring-2 ring-white" />
        )}
      </button>

      {/* Bottom sheet da Bee no Mobile (< lg) */}
      {mobileBeeOpen && (
        <div className="lg:hidden">
          <BeeHelperPanel
            planId={planId}
            taskKey={taskKey}
            stepId={step.id}
            toolRef={step.toolRef}
            quizState={quizState}
            messages={beeMessages}
            onMessagesChange={setBeeMessages}
            onClose={() => setMobileBeeOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
