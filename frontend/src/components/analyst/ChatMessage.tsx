import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  PencilLine,
  RefreshCw,
  Save,
  Sparkles,
  User,
  X,
} from "lucide-react";
import type { AnalystMessage, AnswerValue, Project, Question } from "../../types";
import { SKIPPED_ANSWER_LABEL, type FlatQuestion } from "../../lib/conversation";
import { isAnswered } from "../../lib/requirements";
import { cn } from "../../lib/utils";
import { AnswerInput } from "../questions/AnswerInput";
import { AutoTextarea } from "../ui/AutoTextarea";
import { Button } from "../ui/Button";

export type TypingMode = "analysis" | "followup" | "question" | "confirmation";

const TYPING_LABELS: Record<TypingMode, string> = {
  analysis: "Reading your idea and framing the problem...",
  followup: "Thinking through your note...",
  question: "Preparing your next question...",
  confirmation: "Synthesizing your requirements...",
};

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
}

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-bold text-ink-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export function FormattedMessage({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-2">
      {lines.map((line, index) => {
        if (!line.trim()) return null;
        const spaced = index > 0 && !lines[index - 1]?.trim();
        if (line.startsWith("• ")) {
          return (
            <div key={index} className={spaced ? "mt-3.5 flex gap-2.5" : "flex gap-2.5"}>
              <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500 dark:bg-lime" />
              <p className="text-[13.5px] leading-relaxed text-ink-700 dark:text-slate-300">
                {renderInline(line.slice(2))}
              </p>
            </div>
          );
        }
        return (
          <p
            key={index}
            className={cn(
              "text-[13.5px] leading-relaxed text-ink-700 dark:text-slate-300",
              spaced && "mt-3.5",
            )}
          >
            {renderInline(line)}
          </p>
        );
      })}
    </div>
  );
}

export function AssistantAvatar() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-[0_8px_18px_-8px_rgba(85,66,228,0.8)]">
      <Sparkles className="h-4 w-4" strokeWidth={2.1} />
    </span>
  );
}

function UserAvatar() {
  return (
    <span className="mt-6 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-ink-600 dark:bg-white/10 dark:text-slate-200">
      <User className="h-4 w-4" />
    </span>
  );
}

export function TypingBubble({ mode }: { mode: TypingMode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-3"
      role="status"
      aria-live="polite"
    >
      <AssistantAvatar />
      <div>
        <p className="mb-1.5 text-[11px] font-semibold text-ink-500 dark:text-slate-400">
          Brief Analyst
        </p>
        <div className="inline-flex items-center gap-3 rounded-[20px] rounded-tl-md border border-ink-200/70 bg-white px-4 py-3.5 shadow-sm dark:border-white/[0.08] dark:bg-white/[0.04]">
          <span className="flex items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <motion.span
                key={dot}
                className="h-2 w-2 rounded-full bg-brand-500 dark:bg-brand-300"
                animate={{ y: [0, -5, 0], opacity: [0.35, 1, 0.35] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15 }}
              />
            ))}
          </span>
          <span className="text-[13px] font-medium text-ink-500 dark:text-slate-400">
            {TYPING_LABELS[mode]}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export interface MessageEditState {
  editingMessageId: string | null;
  draft: string;
  error: string;
  onDraftChange: (value: string) => void;
  onStartEdit: (message: AnalystMessage) => void;
  onCancelEdit: () => void;
  onSaveEdit: (message: AnalystMessage) => void;
}

interface ChatMessageRowProps {
  message: AnalystMessage;
  project: Project;
  question?: FlatQuestion;
  totalQuestions: number;
  isFirstUserMessage: boolean;
  hasProgress: boolean;
  busy: boolean;
  copied: boolean;
  regenerating: boolean;
  onCopy: (message: AnalystMessage) => void;
  onRegenerate: (message: AnalystMessage) => void;
  edit: MessageEditState;
  editingAnswer: boolean;
  onStartEditAnswer: (message: AnalystMessage) => void;
  onCancelEditAnswer: () => void;
  onSaveAnswer: (question: Question, value: AnswerValue) => void;
}

function ActionButton({
  label,
  onClick,
  disabled = false,
  active = false,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        active
          ? "text-emerald-600 dark:text-emerald-300"
          : "text-ink-400 hover:bg-ink-100 hover:text-ink-900 dark:text-slate-500 dark:hover:bg-white/[0.07] dark:hover:text-white",
      )}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

