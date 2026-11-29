"use client";

import { useActionState } from "react";
import { CircleCheck, CircleXmark } from "@gravity-ui/icons";
import { BeeLoader } from "@/app/components/bee-loader";
import {
  generatePreviewLabAction,
  type PreviewLabState,
} from "@/app/actions/preview-ai";
import type { InteractiveLabAttemptReport } from "@/lib/step-agents/interactive-lab-agent";
import { InteractiveLab } from "../planos/[planId]/tasks/components/tools/interactive-lab";

const INITIAL_STATE: PreviewLabState = { status: "idle" };

const EXAMPLE_GOALS = [
  "Como o event loop do JavaScript processa a call stack, a fila de microtasks e a fila de macrotasks",
  "Como juros compostos fazem um aporte mensal crescer ao longo de 10 anos",
  "Como a mitose divide uma célula em duas células idênticas",
  "Quando usar present perfect ou simple past em inglês",
  "Como acordes maiores e menores são formados a partir da escala",
];

const MODEL_OPTIONS = [
  { value: "lowCost", label: "Low cost (Haiku)" },
  { value: "architect", label: "Architect (Gemini)" },
] as const;

function AttemptsTable({ attempts }: { attempts: InteractiveLabAttemptReport[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#2D3142]/10 bg-white">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead>
          <tr className="bg-[#F3EFE6] text-[#646B82]">
            <th className="px-3 py-2 font-semibold">Tentativa</th>
            <th className="px-3 py-2 font-semibold">Tempo</th>
            <th className="px-3 py-2 font-semibold">HTML</th>
            <th className="px-3 py-2 font-semibold">Confiança do Jev</th>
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
              <td className="px-3 py-2 tabular-nums">
                {(attempt.durationMs / 1000).toFixed(1)}s
              </td>
              <td className="px-3 py-2 tabular-nums">
                {attempt.htmlChars > 0
                  ? `${attempt.htmlChars.toLocaleString("pt-BR")} chars`
                  : "—"}
              </td>
              <td className="px-3 py-2 tabular-nums">
                {attempt.jevConfidence === null
                  ? "—"
                  : `${attempt.jevConfidence.toFixed(2)} ${attempt.jevApproved ? "(aprovado)" : "(reprovado)"}`}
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

  return (
    <div className="mx-auto max-w-[860px] space-y-8 px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
      <header className="space-y-1.5">
        <h1 className="font-display text-xl font-medium text-[#2D3142] sm:text-2xl">
          Preview AI
        </h1>
        <p className="max-w-[72ch] text-sm text-[#646B82]">
          Área interna para testar o visual explicativo da tool{" "}
          <code className="rounded bg-[#F3EFE6] px-1.5 py-0.5 text-[13px]">
            interactive_lab
          </code>{" "}
          gerado pela IA antes de integrar ao pipeline de sessões.
        </p>
      </header>

      <form
        action={formAction}
        className="space-y-5 rounded-2xl border border-[#2D3142]/10 bg-white p-5 sm:p-6"
      >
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
                    (state.model ?? "lowCost") === option.value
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

      {isPending && (
        <div className="flex justify-center rounded-2xl border border-[#2D3142]/10 bg-[#FFFDF8] py-8">
          <BeeLoader
            label="Desenhando o visual"
            sublabel="A IA está compondo o HTML, passando pelo lint e pelo Jev Judge"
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
          <InteractiveLab lab={state.result.lab} />

          <section className="space-y-3 rounded-2xl border border-[#2D3142]/10 bg-[#F3EFE6] p-5">
            <h2 className="font-display text-base font-medium text-[#2D3142]">
              Relatório da geração
            </h2>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#2D3142]">
              <span className="tabular-nums">
                Tempo total:{" "}
                <strong>{((state.totalMs ?? 0) / 1000).toFixed(1)}s</strong>
              </span>
              <span>
                Modelo: <strong>{state.result.attempts.at(-1)?.model}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                {state.result.jevApproved ? (
                  <>
                    <CircleCheck className="size-4 text-[#2B6E47]" />
                    Jev aprovou
                  </>
                ) : (
                  <>
                    <CircleXmark className="size-4 text-[#C85A54]" />
                    Jev não aprovou
                  </>
                )}
              </span>
            </div>
            <AttemptsTable attempts={state.result.attempts} />
          </section>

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
  );
}
