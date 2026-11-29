"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CircleXmark, Flask } from "@gravity-ui/icons";
import { BeeLoader } from "@/app/components/bee-loader";
import {
  generatePreviewLabAction,
  type PreviewLabState,
} from "@/app/actions/preview-ai";
import type { InteractiveLabAttemptReport } from "@/lib/step-agents/interactive-lab-agent";
import { InteractiveLab } from "../planos/[planId]/tasks/components/tools/interactive-lab";

const INITIAL_STATE: PreviewLabState = { status: "idle" };

const EXAMPLE_GOALS = [
  "Quando usar Simple Past vs. Present Perfect em inglês, manipulando o tempo verbal e marcadores temporais (in 2022, 3 times, since 2020)",
  "Como juros compostos fazem um aporte mensal crescer ao longo dos anos conforme taxa de juros e prazo",
  "Como o Event Loop do JavaScript movimenta tarefas entre Call Stack, Web APIs, fila de microtasks e fila de macrotasks",
  "Biomecânica da corrida: postura da cabeça, inclinação do tronco, estabilidade do quadril e ponto de contato da passada",
  "Comparação entre consulta SQL com Índice B-Tree vs. Full Table Scan conforme o tamanho da tabela cresce",
];

const VIEWPORT_OPTIONS = [
  { value: "fluid", label: "Fluido", maxWidthClass: "w-full" },
  { value: "desktop", label: "Desktop 820px", maxWidthClass: "mx-auto w-full max-w-[820px]" },
  { value: "mobile", label: "Mobile 375px", maxWidthClass: "mx-auto w-full max-w-[375px]" },
] as const;

type ViewportMode = (typeof VIEWPORT_OPTIONS)[number]["value"];

const MODEL_OPTIONS = [
  { value: "lowCost", label: "Low cost (Haiku)" },
  { value: "fast", label: "Fast (Terra)" },
] as const;

