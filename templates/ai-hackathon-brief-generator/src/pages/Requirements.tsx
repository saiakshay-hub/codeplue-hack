import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FolderX,
  ListChecks,
  LockKeyhole,
  MessageSquareText,
  PencilLine,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Target,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { generateQuestionSets } from "../lib/mockAI";
import {
  countAnsweredQuestions,
  describeScope,
  formatAnswer,
  isAnswered,
  isQuestionSetComplete,
} from "../lib/requirements";
import type { AnswerValue, Question, Requirement, RequirementCategory, Scope } from "../types";
import { cn, sleep } from "../lib/utils";
import { AutoTextarea } from "../components/ui/AutoTextarea";
import { Button, buttonStyles } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { AnswerInput } from "../components/questions/AnswerInput";

const CATEGORY_STYLES: Record<RequirementCategory, string> = {
  Problem: "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300",
  Audience: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  Scope: "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200",
  Technology: "bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  Impact: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  Constraints: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  Decision: "bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
};

const CATEGORY_OPTIONS: RequirementCategory[] = [
  "Scope",
  "Problem",
  "Audience",
  "Technology",
  "Impact",
  "Constraints",
  "Decision",
];

function originLabel(requirement: Requirement): string {
  if (requirement.origin === "manual") return "Added by you";
  if (requirement.origin === "resolved") return "Resolved decision";
  return requirement.edited ? "Edited by you" : `From ${requirement.source}`;
}

function RequirementRow({
  requirement,
  onSave,
  onRemove,
}: {
  requirement: Requirement;
  onSave: (value: string) => void;
  onRemove?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(requirement.value);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) setValue(requirement.value);
  }, [requirement.value, editing]);

  const startEditing = () => {
    setValue(requirement.value);
    setError("");
    setEditing(true);
  };

  const save = () => {
    if (!value.trim()) {
      setError("A requirement needs a value.");
      return;
    }
    onSave(value.trim());
    setEditing(false);
  };

  return (
    <div className="group px-5 py-4 transition-colors hover:bg-ink-50/50 dark:hover:bg-white/[0.02] sm:px-6">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 inline-flex shrink-0 items-center rounded-full px-2.5 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em]",
            CATEGORY_STYLES[requirement.category],
          )}
        >
          {requirement.category}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="text-sm font-bold text-ink-950 dark:text-white">{requirement.label}</h3>
            <span className="text-[11px] text-ink-400 dark:text-slate-500">{originLabel(requirement)}</span>
          </div>
          {editing ? (
            <div className="mt-2.5">
              <AutoTextarea
                value={value}
                onChange={(event) => {
                  setValue(event.target.value);
                  if (error) setError("");
                }}
                minHeight={44}
                className="field py-2.5 text-sm leading-relaxed"
                autoFocus
              />
              {error ? (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {error}
                </p>
              ) : null}
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button size="sm" variant="brand" onClick={save}>
                  <Save className="h-3.5 w-3.5" />
                  Save change
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(false);
                    setError("");
                    setValue(requirement.value);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-600 dark:text-slate-300">
              {requirement.value}
            </p>
          )}
        </div>
        {!editing ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={startEditing}
              aria-label={`Edit ${requirement.label}`}
              title="Edit requirement"
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-400 transition hover:bg-ink-100 hover:text-ink-900 dark:text-slate-500 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              <PencilLine className="h-3.5 w-3.5" />
            </button>
            {onRemove ? (
              <button
                type="button"
                onClick={onRemove}
                aria-label={`Remove ${requirement.label}`}
                title="Remove requirement"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-400 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function answerValidationMessage(question: Question): string {
  if (question.type === "checkbox") return "Select at least one option before saving.";
  if (question.type === "text") return "Add a short answer before saving.";
  return "Choose an option before saving.";
}

function ScopeListCard({
  title,
  subtitle,
  items,
  tone,
  placeholder,
  onAdd,
  onRemove,
}: {
  title: string;
  subtitle: string;
  items: string[];
  tone: "in" | "out";
  placeholder: string;
  onAdd: (value: string) => void;
  onRemove: (value: string) => void;
}) {
  const [newItem, setNewItem] = useState("");
  const isIn = tone === "in";
  const add = () => {
    const value = newItem.trim();
    if (!value) return;
    onAdd(value);
    setNewItem("");
  };
  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl border p-4 sm:p-5",
        isIn
          ? "border-emerald-200/70 bg-emerald-50/40 dark:border-emerald-400/15 dark:bg-emerald-400/[0.04]"
          : "border-rose-200/70 bg-rose-50/35 dark:border-rose-400/15 dark:bg-rose-400/[0.035]",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white",
            isIn ? "bg-emerald-500" : "bg-rose-500",
          )}
        >
          {isIn ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
        </span>
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink-950 dark:text-white">
            {title}
            <span className="rounded-full bg-white/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-ink-500 dark:bg-white/10 dark:text-slate-300">
              {items.length}
            </span>
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-500 dark:text-slate-400">{subtitle}</p>
        </div>
      </div>

      <ul className="mt-4 flex-1 space-y-2">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <motion.li
              key={item}
              layout
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -8 }}
              className="group flex items-start gap-2.5 rounded-xl bg-white/70 px-3 py-2.5 text-[13px] leading-snug text-ink-700 shadow-[0_1px_2px_rgba(13,16,36,0.04)] dark:bg-white/[0.04] dark:text-slate-200"
            >
              <span
                className={cn(
                  "mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full",
                  isIn ? "bg-emerald-500" : "bg-rose-400",
                )}
              />
              <span className="flex-1">{item}</span>
              <button
                type="button"
                onClick={() => onRemove(item)}
                aria-label={`Remove "${item}"`}
                className="rounded-full p-0.5 text-ink-300 opacity-100 transition hover:bg-rose-50 hover:text-rose-500 dark:text-slate-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {items.length === 0 ? (
          <li className="rounded-xl border border-dashed border-ink-300/70 px-3 py-4 text-center text-xs text-ink-400 dark:border-white/15 dark:text-slate-500">
            Nothing listed yet.
          </li>
        ) : null}
      </ul>

      <form
        className="mt-4 flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <input
          value={newItem}
          onChange={(event) => setNewItem(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="field h-10 flex-1 rounded-xl bg-white/80 py-2 text-[13px] dark:bg-white/[0.04]"
        />
        <button
          type="submit"
          aria-label={`Add to ${title.toLowerCase()}`}
          disabled={!newItem.trim()}
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white transition active:scale-95 disabled:opacity-40",
            isIn ? "bg-emerald-600 hover:bg-emerald-500" : "bg-rose-600 hover:bg-rose-500",
          )}
        >
          <Plus className="h-4 w-4" strokeWidth={2.3} />
        </button>
      </form>
    </div>
  );
}

