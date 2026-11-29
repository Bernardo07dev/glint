"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Lock,
  Xmark,
} from "@gravity-ui/icons";
import type { WeekStripDay } from "@/lib/plan/plan-structure";

interface MonthCalendarPopoverProps {
  todayIso: string;
  sessionsByDate: Record<string, WeekStripDay["sessions"]>;
}

const MONTH_NAMES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const WEEKDAY_HEADERS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function parseIso(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y || 2026, month: (m || 1) - 1, day: d || 1 };
}

function toIso(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function MonthCalendarPopover({
  todayIso,
  sessionsByDate,
}: MonthCalendarPopoverProps) {
  const initial = parseIso(todayIso);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    // Monday-first offset: 0 (Mon) .. 6 (Sun)
    const jsDay = firstDayOfMonth.getUTCDay();
    const leadingBlanks = jsDay === 0 ? 6 : jsDay - 1;

    const cells: Array<{
      iso: string | null;
      dayNumber: number | null;
    }> = [];

    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ iso: null, dayNumber: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIso(viewYear, viewMonth, d), dayNumber: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthSessionCount = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-`;
    let count = 0;
    for (const [dateIso, list] of Object.entries(sessionsByDate)) {
      if (dateIso.startsWith(prefix)) count += list.length;
    }
    return count;
  }, [viewYear, viewMonth, sessionsByDate]);

  const selectedSessions = sessionsByDate[selectedIso] ?? [];

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Abrir calendário do mês"
        title="Calendário do mês"
        className={`inline-flex items-center justify-center size-6.5 sm:size-7 rounded-xl border transition-colors cursor-pointer ${
          open
            ? "bg-[#E8F0FE] border-[#5B8DEF]/40 text-[#5B8DEF]"
            : "bg-white/70 border-[#2D3142]/10 text-[#646B82] hover:bg-[#E8F0FE]/70 hover:border-[#5B8DEF]/30 hover:text-[#5B8DEF]"
        }`}
      >
        <Calendar className="size-3 sm:size-3.5" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Calendário do mês"
          className="fixed left-1/2 top-20 -translate-x-1/2 sm:absolute sm:left-0 sm:top-full sm:translate-x-0 sm:mt-2 z-40 w-[min(340px,calc(100vw-2rem))] rounded-2xl bg-white border border-[#2D3142]/10 shadow-lg p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm sm:text-base font-medium text-[#2D3142] leading-tight">
                {MONTH_NAMES_PT[viewMonth]} {viewYear}
              </h3>
              <p className="text-[11px] text-[#646B82] tabular-nums">
                {monthSessionCount === 0
                  ? "Nenhuma aula agendada"
                  : monthSessionCount === 1
                    ? "1 aula no mês"
                    : `${monthSessionCount} aulas no mês`}
              </p>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mês anterior"
                className="p-1.5 rounded-lg bg-[#F3EFE6]/70 text-[#646B82] hover:bg-[#E8F0FE] hover:text-[#5B8DEF] transition-colors cursor-pointer"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Próximo mês"
                className="p-1.5 rounded-lg bg-[#F3EFE6]/70 text-[#646B82] hover:bg-[#E8F0FE] hover:text-[#5B8DEF] transition-colors cursor-pointer"
              >
                <ChevronRight className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar calendário"
                className="p-1.5 rounded-lg text-[#646B82] hover:bg-[#F3EFE6] hover:text-[#2D3142] transition-colors cursor-pointer"
              >
                <Xmark className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_HEADERS.map((label) => (
              <span
                key={label}
                className="text-[10px] font-semibold text-[#646B82] py-1"
              >
                {label}
              </span>
            ))}

            {calendarCells.map((cell, idx) => {
              if (!cell.iso || cell.dayNumber === null) {
                return <span key={`empty-${idx}`} className="h-9" />;
              }

              const sessions = sessionsByDate[cell.iso] ?? [];
              const hasSessions = sessions.length > 0;
              const allCompleted =
                hasSessions && sessions.every((s) => s.status === "completed");
              const isToday = cell.iso === todayIso;
              const isSelected = cell.iso === selectedIso;

              let dotClass = "bg-transparent";
              if (hasSessions) {
                if (allCompleted) dotClass = "bg-[#95E1B0]";
                else if (isToday) dotClass = "bg-[#5B8DEF]";
                else dotClass = "bg-[#FF9B85]";
              }

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedIso(cell.iso!)}
                  className={`flex flex-col items-center justify-center h-9 rounded-xl text-xs font-semibold tabular-nums transition-colors cursor-pointer border ${
                    isToday
                      ? "bg-[#E8F0FE] border-[#5B8DEF]/45 text-[#3E6FD6]"
                      : isSelected
                        ? "bg-[#F3EFE6] border-[#2D3142]/20 text-[#2D3142]"
                        : "bg-transparent border-transparent text-[#2D3142] hover:bg-[#F3EFE6]/70"
                  }`}
                >
                  <span className="leading-none">{cell.dayNumber}</span>
                  <span
                    aria-hidden="true"
                    className={`mt-1 size-1.5 rounded-full ${dotClass}`}
                  />
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#2D3142]/8 pt-3 space-y-2">
            <p className="text-[11px] font-semibold text-[#646B82] tabular-nums">
              Aulas em {selectedIso.split("-").reverse().join("/")}
            </p>

            {selectedSessions.length === 0 ? (
              <p className="text-xs text-[#646B82] py-1">
                Nenhuma aula programada para esta data.
              </p>
            ) : (
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                {selectedSessions.map((session) => {
                  const isClickable = !session.isLocked;
                  const inner = (
                    <div className="flex items-start gap-2.5 rounded-xl bg-[#FFFDF8] border border-[#2D3142]/8 p-2.5 transition-colors hover:bg-[#F3EFE6]/60">
                      <span className="mt-0.5 shrink-0">
                        {session.status === "completed" ? (
                          <CircleCheck className="size-3.5 text-[#2B6E47]" />
                        ) : session.isLocked ? (
                          <Lock className="size-3.5 text-[#646B82]" />
                        ) : (
                          <Clock className="size-3.5 text-[#5B8DEF]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#2D3142] leading-snug truncate">
                          {session.title}
                        </p>
                        <p className="text-[11px] text-[#646B82] tabular-nums truncate">
                          {session.startTime} · {session.durationMinutes} min ·{" "}
                          {session.planTitle}
                        </p>
                      </div>
                    </div>
                  );

                  return isClickable ? (
                    <Link
                      key={`${session.planId}-${session.taskId}`}
                      href={`/planos/${session.planId}/tasks/${session.taskId}`}
                      onClick={() => setOpen(false)}
                      className="block cursor-pointer"
                    >
                      {inner}
                    </Link>
                  ) : (
                    <div key={`${session.planId}-${session.taskId}`}>{inner}</div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