function AnswerEditPanel({
  question,
  initialValue,
  onCancel,
  onSave,
}: {
  question: Question;
  initialValue: AnswerValue | undefined;
  onCancel: () => void;
  onSave: (value: AnswerValue) => void;
}) {
  const [value, setValue] = useState<AnswerValue>(() => {
    if (Array.isArray(initialValue)) return [...initialValue];
    return typeof initialValue === "string" ? initialValue : "";
  });
  const [error, setError] = useState("");

  const change = (next: AnswerValue) => {
    setValue(next);
    if (error) setError("");
  };

  const save = () => {
    const cleaned: AnswerValue = Array.isArray(value) ? [...value] : value.trim();
    if (question.required && !isAnswered(cleaned)) {
      setError(
        question.type === "checkbox"
          ? "Pick at least one option, or cancel to keep your current answer."
          : "Add an answer before saving, or cancel to keep your current answer.",
      );
      return;
    }
    onSave(cleaned);
  };

  return (
    <div className="w-full rounded-[22px] rounded-tr-md border border-brand-300/80 bg-white p-3.5 text-left shadow-[0_14px_38px_-26px_rgba(85,66,228,0.5)] dark:border-brand-400/40 dark:bg-[#11111E]">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-600 dark:text-brand-300">
        Edit answer · {question.requirementLabel}
      </p>
      <p className="mt-1.5 text-[13.5px] font-bold leading-snug text-ink-950 dark:text-white">
        {question.prompt}
      </p>
      <div className="mt-3">
        <AnswerInput
          question={question}
          value={value}
          onChange={change}
          hasError={Boolean(error)}
          dense
        />
      </div>
      {error ? (
        <p
          role="alert"
          className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-300"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : (
        <p className="mt-2.5 text-[11px] text-ink-400 dark:text-slate-500">
          Saving refreshes your requirements and any downstream summary.
        </p>
      )}
      <div className="mt-3.5 flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel}>
          <X className="h-3.5 w-3.5" />
          Cancel
        </Button>
        <Button size="sm" variant="brand" onClick={save}>
          <Save className="h-3.5 w-3.5" />
          Save answer
        </Button>
      </div>
    </div>
  );
}

