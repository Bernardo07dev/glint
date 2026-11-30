"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  Lock,
  Play,
} from "@gravity-ui/icons";
import {
  DAY_NAME_PT,
  formatWeekdayAndDatePt,
  getTaskStatus,
  isTaskUnlockedForDate,
  type RoutineContract,
  type WeekGroup,
} from "@/lib/plan/plan-structure";

interface PlanTrailProps {
  planId: string;
  title: string;
  successCriteria: string[];
  routineContract: RoutineContract | null;
  weeks: WeekGroup[];
  todayIso: string;
}

export function PlanTrail({
  planId,
  title,
  successCriteria,
  routineContract,
  weeks,
  todayIso,
}: PlanTrailProps) {
  const [criteriaOpen, setCriteriaOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const allTasks = weeks.flatMap((w) => w.tasks);
  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter(
    (t) => getTaskStatus(t) === "completed",
  ).length;
  const remainingTasks = Math.max(0, totalTasks - completedTasks);
  const progressPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const ringRadius = 18.5;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const arcAngle = Math.max(
    Math.PI / 2.5,
    (Math.min(Math.max(progressPct, 8), 95) / 100) * 2 * Math.PI,
  );
  const gradX2 = 22 + ringRadius * Math.cos(arcAngle);
  const gradY2 = 22 + ringRadius * Math.sin(arcAngle);
  const currentTaskId = allTasks.find(
    (t) => getTaskStatus(t) !== "completed",
  )?.taskId;

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 pt-6 sm:pt-9 space-y-8">
      {/* Topo editorial */}
      <header className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/planos"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#646B82] hover:text-[#2D3142] cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            <span>Voltar para Planos</span>
          </Link>

          {totalTasks > 0 && (
            <div
              role="progressbar"
              aria-label="Progresso do plano"
              aria-valuemin={0}
              aria-valuemax={totalTasks}
              aria-valuenow={completedTasks}
              title={`${completedTasks} de ${totalTasks} sessões concluídas (${progressPct}%)`}
              className="relative inline-flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-full shadow-[0_1px_2px_rgba(45,49,66,0.05)]"
            >
              <svg
                className="size-full"
                viewBox="0 0 44 44"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="plan-progress-gradient"
                    gradientUnits="userSpaceOnUse"
                    x1="40.5"
                    y1="22"
                    x2={gradX2}
                    y2={gradY2}
                  >
                    <stop offset="0%" stopColor="#5B8DEF" />
                    <stop offset="52%" stopColor="#8B6CEF" />
                    <stop offset="100%" stopColor="#F05252" />
                  </linearGradient>
                </defs>
                <circle
                  cx="22"
                  cy="22"
                  r={ringRadius}
                  fill="#FFFDF8"
                  stroke="#E8E2D5"
                  strokeWidth="3.5"
                />
                {completedTasks > 0 && (
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#plan-progress-gradient)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    transform="rotate(-90 22 22)"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={
                      ringCircumference * (1 - progressPct / 100)
                    }
                    className="transition-[stroke-dashoffset] duration-500 ease-out"
                  />
                )}
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-sans tabular-nums leading-none tracking-tight select-none">
                <span className="inline-flex items-baseline">
                  <span className="text-[11px] sm:text-xs font-bold text-[#2D3142]">
                    {completedTasks}
                  </span>
                  <span className="mx-[0.5px] text-[9px] sm:text-[10px] font-medium text-[#646B82]/55">
                    /
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-semibold text-[#646B82]">
                    {totalTasks}
                  </span>
                </span>
              </span>
            </div>
          )}
        </div>

        <h1 className="font-display text-xl sm:text-2xl font-medium text-[#2D3142] leading-snug">
          {title}
        </h1>

        {(routineContract || successCriteria.length > 0) && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              {routineContract && (
                <button
                  type="button"
                  onClick={() => {
                    setScheduleOpen((prev) => !prev);
                    setCriteriaOpen(false);
                  }}
                  aria-expanded={scheduleOpen}
                  className={`inline-flex h-8 border border-[#dad7cf]/50 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-medium tabular-nums transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#646B82] ${
                    scheduleOpen
                      ? "bg-[#E8F0FE] text-[#2D3142]"
                      : "bg-[#F3EFE6] text-[#2D3142] hover:bg-[#E8F0FE]"
                  }`}
                >
                  <Clock className="size-3.5 text-[#646B82] shrink-0" aria-hidden="true" />
                  <span>
                    {routineContract.weeklyHours < 1
                      ? `${Math.round(routineContract.weeklyHours * 60)} min/semana`
                      : `${routineContract.weeklyHours}h/semana`}
                  </span>
                  <span className="hidden sm:inline text-[#646B82]/50" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden sm:inline text-[#646B82]">
                    {routineContract.slots.length}{" "}
                    {routineContract.slots.length === 1 ? "horário" : "horários"}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-3.5 text-[#646B82] shrink-0 transition-transform duration-150 ${
                      scheduleOpen ? "rotate-180 text-[#2D3142]" : ""
                    }`}
                  />
                </button>
              )}

              {successCriteria.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCriteriaOpen((prev) => !prev);
                    setScheduleOpen(false);
                  }}
                  aria-expanded={criteriaOpen}
                  aria-controls="plan-success-criteria"
                  className={`inline-flex h-8 items-center gap-1.5 border border-[#dad7cf]/50 whitespace-nowrap rounded-full px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-medium tabular-nums transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#646B82] ${
                    criteriaOpen
                      ? "bg-[#E8F0FE] text-[#2D3142]"
                      : "bg-[#F3EFE6] text-[#2D3142] hover:bg-[#E8F0FE]"
                  }`}
                >
                  <CircleCheck
                    className="size-3.5 text-[#646B82] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Critérios<span className="hidden sm:inline"> de sucesso</span>
                  </span>
                  <span className="text-[#646B82]/50" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#646B82]">
                    {successCriteria.length}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-3.5 text-[#646B82] shrink-0 transition-transform duration-150 ${
                      criteriaOpen ? "rotate-180 text-[#2D3142]" : ""
                    }`}
                  />
                </button>
              )}

              <Link
                href={`/planos/${planId}/replan`}
                className="inline-flex h-8 items-center gap-1.5 border border-[#dad7cf]/50 whitespace-nowrap rounded-full bg-[#F3EFE6] px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-medium text-[#2D3142] transition-colors hover:bg-[#E8F0FE] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#646B82]"
              >
                <Calendar className="size-3.5 text-[#646B82] shrink-0" aria-hidden="true" />
                <span>Ajustar plano</span>
              </Link>
            </div>

            {routineContract && scheduleOpen && (
              <div className="flex flex-wrap items-center gap-1.5 ">
                {routineContract.slots.map((s, idx) => {
                  const dayLabel =
                    DAY_NAME_PT[s.dayOfWeek.toLowerCase()] ?? s.dayOfWeek;
                  const shortDay = dayLabel.slice(0, 3);
                  return (
                    <span
                      key={`${s.dayOfWeek}-${s.startTime}-${idx}`}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[#F3EFE6]/60 px-3 text-xs tabular-nums"
                    >
                      <span className="font-medium text-[#2D3142]">
                        <span className="sm:hidden">{shortDay}</span>
                        <span className="hidden sm:inline">{dayLabel}</span>
                      </span>
                      <span className="text-[#646B82]/50" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#646B82]">{s.startTime}</span>
                    </span>
                  );
                })}
              </div>
            )}

            {successCriteria.length > 0 && criteriaOpen && (
              <ul
                id="plan-success-criteria"
                className="rounded-2xl bg-white border border-[#2D3142]/8 p-4 sm:p-5 space-y-2.5 max-w-[68ch]"
              >
                {successCriteria.map((criterion, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 font-sans text-xs sm:text-[13px] font-medium text-[#2D3142]/85 leading-[1.6]"
                  >
                    <span className="mt-0.5 size-4 rounded-full bg-[#95E1B0]/35 flex items-center justify-center shrink-0">
                      <Check
                        className="size-2.5 text-[#2B6E47]"
                        aria-hidden="true"
                      />
                    </span>
                    <span>{criterion}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </header>

      {/* Trilha vertical por semanas */}
      <div className="space-y-8">
        {weeks.map((group) => (
          <section key={group.weekNumber} className="space-y-4">
            <h2 className="font-display text-lg font-medium text-[#2D3142]">
              Semana {group.weekNumber}
            </h2>

            <ol className="relative space-y-2.5 pl-8 before:content-[''] before:absolute before:left-[13px] before:top-4 before:bottom-4 before:w-[2px] before:bg-[#F3EFE6]">
              {group.tasks.map((task) => {
                const status = getTaskStatus(task);
                const isCompleted = status === "completed";
                const isCurrent = task.taskId === currentTaskId;

                return (
                  <li key={task.taskId} className="relative">
                    {/* Nó na linha vertical */}
                    <span
                      className={`absolute -left-8 top-4 size-7 rounded-full flex items-center justify-center ring-4 ring-[#FFFDF8] ${
                        isCompleted
                        ? "bg-[#95E1B0] text-[#1F5E38]"
                          : isCurrent
                            ? "bg-[#5B8DEF] text-white shadow-sm shadow-[#5B8DEF]/25"
                            : "bg-[#F3EFE6] text-[#646B82]"
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="size-3.5" />
                      ) : isCurrent ? (
                        <Play className="size-3 translate-x-[0.5px]" />
                      ) : (
                        <Lock className="size-3" />
                      )}
                    </span>

                    <div
                      className={`rounded-2xl p-5 sm:p-5 border ${
                        isCurrent
                        ? "bg-[#E8F0FE]/50 border-2 border-[#5B8DEF]/35"
                          : isCompleted
                          ? "bg-white border-2 border-[#95E1B0]/20"
                            : "bg-[#F3EFE6]/60 border-[#F3EFE6]"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="space-y-1 min-w-0">
                          <p className="text-[0.7rem] text-[#646B82] font-medium tabular-nums">
                            {formatWeekdayAndDatePt(task.schedule.date)} às{" "}
                            {task.schedule.startTime} ·{" "}
                            {task.schedule.durationMinutes} min
                          </p>
                          <h3 className="font-display text-sm sm:text-[1.1rem] font-medium text-[#2D3142] leading-snug">
                            {task.title}
                          </h3>
                          <p className="text-xs text-[#646B82] leading-[1.55]">
                            {task.whyItMatters}
                          </p>
                        </div>

                        {isCurrent && (
                          <Link
                            href={`/planos/${planId}/tasks/${task.taskId}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5B8DEF] hover:bg-[#4b7de0] text-white text-xs font-semibold px-3.5 py-2 shrink-0 transition-colors cursor-pointer"
                          >
                            Ir para sessão
                          </Link>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
