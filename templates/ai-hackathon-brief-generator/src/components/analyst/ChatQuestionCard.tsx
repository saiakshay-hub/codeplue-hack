import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight, ListChecks, SkipForward } from "lucide-react";
import type { AnswerValue, Question } from "../../types";
import type { FlatQuestion } from "../../lib/conversation";
import { isAnswered } from "../../lib/requirements";
import { cn } from "../../lib/utils";
import { AnswerInput } from "../questions/AnswerInput";
import { Button } from "../ui/Button";
import { AssistantAvatar } from "./ChatMessage";

function validationMessage(question: Question, value: AnswerValue): string {
  if (!question.required) return "";
  if (isAnswered(value)) return "";
  if (question.type === "checkbox") return "Pick at least one option to continue.";
  if (question.type === "text") return "Add a short answer so this requirement is grounded.";
  return "Choose the option that fits best.";
}

interface ChatQuestionCardProps {
  flat: FlatQuestion;
  total: number;
  handledCount: number;
  disabled?: boolean;
  onSubmit: (value: AnswerValue) => void;
}

/**
 * The single active clarification question, rendered as an assistant message
 * inside the conversation. Once submitted, it is recorded in the transcript
 * and the next question takes its place.
 */
export function ChatQuestionCard({
  flat,
  total,
  handledCount,
  disabled = false,
  onSubmit,
}: ChatQuestionCardProps) {
  const { question, set, setIndex, questionIndex } = flat;
  const [value, setValue] = useState<AnswerValue>(question.type === "checkbox" ? [] : "");
  const [error, setError] = useState("");

  const update = (next: AnswerValue) => {
    setValue(next);
    if (error) setError("");
  };

  const submit = () => {
    if (disabled) return;
    const cleaned: AnswerValue = Array.isArray(value) ? [...value] : value.trim();
    const message = validationMessage(question, cleaned);
    if (message) {
      setError(message);
      return;
    }
    onSubmit(cleaned);
  };

  const skip = () => {
    if (disabled) return;
    onSubmit(question.type === "checkbox" ? [] : "");
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    submit();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (
      event.key === "Enter" &&
      (event.metaKey || event.ctrlKey) &&
      !event.nativeEvent.isComposing &&
      (event.target as HTMLElement).tagName === "TEXTAREA"
    ) {
      event.preventDefault();
      submit();
    }
  };

  const progressPct = total > 0 ? Math.round((handledCount / total) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="flex items-start gap-3"
      data-question-id={question.id}
    >
      <AssistantAvatar />
      <div className="min-w-0 max-w-[94%] flex-1 sm:max-w-[88%]">
        <p className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-ink-500 dark:text-slate-400">
          Brief Analyst
          <span className="rounded-full bg-brand-600 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-white dark:bg-brand-400 dark:text-ink-950">
            Question {questionIndex + 1} of {total}
          </span>
          <span className="font-normal text-ink-400 dark:text-slate-500">Answer below to continue</span>
        </p>

        <form
          onSubmit={handleSubmit}
          onKeyDown={handleKeyDown}
          className="rounded-[22px] rounded-tl-md border border-brand-200/80 bg-white shadow-[0_18px_44px_-28px_rgba(85,66,228,0.6)] dark:border-brand-400/25 dark:bg-[#151428]"
        >
          <div className="px-4 pb-4 pt-3.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100/80 px-2.5 py-1 text-[10.5px] font-semibold text-ink-600 dark:bg-white/[0.06] dark:text-slate-300">
                <ListChecks className="h-3 w-3 text-brand-500" />
                Set {setIndex + 1} · {set.title}
              </span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em]",
                  question.required
                    ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"
                    : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
                )}
              >
                {question.required ? "Required" : "Optional"}
              </span>
              <span className="ml-auto inline-flex items-center gap-2">
                <span
                  className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-100 dark:bg-white/10 sm:w-20"
                  role="progressbar"
                  aria-label="Clarification progress"
                  aria-valuemin={0}
                  aria-valuemax={total}
                  aria-valuenow={handledCount}
                >
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400 transition-[width] duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </span>
                <span className="font-mono text-[10px] text-ink-400 dark:text-slate-500">
                  {handledCount}/{total}
                </span>
              </span>
            </div>

            <h3 className="mt-3 text-[15px] font-bold leading-snug tracking-[-0.01em] text-ink-950 dark:text-white">
              {question.prompt}
            </h3>
            {question.helper ? (
              <p className="mt-1 text-xs leading-relaxed text-ink-500 dark:text-slate-400">
                {question.helper}
              </p>
            ) : null}

            <div className="mt-4">
              <AnswerInput
                question={question}
                value={value}
                onChange={update}
                hasError={Boolean(error)}
                dense
              />
            </div>

            <AnimatePresence initial={false}>
              {error ? (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="alert"
                  className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-300"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {error}
                </motion.p>
              ) : null}
            </AnimatePresence>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button type="submit" variant="brand" size="sm" disabled={disabled} className="px-5">
                Submit Answer
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
              {!question.required ? (
                <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={skip}>
                  <SkipForward className="h-3.5 w-3.5" />
                  Skip this question
                </Button>
              ) : null}
              <span className="ml-auto hidden text-[10.5px] text-ink-400 dark:text-slate-500 lg:inline">
                {question.type === "text"
                  ? "Ctrl + Enter to submit"
                  : question.type === "checkbox"
                    ? "Select all that apply"
                    : "Change your selection freely before submitting"}
              </span>
            </div>
          </div>
        </form>
      </div>
    </motion.div>
  );
}