function AttemptsTable({ attempts }: { attempts: InteractiveLabAttemptReport[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#2D3142]/10 bg-white">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead>
          <tr className="bg-[#F3EFE6] text-[#646B82]">
            <th className="px-3 py-2 font-semibold">Tentativa</th>
            <th className="px-3 py-2 font-semibold">Arquétipo</th>
            <th className="px-3 py-2 font-semibold">Tempo</th>
            <th className="px-3 py-2 font-semibold">HTML</th>
            <th className="px-3 py-2 font-semibold">Problemas do lint</th>
          </tr>
        </thead>
        <tbody className="text-[#2D3142]">
          {attempts.map((attempt) => (
            <tr
              key={attempt.attempt}
              className="border-t border-[#2D3142]/8 align-top"
            >
              <td className="px-3 py-2 tabular-nums">
                {attempt.attempt}
                <span className="block text-[#646B82]">{attempt.model}</span>
              </td>
              <td className="px-3 py-2">
                {attempt.designPlan ? (
                  <span className="inline-block rounded-full bg-[#E8F0FE] px-2 py-0.5 text-[11px] font-semibold text-[#3E6FD6]">
                    {attempt.designPlan.archetype}
                  </span>
                ) : (
                  <span className="text-[#646B82]">—</span>
                )}
              </td>
              <td className="px-3 py-2 tabular-nums">
                {(attempt.durationMs / 1000).toFixed(1)}s
              </td>
              <td className="px-3 py-2 tabular-nums">
                {attempt.htmlChars > 0
                  ? `${attempt.htmlChars.toLocaleString("pt-BR")} chars`
                  : "—"}
              </td>
              <td className="px-3 py-2">
                {attempt.error ? (
                  <span className="text-[#C85A54]">{attempt.error}</span>
                ) : attempt.lintIssues.length === 0 ? (
                  <span className="text-[#646B82]">nenhum</span>
                ) : (
                  <ul className="list-disc space-y-1 pl-4 text-[#C85A54]">
                    {attempt.lintIssues.map((issue, idx) => (
                      <li key={idx}>{issue}</li>
                    ))}
                  </ul>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PreviewAiClient() {
  const [state, formAction, isPending] = useActionState(
    generatePreviewLabAction,
    INITIAL_STATE,
  );
  const [viewport, setViewport] = useState<ViewportMode>("fluid");
  const viewportClass =
    VIEWPORT_OPTIONS.find((opt) => opt.value === viewport)?.maxWidthClass ??
    "w-full";
  const lastAttempt =
    state.status === "success" ? state.result?.attempts.at(-1) : undefined;

  return (
    <div className="flex min-h-dvh flex-col bg-[#F3EFE6]/60 text-[#2D3142] lg:h-dvh lg:overflow-hidden">
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-[#2D3142]/8 bg-[#FFFDF8] px-4 sm:px-6">
        <Link
          href="/home"
          className="flex size-8 items-center justify-center rounded-lg text-[#646B82] transition-colors hover:bg-[#F3EFE6] cursor-pointer"
          aria-label="Voltar para o início"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <h1 className="font-display text-base font-medium">Preview AI</h1>
        <span className="ml-auto rounded-full bg-[#E8F0FE] px-3 py-1 text-xs font-medium text-[#3E6FD6]">
          Interactive lab
        </span>
      </header>

      <div className="grid flex-1 gap-3 p-3 lg:min-h-0 lg:grid-cols-[minmax(300px,35%)_minmax(0,1fr)] lg:px-4">
      <aside aria-label="Configurações e resumo" className="min-w-0 overflow-y-auto rounded-2xl border border-[#2D3142]/8 bg-white">
        <div className="sticky top-0 z-10 border-b border-[#2D3142]/6 bg-white px-4 py-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0FE] px-3 py-1 text-xs font-medium text-[#3E6FD6]">
            <Flask className="size-3.5" />
            Resumo & configuração
          </span>
        </div>
      <form
        action={formAction}
        className="space-y-5 p-5"
      >
        <div className="space-y-2">
          <span className="rounded-md bg-[#F3EFE6] px-2 py-1 text-[11px] font-medium text-[#646B82]">Consumo</span>
          <h2 className="font-display text-lg font-medium leading-snug">Explore um conceito por dentro</h2>
          <p className="text-xs leading-relaxed text-[#646B82]">Gere um visual e veja como ele aparece no espaço de conteúdo de uma sessão.</p>
        </div>
        <div className="space-y-2">
          <label
            htmlFor="goal"
            className="block text-sm font-semibold text-[#2D3142]"
          >
            O que o visual deve explicar
          </label>
          <textarea
            id="goal"
            name="goal"
            required
            minLength={5}
            maxLength={400}
            rows={3}
            defaultValue={state.goal}
            placeholder="Ex.: como uma requisição HTTP viaja do navegador até o banco de dados"
            className="block w-full rounded-xl border border-[#2D3142]/15 bg-[#FFFDF8] px-3.5 py-2.5 text-sm text-[#2D3142] placeholder:text-[#646B82]/60 focus:border-[#5B8DEF] focus:outline-none"
          />
          <div className="flex flex-wrap gap-2 pt-1">
            {EXAMPLE_GOALS.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  const textarea = document.getElementById(
                    "goal",
                  ) as HTMLTextAreaElement | null;
                  if (textarea) {
                    textarea.value = example;
                    textarea.focus();
                  }
                }}
                className="cursor-pointer rounded-full bg-[#F3EFE6] px-3 py-1.5 text-xs font-medium text-[#2D3142] transition-colors hover:bg-[#E8F0FE] hover:text-[#3E6FD6]"
              >
                {example.length > 56 ? `${example.slice(0, 56)}…` : example}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="sessionTitle"
            className="block text-sm font-semibold text-[#2D3142]"
          >
            Título da sessão{" "}
            <span className="font-normal text-[#646B82]">(opcional)</span>
          </label>
          <input
            id="sessionTitle"
            name="sessionTitle"
            type="text"
            maxLength={120}
            defaultValue={state.sessionTitle}
            placeholder="Ex.: Como a web funciona"
            className="block w-full rounded-xl border border-[#2D3142]/15 bg-[#FFFDF8] px-3.5 py-2.5 text-sm text-[#2D3142] placeholder:text-[#646B82]/60 focus:border-[#5B8DEF] focus:outline-none"
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-[#2D3142]">
            Modelo de geração
          </legend>
          <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-[#F3EFE6] p-1.5">
            {MODEL_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="cursor-pointer rounded-xl px-4 py-2 text-sm font-medium text-[#646B82] transition-colors has-checked:bg-white has-checked:text-[#3E6FD6] has-checked:shadow-sm"
              >
                <input
                  type="radio"
                  name="model"
                  value={option.value}
                  defaultChecked={
                    (state.model ?? "fast") === option.value
                  }
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={isPending}
          className="cursor-pointer rounded-xl bg-[#FF9B85] px-6 py-3 text-sm font-semibold text-[#2D3142] transition-all hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Gerando…" : "Gerar visual"}
        </button>
      </form>
        <section className="mx-5 mb-5 space-y-2 rounded-xl border border-[#FF9B85]/25 bg-[#FFF0E5]/50 p-4">
          <h2 className="text-xs font-semibold">Guia de estilo aplicado</h2>
          <p className="text-xs leading-relaxed text-[#646B82]">Glint Canvas Kit: paleta Aquarela Viva, títulos em Fraunces, textos em Plus Jakarta Sans e componentes para diagramas, fluxos e controles. O mesmo kit orienta o prompt e estiliza o visual gerado.</p>
        </section>
        {state.status === "success" && state.result && (
          <section className="mx-5 mb-5 space-y-2 rounded-xl border border-[#2D3142]/8 bg-[#FFFDF8] p-4">
            <h2 className="text-xs font-semibold">Objetivo deste passo</h2>
            <p className="text-xs leading-relaxed text-[#646B82]">{state.result.lab.summary}</p>
          </section>
        )}
      </aside>

      <section aria-label="Palco do conteúdo" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#2D3142]/8 bg-white">
        <header className="flex shrink-0 flex-wrap items-center gap-2.5 border-b border-[#2D3142]/6 px-4 py-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#F3EFE6] text-[#646B82]"><Flask className="size-3.5" /></span>
          <h2 className="truncate font-display text-sm font-medium">{state.status === "success" && state.result ? state.result.lab.title : "Visual explicativo"}</h2>
          <div className="ml-auto inline-flex items-center gap-1 rounded-xl bg-[#F3EFE6] p-1" role="group" aria-label="Largura do palco">
            {VIEWPORT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setViewport(option.value)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewport === option.value
                    ? "bg-white text-[#3E6FD6] shadow-xs"
                    : "text-[#646B82] hover:text-[#2D3142]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-5 sm:p-8">
      {!isPending && state.status === "idle" && (
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-4 text-center lg:h-full">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-[#E8F0FE] text-[#5B8DEF]"><Flask className="size-6" /></span>
          <div className="max-w-[42ch] space-y-2">
            <h3 className="font-display text-xl font-medium">Um espaço para enxergar a ideia</h3>
            <p className="text-[13px] leading-relaxed text-[#646B82]">Escolha o que você quer explicar no painel de configuração e gere o visual. Ele aparecerá aqui, no mesmo layout das suas sessões.</p>
          </div>
        </div>
      )}
      {isPending && (
        <div className="flex justify-center rounded-2xl border border-[#2D3142]/10 bg-[#FFFDF8] py-8">
          <BeeLoader
            label="Desenhando o visual"
            sublabel="A IA está compondo o HTML e passando pelo lint"
          />
        </div>
      )}

      {!isPending && state.status === "error" && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl bg-[#FDF2F2] px-4 py-3.5 text-sm text-[#C85A54]">
            <CircleXmark className="mt-0.5 size-4 shrink-0" />
            <p>{state.error}</p>
          </div>
          {state.attempts && state.attempts.length > 0 && (
            <AttemptsTable attempts={state.attempts} />
          )}
        </div>
      )}

      {!isPending && state.status === "success" && state.result && (
        <div className="space-y-5">
          <div className={viewportClass}>
            <InteractiveLab lab={state.result.lab} />
          </div>

          <details className="space-y-3 rounded-2xl border border-[#2D3142]/10 bg-[#F3EFE6] p-5">
            <summary className="cursor-pointer text-sm font-semibold text-[#2D3142]">
              Relatório da geração
            </summary>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#2D3142]">
              <span className="tabular-nums">
                Tempo total:{" "}
                <strong>{((state.totalMs ?? 0) / 1000).toFixed(1)}s</strong>
              </span>
              <span>
                Modelo: <strong>{lastAttempt?.model}</strong>
              </span>
              {lastAttempt?.designPlan && (
                <span>
                  Arquétipo:{" "}
                  <strong className="rounded-full bg-[#E8F0FE] px-2 py-0.5 text-xs text-[#3E6FD6]">
                    {lastAttempt.designPlan.archetype}
                  </strong>
                </span>
              )}
            </div>
            {lastAttempt?.designPlan && (
              <div className="rounded-xl border border-[#2D3142]/8 bg-white p-3 text-xs text-[#2D3142] space-y-1">
                <p>
                  <span className="font-semibold text-[#646B82]">Metáfora visual:</span>{" "}
                  {lastAttempt.designPlan.visualMetaphor}
                </p>
                <p>
                  <span className="font-semibold text-[#646B82]">Interação:</span>{" "}
                  {lastAttempt.designPlan.interactionModel}
                </p>
              </div>
            )}
            <AttemptsTable attempts={state.result.attempts} />
          </details>

          <details className="group rounded-2xl border border-[#2D3142]/10 bg-white">
            <summary className="cursor-pointer px-5 py-3.5 text-sm font-semibold text-[#2D3142]">
              HTML gerado
            </summary>
            <pre className="max-h-[480px] overflow-auto border-t border-[#2D3142]/8 bg-[#F3EFE6] p-4 font-mono text-xs text-[#2D3142]">
              {state.result.lab.html}
            </pre>
          </details>
        </div>
      )}
        </div>
      </section>
      </div>
    </div>
  );
}
