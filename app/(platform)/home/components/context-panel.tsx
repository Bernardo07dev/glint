"use client";

import { ArrowRight, Calendar } from "@gravity-ui/icons";
import type { ResolvedNextTask, WeeklyRhythm } from "@/lib/plan/plan-structure";

interface ContextPanelProps {
  rhythm: WeeklyRhythm;
  nextTask: ResolvedNextTask | null;
  completedToday: boolean;
  onOpenReschedule: () => void;
}

export function ContextPanel({
  rhythm,
  nextTask,
  completedToday,
  onOpenReschedule,
}: ContextPanelProps) {
  const canReschedule = Boolean(nextTask && nextTask.nextReschedulePreview);

  const progressPct =
    nextTask && nextTask.planTotalTasks > 0
      ? Math.round((nextTask.planCompletedTasks / nextTask.planTotalTasks) * 100)
      : 0;

  return (
    <aside className="space-y-4">
      <div className="rounded-3xl bg-[#F3EFE6]/75 border border-[#F3EFE6] p-5 sm:p-6 space-y-6">
        {/* Ritmo Semanal */}
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-medium text-[#2D3142]">
            Ritmo da semana
          </h2>
          <span className="text-xs font-semibold text-[#5B8DEF] tabular-nums">
            {rhythm.completed} de {rhythm.scheduled}{" "}
            {rhythm.scheduled === 1 ? "sessão" : "sessões"}
          </span>
        </div>

        {rhythm.scheduled > 0 ? (
          <div className="flex items-center gap-1.5">
            {Array.from({ length: rhythm.scheduled }).map((_, idx) => {
              const done = idx < rhythm.completed;
              return (
                <span
                  key={idx}
                  className={`h-2.5 flex-1 rounded-full ${
                    done ? "bg-[#95E1B0]" : "bg-[#5B8DEF]/20"
                  }`}
                />
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[#646B82]">
            Nenhuma sessão agendada para esta semana.
          </p>
        )}
      </div>

      {/* Progresso do Plano */}
      {nextTask && (
        <div className="space-y-2 pt-4 border-t border-[#2D3142]/8">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#2D3142]">
              Semana {nextTask.currentWeek} de {nextTask.totalWeeks}
            </span>
            <span className="text-[#646B82] tabular-nums">
              {nextTask.planCompletedTasks}/{nextTask.planTotalTasks} sessões ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-white overflow-hidden">
            <div
              className="h-full rounded-full bg-[#5B8DEF] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Ação secundária: Reagendar próxima sessão */}
      {canReschedule && nextTask && (
        <button
          type="button"
          onClick={onOpenReschedule}
          className="group w-full flex items-center justify-between gap-2 rounded-xl bg-white/60 px-3.5 py-3 text-left text-[0.8rem] font-medium text-[#646B82] transition-colors hover:bg-white hover:text-[#5B8DEF] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Calendar className="size-3.5" />
            Reagendar próxima sessão
          </span>
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      )}
      </div>
    </aside>
  );
}