export function ChatMessageRow({
  message,
  project,
  question,
  totalQuestions,
  isFirstUserMessage,
  hasProgress,
  busy,
  copied,
  regenerating,
  onCopy,
  onRegenerate,
  edit,
  editingAnswer,
  onStartEditAnswer,
  onCancelEditAnswer,
  onSaveAnswer,
}: ChatMessageRowProps) {
  const editingMessage = edit.editingMessageId === message.id;
  const time = formatTime(message.createdAt);

  if (message.role === "user") {
    if (message.kind === "answer") {
      const skipped = message.content === SKIPPED_ANSWER_LABEL;
      const canEditAnswer = Boolean(question) && !busy;
      return (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex items-start justify-end gap-3"
          data-message-id={message.id}
          data-message-kind="answer"
          data-question-id={message.questionId}
        >
          <div
            className={cn(
              "flex flex-col items-end",
              editingAnswer ? "w-full max-w-[94%] sm:max-w-[82%]" : "max-w-[88%] sm:max-w-[76%]",
            )}
          >
            <p className="mb-1.5 flex flex-wrap items-center justify-end gap-x-1.5 text-[11px] font-semibold text-ink-500 dark:text-slate-400">
              You
              {question ? (
                <span className="font-normal text-ink-400 dark:text-slate-500">
                  · {question.question.requirementLabel}
                </span>
              ) : null}
              <span className="font-normal text-ink-400 dark:text-slate-500">{time}</span>
              {message.editedAt ? (
                <span className="rounded-full bg-ink-100 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink-500 dark:bg-white/[0.07] dark:text-slate-400">
                  edited
                </span>
              ) : null}
            </p>
            {editingAnswer && question ? (
              <AnswerEditPanel
                key={message.id}
                question={question.question}
                initialValue={project.answers[message.questionId ?? ""]}
                onCancel={onCancelEditAnswer}
                onSave={(value) => onSaveAnswer(question.question, value)}
              />
            ) : (
              <>
                <div
                  className={cn(
                    "max-w-full rounded-[22px] rounded-tr-md px-4 py-3 text-[13.5px] leading-relaxed shadow-[0_14px_30px_-18px_rgba(13,16,36,0.8)]",
                    skipped
                      ? "border border-dashed border-ink-300 bg-white text-ink-500 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-400"
                      : "bg-ink-950 text-white dark:bg-white dark:text-ink-950",
                  )}
                >
                  <p className="whitespace-pre-line break-words">{message.content}</p>
                </div>
                <div className="mt-1 flex items-center gap-1">
                  <ActionButton
                    label="Edit answer"
                    onClick={() => onStartEditAnswer(message)}
                    disabled={!canEditAnswer}
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                  </ActionButton>
                </div>
              </>
            )}
          </div>
          <UserAvatar />
        </motion.div>
      );
    }

    // Project idea (first message) or a follow-up note.
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex items-start justify-end gap-3"
        data-message-id={message.id}
        data-message-kind={message.kind ?? "user"}
        data-first-message={isFirstUserMessage ? "true" : undefined}
      >
        <div
          className={cn(
            "flex flex-col items-end",
            editingMessage
              ? "w-full max-w-[94%] sm:max-w-[82%]"
              : "max-w-[88%] sm:max-w-[76%]",
          )}
        >
          <p className="mb-1.5 flex flex-wrap items-center justify-end gap-x-1.5 text-[11px] font-semibold text-ink-500 dark:text-slate-400">
            You
            {isFirstUserMessage ? (
              <span className="font-normal text-ink-400 dark:text-slate-500">· Project idea</span>
            ) : null}
            <span className="font-normal text-ink-400 dark:text-slate-500">{time}</span>
            {message.editedAt ? (
              <span className="rounded-full bg-ink-100 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink-500 dark:bg-white/[0.07] dark:text-slate-400">
                edited
              </span>
            ) : null}
          </p>
          {editingMessage ? (
            <div className="w-full rounded-[22px] rounded-tr-md border border-brand-300/80 bg-white p-3 text-left shadow-sm dark:border-brand-400/40 dark:bg-[#11111E]">
              <AutoTextarea
                value={edit.draft}
                onChange={(event) => edit.onDraftChange(event.target.value)}
                minHeight={isFirstUserMessage ? 84 : 64}
                maxHeight={200}
                maxLength={isFirstUserMessage ? 600 : 500}
                autoFocus
                aria-label={isFirstUserMessage ? "Edit your project idea" : "Edit your message"}
                className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-[13.5px] leading-relaxed text-ink-950 transition focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100"
              />
              <p className="mt-2 text-[11px] leading-relaxed text-ink-400 dark:text-slate-500">
                {isFirstUserMessage
                  ? hasProgress
                    ? "Saving a new idea restarts clarification and clears existing answers, requirements, and any generated brief."
                    : "Saving refreshes the analyst's read of your idea and restarts the questions."
                  : "Saving updates this note and refreshes the analyst's reply."}
              </p>
              {edit.error ? (
                <p
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-300"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {edit.error}
                </p>
              ) : null}
              <div className="mt-2.5 flex flex-wrap justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={edit.onCancelEdit}>
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </Button>
                <Button size="sm" variant="brand" onClick={() => edit.onSaveEdit(message)}>
                  <Save className="h-3.5 w-3.5" />
                  {isFirstUserMessage && hasProgress ? "Save & restart" : "Save changes"}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="max-w-full rounded-[22px] rounded-tr-md bg-ink-950 px-4 py-3 text-[13.5px] leading-relaxed text-white shadow-[0_14px_30px_-18px_rgba(13,16,36,0.8)] dark:bg-white dark:text-ink-950">
                <p className="whitespace-pre-line break-words">{message.content}</p>
              </div>
              <div className="mt-1 flex items-center gap-1">
                <ActionButton
                  label={isFirstUserMessage ? "Edit idea" : "Edit message"}
                  onClick={() => edit.onStartEdit(message)}
                  disabled={busy}
                >
                  <PencilLine className="h-3.5 w-3.5" />
                </ActionButton>
              </div>
            </>
          )}
        </div>
        <UserAvatar />
      </motion.div>
    );
  }

  const isQuestion = message.kind === "question";
  const isConfirmation = message.kind === "confirmation";
  const canCopy = !isQuestion;
  const canRegenerate = isConfirmation || message.kind === "analysis" || message.kind === "followup";
  const badge = isConfirmation ? "Confirmed" : message.kind === "analysis" ? "Analysis" : "AI";
  const questionLabel = question
    ? `Question ${question.questionIndex + 1} of ${totalQuestions}`
    : "Question";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex items-start gap-3"
      data-message-id={message.id}
      data-message-kind={message.kind ?? "assistant"}
      data-question-id={message.questionId}
    >
      <AssistantAvatar />
      <div className="min-w-0 max-w-[92%] sm:max-w-[86%]">
        <p className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-ink-500 dark:text-slate-400">
          Brief Analyst
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em]",
              isConfirmation
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                : isQuestion
                  ? "bg-ink-100 text-ink-600 dark:bg-white/[0.07] dark:text-slate-300"
                  : "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-200",
            )}
          >
            {isQuestion ? questionLabel : badge}
          </span>
          <span className="font-normal text-ink-400 dark:text-slate-500">{time}</span>
        </p>
        <div
          className={cn(
            "rounded-[22px] rounded-tl-md border bg-white px-4 py-3.5 shadow-[0_2px_10px_-6px_rgba(13,16,36,0.14)] dark:bg-white/[0.04] sm:px-5",
            isConfirmation
              ? "border-emerald-300/70 dark:border-emerald-400/25"
              : isQuestion
                ? "border-ink-200/70 dark:border-white/[0.08]"
                : "border-ink-200/70 dark:border-white/[0.08]",
          )}
        >
          <FormattedMessage content={message.content} />
        </div>
        {canCopy || canRegenerate ? (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {canCopy ? (
              <ActionButton label={copied ? "Copied" : "Copy"} onClick={() => onCopy(message)} active={copied}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </ActionButton>
            ) : null}
            {canRegenerate ? (
              <ActionButton
                label={regenerating ? "Regenerating..." : "Regenerate"}
                onClick={() => onRegenerate(message)}
                disabled={busy}
              >
                <RefreshCw className={cn("h-3.5 w-3.5", regenerating && "animate-spin")} />
              </ActionButton>
            ) : null}
            {isConfirmation ? (
              <span className="ml-1 hidden items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-300 sm:inline-flex">
                <CheckCircle2 className="h-3.5 w-3.5" />
                All 12 answers captured
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}