export function Requirements() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    getProject,
    updateRequirement,
    addRequirement,
    removeRequirement,
    resolveUnresolved,
    updateScope,
    submitAnswerSet,
    generateBriefFor,
    pushToast,
  } = useApp();
  const project = getProject(id);
  const aliveRef = useRef(true);

  const [addingRequirement, setAddingRequirement] = useState(false);
  const [newReq, setNewReq] = useState<{ label: string; value: string; category: RequirementCategory }>({
    label: "",
    value: "",
    category: "Scope",
  });
  const [addError, setAddError] = useState("");

  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolutionValue, setResolutionValue] = useState("");
  const [resolutionError, setResolutionError] = useState("");

  const [editingAnswerKey, setEditingAnswerKey] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState<AnswerValue>("");
  const [answerError, setAnswerError] = useState("");

  const [editingScope, setEditingScope] = useState(false);
  const [scopeDraft, setScopeDraft] = useState("");
  const [scopeError, setScopeError] = useState("");

  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  useEffect(() => {
    setEditingAnswerKey(null);
    setResolvingId(null);
    setEditingScope(false);
    setAddingRequirement(false);
  }, [id]);

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={FolderX}
          title="Project not found"
          description="We couldn't find that project in this browser. It may have been deleted, or the link is from a different workspace."
          action={
            <Link to="/dashboard" className={buttonStyles("brand", "md")}>
              Back to dashboard
            </Link>
          }
          secondaryAction={
            <Link to="/analyst" className={buttonStyles("secondary", "md")}>
              Start a new idea
            </Link>
          }
        />
      </div>
    );
  }

  const sets = generateQuestionSets(project.idea, project.domain);

  if (project.step === "idea" || project.step === "questions") {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={LockKeyhole}
          title="Requirements unlock after clarification"
          description={`Finish the clarifying questions with the AI Analyst for "${project.title}" first. Every answer becomes a confirmed requirement, so this page stays grounded in your decisions.`}
          action={
            <Link to={`/analyst?project=${project.id}`} className={buttonStyles("brand", "md")}>
              <ListChecks className="h-4 w-4" />
              Continue clarifying
            </Link>
          }
          secondaryAction={
            <Link to="/dashboard" className={buttonStyles("secondary", "md")}>
              Back to dashboard
            </Link>
          }
        />
      </div>
    );
  }

  const { confirmed, unresolved, scope } = project.requirements;
  const questions = sets.reduce((total, set) => total + set.questions.length, 0);
  const answeredCount = countAnsweredQuestions(sets, project.answers).answered;
  const scopeText = describeScope(project, scope);

  const startResolve = (unresolvedId: string) => {
    setResolvingId(unresolvedId);
    setResolutionValue("");
    setResolutionError("");
  };

  const saveResolution = (unresolvedId: string) => {
    if (!resolutionValue.trim()) {
      setResolutionError("Write a short decision so the team knows what was agreed.");
      return;
    }
    resolveUnresolved(project.id, unresolvedId, resolutionValue.trim());
    setResolvingId(null);
    setResolutionValue("");
    setResolutionError("");
    pushToast("Decision locked and moved into confirmed requirements.");
  };

  const startEditAnswer = (key: string, question: Question) => {
    setEditingAnswerKey(key);
    setAnswerError("");
    const saved = project.answers[question.id];
    if (saved !== undefined) {
      setAnswerDraft(Array.isArray(saved) ? [...saved] : saved);
    } else {
      setAnswerDraft(question.type === "checkbox" ? [] : "");
    }
  };

  const saveAnswer = (setIndex: number, question: Question) => {
    const raw = answerDraft;
    const cleaned: AnswerValue = Array.isArray(raw) ? [...raw] : typeof raw === "string" ? raw.trim() : "";
    if (question.required && !isAnswered(cleaned)) {
      setAnswerError(answerValidationMessage(question));
      return;
    }
    submitAnswerSet(project.id, setIndex, { [question.id]: cleaned });
    setEditingAnswerKey(null);
    setAnswerError("");
    pushToast("Answer updated. Requirements refreshed.");
  };

  const saveScopeSummary = () => {
    if (!scopeDraft.trim()) {
      setScopeError("The scope statement cannot be empty.");
      return;
    }
    const nextScope: Scope = { ...scope, summary: scopeDraft.trim() };
    updateScope(project.id, nextScope);
    setEditingScope(false);
    setScopeError("");
    pushToast("Scope statement updated.");
  };

  const addScopeItem = (key: "inScope" | "outOfScope", value: string) => {
    if (scope[key].some((item) => item.toLowerCase() === value.toLowerCase())) {
      pushToast("That item is already on the list.", "info");
      return;
    }
    updateScope(project.id, { ...scope, [key]: [...scope[key], value] });
    pushToast(key === "inScope" ? "Added to in-scope items." : "Added to out-of-scope items.");
  };

  const removeScopeItem = (key: "inScope" | "outOfScope", value: string) => {
    updateScope(project.id, { ...scope, [key]: scope[key].filter((item) => item !== value) });
    pushToast("Scope updated.");
  };

  const handleGenerateBrief = async () => {
    if (generating) return;
    setGenerating(true);
    await sleep(1150);
    const brief = generateBriefFor(project.id);
    if (!brief) {
      if (aliveRef.current) setGenerating(false);
      return;
    }
    if (!aliveRef.current) return;
    pushToast("Your project brief is ready to edit and export.");
    navigate(`/projects/${project.id}/brief`);
  };

  const addNewRequirement = () => {
    if (!newReq.label.trim() || !newReq.value.trim()) {
      setAddError("Add a short label and a clear value.");
      return;
    }
    addRequirement(project.id, {
      label: newReq.label.trim(),
      value: newReq.value.trim(),
      category: newReq.category,
    });
    setNewReq({ label: "", value: "", category: "Scope" });
    setAddError("");
    setAddingRequirement(false);
    pushToast("Requirement added to the confirmed list.");
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <ClipboardCheck className="h-3.5 w-3.5" />
              Requirements · {project.title}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-ink-950 dark:text-white sm:text-4xl">
              The build contract for{" "}
              <span className="font-serif text-[1.1em] font-normal italic tracking-[-0.01em] text-brand-600 dark:text-lime">
                {project.title}.
              </span>
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-500 dark:text-slate-400 sm:text-[15px]">
              Everything confirmed from your answers, plus the open decisions worth locking before
              you build. Edit any line - this document stays alive as your thinking sharpens.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            {project.brief ? (
              <Link to={`/projects/${project.id}/brief`} className={buttonStyles("brand", "lg")}>
                <Sparkles className="h-4 w-4" />
                Open project brief
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Button variant="brand" size="lg" loading={generating} onClick={() => void handleGenerateBrief()}>
                {generating ? "Generating brief..." : "Generate project brief"}
                {!generating ? <Sparkles className="h-4 w-4" /> : null}
              </Button>
            )}
          </div>
        </div>

        {project.brief ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200/70 bg-amber-50/60 px-4 py-3 text-[12.5px] leading-relaxed text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-200">
            <RefreshCw className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>
              Your brief already exists. Edits here update the requirements document; to pull them
              into the brief, use <span className="font-semibold">Refresh from requirements</span> on
              the brief page.
            </p>
          </div>
        ) : null}
      </motion.div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Confirmed requirements",
            value: confirmed.length,
            helper: "Grounded in your answers",
            icon: ClipboardCheck,
            tone: "bg-teal-50 text-teal-600 dark:bg-teal-400/10 dark:text-teal-300",
          },
          {
            label: "Open decisions",
            value: unresolved.length,
            helper: unresolved.length === 0 ? "Everything is locked" : "Worth resolving before build",
            icon: AlertTriangle,
            tone: "bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300",
          },
          {
            label: "Answers captured",
            value: `${answeredCount}/${questions}`,
            helper: `${sets.length} clarification sets`,
            icon: MessageSquareText,
            tone: "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300",
          },
        ].map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05, duration: 0.3 }}
              className="surface-soft flex items-center gap-3.5 p-4"
            >
              <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", stat.tone)}>
                <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-2xl font-extrabold leading-none tracking-[-0.03em] text-ink-950 dark:text-white">
                  {stat.value}
                </p>
                <p className="mt-1 truncate text-[12.5px] font-semibold text-ink-700 dark:text-slate-200">
                  {stat.label}
                </p>
                <p className="truncate text-[11px] text-ink-400 dark:text-slate-500">{stat.helper}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      <AnimatePresence>
        {generating ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-3 rounded-2xl border border-brand-200/70 bg-brand-50/70 px-4 py-3.5 dark:border-brand-400/25 dark:bg-brand-500/[0.1]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                <Sparkles className="h-4 w-4 animate-pulse" />
              </span>
              <div>
                <p className="text-[13px] font-bold text-ink-900 dark:text-white">
                  Writing your structured brief...
                </p>
                <p className="text-xs text-ink-500 dark:text-slate-400">
                  Shaping the problem, solution, objectives, tech stack, and implementation plan.
                </p>
              </div>
              <span className="ml-auto flex items-center gap-1">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="h-1.5 w-1.5 rounded-full bg-brand-500"
                    animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.14 }}
                  />
                ))}
              </span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="surface overflow-hidden"
          >
            <div className="flex flex-col gap-3 border-b border-ink-200/60 px-5 py-4 dark:border-white/[0.07] sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-ink-950 dark:text-white">
                  <ClipboardCheck className="h-4 w-4 text-teal-500" />
                  Confirmed requirements
                </h2>
                <p className="mt-0.5 text-xs text-ink-500 dark:text-slate-400">
                  The non-negotiables, derived from your answers. Click the pencil to refine any line.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setAddingRequirement((current) => !current);
                  setAddError("");
                }}
                className="w-fit shrink-0"
              >
                {addingRequirement ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {addingRequirement ? "Close" : "Add requirement"}
              </Button>
            </div>

            <AnimatePresence initial={false}>
              {addingRequirement ? (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden border-b border-ink-200/60 bg-ink-50/50 dark:border-white/[0.07] dark:bg-white/[0.02]"
                >
                  <div className="space-y-3 px-5 py-4 sm:px-6">
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_170px]">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-ink-600 dark:text-slate-300">
                          Requirement label
                        </label>
                        <input
                          value={newReq.label}
                          onChange={(event) => {
                            setNewReq((current) => ({ ...current, label: event.target.value }));
                            if (addError) setAddError("");
                          }}
                          placeholder="e.g., Offline demo mode"
                          className="field py-2.5"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-ink-600 dark:text-slate-300">
                          Category
                        </label>
                        <select
                          value={newReq.category}
                          onChange={(event) =>
                            setNewReq((current) => ({
                              ...current,
                              category: event.target.value as RequirementCategory,
                            }))
                          }
                          className="field cursor-pointer py-2.5"
                        >
                          {CATEGORY_OPTIONS.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-ink-600 dark:text-slate-300">
                        What exactly must be true?
                      </label>
                      <AutoTextarea
                        value={newReq.value}
                        onChange={(event) => {
                          setNewReq((current) => ({ ...current, value: event.target.value }));
                          if (addError) setAddError("");
                        }}
                        minHeight={44}
                        placeholder="Describe the requirement in one clear sentence."
                        className="field py-2.5 text-sm leading-relaxed"
                      />
                    </div>
                    {addError ? (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {addError}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="brand" onClick={addNewRequirement}>
                        <Save className="h-3.5 w-3.5" />
                        Save requirement
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setAddingRequirement(false);
                          setAddError("");
                          setNewReq({ label: "", value: "", category: "Scope" });
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {confirmed.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-semibold text-ink-800 dark:text-slate-200">
                  No confirmed requirements yet.
                </p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-ink-500 dark:text-slate-400">
                  Add one manually, or revise your answers below to regenerate them from scratch.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-ink-200/50 dark:divide-white/[0.06]">
                {confirmed.map((requirement) => (
                  <RequirementRow
                    key={requirement.id}
                    requirement={requirement}
                    onSave={(value) => {
                      updateRequirement(project.id, requirement.id, value);
                      pushToast("Requirement updated.");
                    }}
                    onRemove={
                      requirement.origin === "auto"
                        ? undefined
                        : () => {
                            removeRequirement(project.id, requirement.id);
                            pushToast("Requirement removed.", "info");
                          }
                    }
                  />
                ))}
              </div>
            )}
          </motion.section>

          <motion.section
            id="answers"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.35 }}
            className="surface scroll-mt-24 overflow-hidden"
          >
            <div className="border-b border-ink-200/60 px-5 py-4 dark:border-white/[0.07] sm:px-6">
              <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-ink-950 dark:text-white">
                <MessageSquareText className="h-4 w-4 text-brand-500" />
                User answers
              </h2>
              <p className="mt-0.5 text-xs text-ink-500 dark:text-slate-400">
                The raw decisions behind every requirement. Edit an answer and auto-derived
                requirements update instantly, while your manual edits stay put.
              </p>
            </div>

            <div className="divide-y divide-ink-200/60 dark:divide-white/[0.07]">
              {sets.map((set, setIndex) => {
                const setDone = isQuestionSetComplete(set, project.answers);
                return (
                  <div key={set.id} className="px-5 py-5 sm:px-6">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10px] font-bold",
                          setDone
                            ? "bg-emerald-500 text-white"
                            : "bg-ink-100 text-ink-500 dark:bg-white/[0.07] dark:text-slate-400",
                        )}
                      >
                        {setDone ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : setIndex + 1}
                      </span>
                      <h3 className="text-sm font-bold text-ink-950 dark:text-white">{set.title}</h3>
                      <span className="text-[11px] text-ink-400 dark:text-slate-500">
                        {set.questions.length} questions
                      </span>
                    </div>

                    <div className="mt-4 space-y-5">
                      {set.questions.map((question, questionIndex) => {
                        const key = `${setIndex}:${question.id}`;
                        const editing = editingAnswerKey === key;
                        const saved = project.answers[question.id];
                        const displayValue = isAnswered(saved)
                          ? formatAnswer(question, saved as AnswerValue)
                          : "Not answered";
                        return (
                          <div key={question.id} className="border-l-2 border-ink-200/70 pl-4 dark:border-white/10">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-400 dark:text-slate-500">
                                  Q{questionIndex + 1}
                                  {!question.required ? " · Optional" : ""}
                                </p>
                                <p className="mt-1 text-[13px] font-semibold leading-snug text-ink-800 dark:text-slate-200">
                                  {question.prompt}
                                </p>
                              </div>
                              {!editing ? (
                                <button
                                  type="button"
                                  onClick={() => startEditAnswer(key, question)}
                                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-brand-600 transition hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-500/10"
                                >
                                  <PencilLine className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                              ) : null}
                            </div>

                            {editing ? (
                              <div className="mt-3">
                                <AnswerInput
                                  question={question}
                                  value={answerDraft}
                                  onChange={(value) => {
                                    setAnswerDraft(value);
                                    if (answerError) setAnswerError("");
                                  }}
                                  hasError={Boolean(answerError)}
                                  compact
                                />
                                {answerError ? (
                                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                                    <AlertCircle className="h-3.5 w-3.5" />
                                    {answerError}
                                  </p>
                                ) : null}
                                <div className="mt-3 flex flex-wrap gap-2">
                                  <Button size="sm" variant="brand" onClick={() => saveAnswer(setIndex, question)}>
                                    <Save className="h-3.5 w-3.5" />
                                    Save answer
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setEditingAnswerKey(null);
                                      setAnswerError("");
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <p
                                className={cn(
                                  "mt-2 whitespace-pre-line text-[13.5px] leading-relaxed",
                                  isAnswered(saved)
                                    ? "text-ink-600 dark:text-slate-300"
                                    : "italic text-ink-400 dark:text-slate-500",
                                )}
                              >
                                {displayValue}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.35 }}
            className="surface overflow-hidden"
          >
            <div className="flex flex-col gap-3 border-b border-ink-200/60 px-5 py-4 dark:border-white/[0.07] sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-ink-950 dark:text-white">
                  <Target className="h-4 w-4 text-brand-500" />
                  Project scope
                </h2>
                <p className="mt-0.5 text-xs text-ink-500 dark:text-slate-400">
                  One statement your team can rally around, plus what is explicitly in and out.
                </p>
              </div>
              {!editingScope ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-fit shrink-0"
                  onClick={() => {
                    setScopeDraft(scopeText);
                    setScopeError("");
                    setEditingScope(true);
                  }}
                >
                  <PencilLine className="h-3.5 w-3.5" />
                  Edit statement
                </Button>
              ) : null}
            </div>

            <div className="px-5 py-5 sm:px-6">
              {editingScope ? (
                <div className="rounded-2xl border border-brand-200/70 bg-brand-50/50 p-4 dark:border-brand-400/25 dark:bg-brand-500/[0.08]">
                  <label className="mb-2 block text-xs font-semibold text-ink-700 dark:text-slate-200">
                    Scope statement
                  </label>
                  <AutoTextarea
                    value={scopeDraft}
                    onChange={(event) => {
                      setScopeDraft(event.target.value);
                      if (scopeError) setScopeError("");
                    }}
                    minHeight={96}
                    className="field bg-white py-3 text-sm leading-relaxed dark:bg-[#11111E]"
                    autoFocus
                  />
                  {scopeError ? (
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {scopeError}
                    </p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="brand" onClick={saveScopeSummary}>
                      <Save className="h-3.5 w-3.5" />
                      Save statement
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingScope(false);
                        setScopeError("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <blockquote className="rounded-2xl border-l-4 border-brand-500 bg-ink-50/60 px-4 py-4 text-[14.5px] leading-relaxed text-ink-700 dark:bg-white/[0.03] dark:text-slate-200 sm:px-5">
                  {scopeText}
                </blockquote>
              )}

              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                <ScopeListCard
                  title="In scope"
                  subtitle="What the MVP will ship and prove."
                  items={scope.inScope}
                  tone="in"
                  placeholder="Add an in-scope item..."
                  onAdd={(value) => addScopeItem("inScope", value)}
                  onRemove={(value) => removeScopeItem("inScope", value)}
                />
                <ScopeListCard
                  title="Out of scope"
                  subtitle="What you are deliberately not building."
                  items={scope.outOfScope}
                  tone="out"
                  placeholder="Add an out-of-scope item..."
                  onAdd={(value) => addScopeItem("outOfScope", value)}
                  onRemove={(value) => removeScopeItem("outOfScope", value)}
                />
              </div>
            </div>
          </motion.section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="surface p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-ink-950 dark:text-white">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Unresolved details
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-500 dark:text-slate-400">
                  Resolve an open decision and it moves straight into your confirmed requirements.
                </p>
              </div>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
                {unresolved.length} open
              </span>
            </div>

            {unresolved.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-4 text-center dark:border-emerald-400/20 dark:bg-emerald-400/[0.05]">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <p className="mt-2.5 text-sm font-bold text-ink-900 dark:text-white">
                  Every decision is locked.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-500 dark:text-slate-400">
                  Nothing is left ambiguous. Your requirements are fully confirmed and ready to
                  become a brief.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {unresolved.map((item) => {
                  const resolving = resolvingId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-amber-200/70 bg-amber-50/45 p-4 dark:border-amber-400/20 dark:bg-amber-400/[0.04]"
                    >
                      <p className="flex items-start gap-2 text-[13px] font-bold text-ink-950 dark:text-white">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                        {item.label}
                      </p>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-600 dark:text-slate-300">
                        {item.detail}
                      </p>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-400 dark:text-slate-500">
                        {item.whyItMatters}
                      </p>

                      {resolving ? (
                        <div className="mt-3">
                          <AutoTextarea
                            value={resolutionValue}
                            onChange={(event) => {
                              setResolutionValue(event.target.value);
                              if (resolutionError) setResolutionError("");
                            }}
                            minHeight={68}
                            placeholder="Write the decision your team is making..."
                            className="field bg-white py-2.5 text-[13px] leading-relaxed dark:bg-[#11111E]"
                            autoFocus
                          />
                          {resolutionError ? (
                            <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-rose-600 dark:text-rose-300">
                              <AlertCircle className="h-3.5 w-3.5" />
                              {resolutionError}
                            </p>
                          ) : null}
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <Button size="sm" variant="brand" onClick={() => saveResolution(item.id)}>
                              <Check className="h-3.5 w-3.5" />
                              Lock decision
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setResolvingId(null);
                                setResolutionError("");
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startResolve(item.id)}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:border-amber-400 hover:bg-amber-50 dark:border-amber-400/25 dark:bg-white/[0.04] dark:text-amber-200 dark:hover:bg-amber-400/10"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Resolve decision
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.section>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="relative overflow-hidden rounded-3xl bg-ink-950 p-5 text-white dark:border dark:border-white/10 dark:bg-[#10101E]"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-500/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-lime/20 blur-3xl" />
            <div className="relative">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lime">
                <Sparkles className="h-4 w-4" />
              </span>
              <h3 className="mt-3 text-base font-bold tracking-tight">
                {project.brief ? "Keep brief and requirements in sync." : "Ready for the final draft?"}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-300">
                {project.brief
                  ? "If you changed anything here, refresh the brief from requirements so your PDF stays accurate."
                  : "Turn this document into a structured brief with problem, solution, objectives, features, tech stack, and a timed build plan."}
              </p>
              {project.brief ? (
                <Link
                  to={`/projects/${project.id}/brief`}
                  className={buttonStyles("lime", "sm", "mt-4 w-full")}
                >
                  Open brief
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Button
                  variant="lime"
                  size="sm"
                  loading={generating}
                  onClick={() => void handleGenerateBrief()}
                  className="mt-4 w-full"
                >
                  {generating ? "Generating..." : "Generate brief"}
                  {!generating ? <ArrowRight className="h-3.5 w-3.5" /> : null}
                </Button>
              )}
            </div>
          </motion.div>
        </aside>
      </div>
    </div>
  );
}


