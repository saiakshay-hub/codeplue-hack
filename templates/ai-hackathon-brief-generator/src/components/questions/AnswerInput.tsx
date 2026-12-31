import { useId } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { AnswerValue, Question } from "../../types";
import { cn } from "../../lib/utils";
import { AutoTextarea } from "../ui/AutoTextarea";

interface AnswerInputProps {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
  hasError?: boolean;
  compact?: boolean;
  /** Tighter spacing and type scale for the in-chat question card. */
  dense?: boolean;
}

export function AnswerInput({
  question,
  value,
  onChange,
  hasError = false,
  compact = false,
  dense = false,
}: AnswerInputProps) {
  const radioGroupName = useId();

  const optionClass = (active: boolean) =>
    cn(
      "group flex cursor-pointer items-start gap-3 rounded-2xl border transition-all",
      dense ? "px-3 py-2.5 text-[13.5px]" : "px-3.5 py-3 text-sm",
      active
        ? "border-brand-500 bg-brand-50/80 text-ink-950 shadow-[0_0_0_3px_rgba(106,88,247,0.08)] dark:border-brand-400/70 dark:bg-brand-500/[0.13] dark:text-white"
        : "border-ink-200/80 bg-white text-ink-700 hover:border-ink-300 hover:bg-ink-50/70 dark:border-white/[0.09] dark:bg-white/[0.025] dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-white/[0.05]",
    );

  if (question.type === "radio") {
    const selected = typeof value === "string" ? value : "";
    return (
      <div
        role="radiogroup"
        aria-label={question.prompt}
        className={cn("grid", dense ? "gap-2" : "gap-2.5")}
      >
        {(question.options ?? []).map((option) => {
          const active = selected === option;
          return (
            <label key={option} className={optionClass(active)}>
              <input
                type="radio"
                name={radioGroupName}
                value={option}
                checked={active}
                onChange={() => onChange(option)}
                className="sr-only"
              />
              <span
                className={cn(
                  "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-all",
                  active
                    ? "border-brand-600 bg-brand-600 dark:border-brand-400 dark:bg-brand-400"
                    : "border-ink-300 bg-white group-hover:border-brand-400 dark:border-white/25 dark:bg-transparent",
                )}
                aria-hidden="true"
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full bg-white transition-transform",
                    active ? "scale-100" : "scale-0",
                  )}
                />
              </span>
              <span className="leading-snug">{option}</span>
            </label>
          );
        })}
      </div>
    );
  }

  if (question.type === "checkbox") {
    const selected = Array.isArray(value) ? value : [];
    const toggle = (option: string) => {
      if (selected.includes(option)) {
        onChange(selected.filter((item) => item !== option));
      } else {
        onChange([...selected, option]);
      }
    };
    return (
      <div role="group" aria-label={question.prompt} className="grid gap-2.5 sm:grid-cols-2">
        {(question.options ?? []).map((option) => {
          const active = selected.includes(option);
          return (
            <label key={option} className={optionClass(active)}>
              <input
                type="checkbox"
                value={option}
                checked={active}
                onChange={() => toggle(option)}
                className="sr-only"
              />
              <span
                className={cn(
                  "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[6px] border-2 transition-all",
                  active
                    ? "border-brand-600 bg-brand-600 dark:border-brand-400 dark:bg-brand-400"
                    : "border-ink-300 bg-white group-hover:border-brand-400 dark:border-white/25 dark:bg-transparent",
                )}
                aria-hidden="true"
              >
                <Check
                  className={cn(
                    "h-3 w-3 text-white transition-transform",
                    active ? "scale-100" : "scale-0",
                  )}
                  strokeWidth={3.2}
                />
              </span>
              <span className="leading-snug">{option}</span>
            </label>
          );
        })}
      </div>
    );
  }

  if (question.type === "select") {
    const selected = typeof value === "string" ? value : "";
    return (
      <div className="relative">
        <select
          aria-label={question.prompt}
          value={selected}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            "field cursor-pointer appearance-none pr-11",
            compact || dense ? "py-2.5 text-sm" : "py-3 text-[15px]",
            !selected && "text-ink-400 dark:text-slate-500",
            hasError && "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10",
          )}
        >
          <option value="" disabled className="text-ink-900 dark:text-slate-100">
            {question.placeholder ?? "Select an option"}
          </option>
          {(question.options ?? []).map((option) => (
            <option key={option} value={option} className="text-ink-900 dark:text-slate-100">
              {option}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      </div>
    );
  }

  const textValue = typeof value === "string" ? value : "";
  if (question.id === "tech_preferences") {
    return (
      <input
        type="text"
        aria-label={question.prompt}
        value={textValue}
        onChange={(event) => onChange(event.target.value)}
        placeholder={question.placeholder}
        className={cn(
          "field",
          dense ? "py-2.5 text-sm" : "py-3 text-[15px]",
          hasError && "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10",
        )}
      />
    );
  }

  return (
    <AutoTextarea
      aria-label={question.prompt}
      value={textValue}
      onChange={(event) => onChange(event.target.value)}
      placeholder={question.placeholder}
      minHeight={dense ? 84 : 104}
      maxLength={420}
      className={cn(
        "field leading-relaxed",
        dense ? "min-h-[84px] py-2.5 text-sm" : "min-h-[104px] py-3 text-[15px]",
        hasError && "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10",
      )}
    />
  );
}
