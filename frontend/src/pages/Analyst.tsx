import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Loader2,
  Plus,
  Sparkles,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { DOMAINS } from "../data/domains";
import {
  countHandledQuestions,
  flattenQuestions,
  getActiveQuestion,
} from "../lib/conversation";
import {
  FOLLOW_UP_SUGGESTIONS,
  generateAnalystReply,
  generateFollowUpReply,
  getQuestionSets,
} from "../lib/mockAI";
import { requestAgent } from "../lib/agentApi";
import { allQuestionSetsComplete } from "../lib/requirements";
import { projectRoute, sleep, stepLabel, truncate } from "../lib/utils";
import type { AnalystMessage, AnswerValue, Project, Question } from "../types";
import { AutoTextarea } from "../components/ui/AutoTextarea";
import { Button, buttonStyles } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { Modal } from "../components/ui/Modal";
import { ChatQuestionCard } from "../components/analyst/ChatQuestionCard";
import {
  AssistantAvatar,
  ChatMessageRow,
  TypingBubble,
  type MessageEditState,
  type TypingMode,
} from "../components/analyst/ChatMessage";

const HERO_SUGGESTIONS = [
  "An app that turns lecture notes into adaptive quizzes",
  "A voice-first symptom diary that spots patterns",
  "A campus food-waste tracker with AI actions",
  "A financial copilot for gig workers",
];

function makeAgentRequest(project: Project, followUp?: string) {
  const questionSets = getQuestionSets(project);
  const answers: Record<string, AnswerValue> = {};
  const previousQuestions: string[] = [];
  for (const set of questionSets) {
    for (const question of set.questions) {
      previousQuestions.push(question.prompt);
      if (project.answers[question.id] !== undefined) {
        answers[question.prompt] = project.answers[question.id];
      }
    }
  }
  return {
    project_info: project.idea,
    answers,
    previous_questions: previousQuestions,
    ...(followUp ? { follow_up: followUp } : {}),
  };
}

function fallbackCopy(text: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function NextStepCard({ project }: { project: Project }) {
  const hasBrief = project.step === "brief" && Boolean(project.brief);
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="surface mt-6 flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7"
    >
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-[0_16px_30px_-16px_rgba(16,185,129,0.7)]">
          {hasBrief ? <FileText className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
        </span>
        <div>
          <p className="eyebrow !text-emerald-600 dark:!text-emerald-300">
            {hasBrief ? "Brief ready" : "Clarification complete"}
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-ink-950 dark:text-white">
            {hasBrief
              ? "Your brief is ready to polish and export."
              : "Your answers are now a living requirements doc."}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-500 dark:text-slate-400">
            {hasBrief
              ? "Review the generated structure, edit any section inline, and download a submission-ready PDF."
              : "Check the confirmed requirements, resolve the remaining open decisions, then generate your structured project brief."}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2.5">
        {hasBrief ? (
          <>
            <Link to={`/projects/${project.id}/brief`} className={buttonStyles("brand", "md")}>
              Open project brief
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to={`/projects/${project.id}/requirements`}
              className={buttonStyles("secondary", "md")}
            >
              Requirements
            </Link>
          </>
        ) : (
          <Link
            to={`/projects/${project.id}/requirements`}
            className={buttonStyles("brand", "md")}
          >
            Review requirements
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </motion.section>
  );
}

interface PendingIdeaReset {
  messageId: string;
  idea: string;
}

export function Analyst() {
  const {
    projects,
    getProject,
    createProject,
    applyAgentResponse,
    recordIdeaAnalysis,
    addUserMessage,
    addFollowUpReply,
    answerQuestion,
    editUserMessage,
    regenerateReply,
    updateProjectDetails,
    pushToast,
  } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { id: legacyId } = useParams();

  const projectId = searchParams.get("project") ?? legacyId;
  const project = getProject(projectId ?? undefined);

  const [input, setInput] = useState("");
  const [heroError, setHeroError] = useState("");
  const [starting, setStarting] = useState(false);
  const [agentError, setAgentError] = useState("");
  const [agentRetryFollowUp, setAgentRetryFollowUp] = useState<string | undefined>();

  const [followUp, setFollowUp] = useState("");
  const [thinking, setThinking] = useState(false);
  const [thinkingMode, setThinkingMode] = useState<TypingMode>("analysis");

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [editError, setEditError] = useState("");
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingIdeaReset, setPendingIdeaReset] = useState<PendingIdeaReset | null>(null);

  const heroInputRef = useRef<HTMLTextAreaElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const aliveRef = useRef(true);
  const copyTimerRef = useRef<number | null>(null);
  const typingTokenRef = useRef(0);

  const needsAnalysis = Boolean(
    project &&
      (project.agentWorkflow
        ? project.agentStatus === "pending" &&
          !project.messages.some((message) => message.role === "assistant")
        : project.step === "idea" &&
          !project.messages.some((message) => message.role === "assistant")),
  );

  const resumable = useMemo(() => {
    return [...projects]
      .filter((item) => item.status !== "completed")
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];
  }, [projects]);

  const sets = project ? getQuestionSets(project) : [];
  const flatQuestions = flattenQuestions(sets);
  const activeQuestion = project ? getActiveQuestion(sets, project.answers) : undefined;
  const handledCount = project ? countHandledQuestions(sets, project.answers) : 0;
  const allComplete = project ? allQuestionSetsComplete(sets, project.answers) : false;
  const totalQuestions = flatQuestions.length;

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    typingTokenRef.current += 1;
    setThinking(false);
    setThinkingMode("analysis");
    setStarting(false);
    setFollowUp("");
    setHeroError("");
    setAgentError("");
    setAgentRetryFollowUp(undefined);
    setEditingMessageId(null);
    setEditDraft("");
    setEditError("");
    setEditingAnswerId(null);
    setRegeneratingId(null);
    setCopiedId(null);
    setPendingIdeaReset(null);
  }, [projectId]);

  const requestDjango = async (
    target: Project,
    followUpText: string | undefined,
    token: number,
  ) => {
    setAgentError("");
    try {
      const response = await requestAgent(makeAgentRequest(target, followUpText));
      applyAgentResponse(target.id, response);
      setAgentRetryFollowUp(undefined);
    } catch (error) {
      if (aliveRef.current && typingTokenRef.current === token) {
        setAgentRetryFollowUp(followUpText);
        setAgentError(
          error instanceof Error ? error.message : "The Django analysis request failed.",
        );
      }
    } finally {
      if (aliveRef.current && typingTokenRef.current === token) setThinking(false);
    }
  };

  useEffect(() => {
    if (!needsAnalysis || !project) return;
    let cancelled = false;
    const activeProject = project;
    typingTokenRef.current += 1;
    const token = typingTokenRef.current;
    setThinkingMode("analysis");
    setThinking(true);
    if (activeProject.agentWorkflow) {
      void requestDjango(activeProject, undefined, token);
    } else {
      const reply = generateAnalystReply(
        activeProject.idea,
        activeProject.domain,
        activeProject.title,
      );
      (async () => {
        await sleep(1500);
        if (cancelled) return;
        recordIdeaAnalysis(activeProject.id, reply);
        if (aliveRef.current && typingTokenRef.current === token) setThinking(false);
      })();
    }
    return () => {
      cancelled = true;
    };
    // Only re-run when a new project needs its initial analysis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsAnalysis, project?.id]);

  // Keep the newest message, question card, or typing bubble in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [project?.messages.length, thinking, thinkingMode, activeQuestion?.question.id, projectId]);

  const submitHero = () => {
    const idea = input.trim().replace(/\s+/g, " ");
    if (idea.length < 8) {
      setHeroError("Give me a little more to work with - a full sentence is plenty.");
      heroInputRef.current?.focus();
      return;
    }
    setHeroError("");
    setStarting(true);
    const { project: created } = createProject(idea);
    setInput("");
    navigate(`/analyst?project=${created.id}`, { replace: true });
  };

  const handleHeroSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    submitHero();
  };

  const handleHeroKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submitHero();
    }
  };

  const busy = thinking || regeneratingId !== null;

  const handleFollowUp = async (preset?: string) => {
    if (!project || busy) return;
    const message = (preset ?? followUp).trim();
    if (!message) return;
    const activeProject = project;
    typingTokenRef.current += 1;
    const token = typingTokenRef.current;
    setFollowUp("");
    setThinkingMode("followup");
    setThinking(true);
    addUserMessage(activeProject.id, message);
    if (activeProject.agentWorkflow) {
      await requestDjango(activeProject, message, token);
      return;
    }
    await sleep(1250);
    const reply = generateFollowUpReply(
      activeProject.idea,
      activeProject.domain,
      message,
      activeProject.title,
    );
    addFollowUpReply(activeProject.id, reply);
    if (aliveRef.current && typingTokenRef.current === token) setThinking(false);
  };

  const handleFollowUpSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void handleFollowUp();
  };

  const handleFollowUpKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void handleFollowUp();
    }
  };

  const retryAgentRequest = () => {
    if (!project || busy) return;
    typingTokenRef.current += 1;
    const token = typingTokenRef.current;
    setThinkingMode("analysis");
    setThinking(true);
    void requestDjango(project, agentRetryFollowUp, token);
  };

  const handleCopy = (message: AnalystMessage) => {
    const markCopied = () => {
      if (!aliveRef.current) return;
      setCopiedId(message.id);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        if (aliveRef.current) {
          setCopiedId((current) => (current === message.id ? null : current));
        }
      }, 1800);
    };
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard
          .writeText(message.content)
          .then(markCopied)
          .catch(() => {
            if (fallbackCopy(message.content)) markCopied();
          });
      } else if (fallbackCopy(message.content)) {
        markCopied();
      }
    } catch {
      if (fallbackCopy(message.content)) markCopied();
    }
  };

  const handleRegenerate = async (message: AnalystMessage) => {
    if (!project || busy) return;
    const activeProject = project;
    setRegeneratingId(message.id);
    if (activeProject.agentWorkflow) {
      typingTokenRef.current += 1;
      const token = typingTokenRef.current;
      setThinkingMode("analysis");
      setThinking(true);
      await requestDjango(activeProject, undefined, token);
      setRegeneratingId((current) => (current === message.id ? null : current));
      return;
    }
    await sleep(900);
    if (!aliveRef.current) return;
    const ok = regenerateReply(activeProject.id, message.id);
    setRegeneratingId((current) => (current === message.id ? null : current));
    if (ok) pushToast("Response regenerated.");
  };

  const handleSubmitAnswer = (value: AnswerValue) => {
    if (!project || !activeQuestion || busy) return;
    const activeProject = project;
    const questionId = activeQuestion.question.id;
    const nextAnswers = { ...activeProject.answers, [questionId]: value };
    const nextActive = getActiveQuestion(sets, nextAnswers);
    const nextComplete = allQuestionSetsComplete(sets, nextAnswers);
    const mode: TypingMode = activeProject.agentWorkflow
      ? "analysis"
      : nextComplete && !nextActive
        ? "confirmation"
        : "question";

    const result = answerQuestion(activeProject.id, questionId, value);
    if (!result.changed) return;

    typingTokenRef.current += 1;
    const token = typingTokenRef.current;
    setThinkingMode(mode);
    setThinking(true);
    if (activeProject.agentWorkflow && result.allComplete) {
      void requestDjango(
        { ...activeProject, answers: nextAnswers },
        undefined,
        token,
      );
      return;
    }
    if (activeProject.agentWorkflow) {
      setThinking(false);
      return;
    }
    (async () => {
      await sleep(mode === "confirmation" ? 1000 : 850);
      if (aliveRef.current && typingTokenRef.current === token) setThinking(false);
    })();
  };

  const handleSaveAnswerEdit = (question: Question, value: AnswerValue) => {
    if (!project || busy) return;
    const result = answerQuestion(project.id, question.id, value);
    setEditingAnswerId(null);
    if (!result.changed) {
      pushToast("No changes to save.", "info");
      return;
    }
    pushToast("Answer updated. Requirements refreshed.");
    if (project.agentWorkflow && result.allComplete) {
      typingTokenRef.current += 1;
      const token = typingTokenRef.current;
      setThinkingMode("analysis");
      setThinking(true);
      void requestDjango(
        { ...project, answers: { ...project.answers, [question.id]: value } },
        undefined,
        token,
      );
    }
  };

  const cancelEdit = () => {
    setEditingMessageId(null);
    setEditDraft("");
    setEditError("");
  };

  const startEdit = (message: AnalystMessage) => {
    if (busy) return;
    setEditingAnswerId(null);
    setEditingMessageId(message.id);
    setEditDraft(message.content);
    setEditError("");
  };

  const saveEdit = (message: AnalystMessage) => {
    if (!project || busy) return;
    const cleaned = editDraft.trim();
    if (!cleaned) {
      setEditError("Write a short message before saving.");
      return;
    }
    const firstUserIndex = project.messages.findIndex((item) => item.role === "user");
    const messageIndex = project.messages.findIndex((item) => item.id === message.id);
    const isFirstUserMessage = messageIndex >= 0 && messageIndex === firstUserIndex;

    if (isFirstUserMessage) {
      const idea = cleaned.replace(/\s+/g, " ");
      if (idea.length < 8) {
        setEditError("Give me a little more to work with - a full sentence is plenty.");
        return;
      }
      if (idea === project.idea) {
        cancelEdit();
        return;
      }
      const hasProgress =
        handledCount > 0 ||
        Boolean(project.brief) ||
        project.step === "requirements" ||
        project.step === "brief";
      if (hasProgress) {
        setPendingIdeaReset({ messageId: message.id, idea });
        return;
      }
      updateProjectDetails(project.id, { title: project.title, idea });
      cancelEdit();
      return;
    }

    if (cleaned === message.content) {
      cancelEdit();
      return;
    }
    const updated = editUserMessage(project.id, message.id, cleaned);
    cancelEdit();
    if (updated) {
      pushToast(project.agentWorkflow ? "Message updated. Refreshing the analysis." : "Message updated. Reply refreshed.");
      if (project.agentWorkflow) {
        typingTokenRef.current += 1;
        const token = typingTokenRef.current;
        setThinkingMode("followup");
        setThinking(true);
        void requestDjango(project, cleaned, token);
      }
    }
  };

  const confirmIdeaReset = () => {
    if (!project || !pendingIdeaReset) return;
    updateProjectDetails(project.id, { title: project.title, idea: pendingIdeaReset.idea });
    setPendingIdeaReset(null);
    setEditingAnswerId(null);
    cancelEdit();
  };

  const startEditAnswer = (message: AnalystMessage) => {
    if (busy || !message.questionId) return;
    cancelEdit();
    setEditingAnswerId(message.id);
  };

  if (projectId && !project) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={AlertCircle}
          title="That project isn't here anymore"
          description="It may have been deleted from this browser, or the link belongs to a different workspace. Start a fresh idea and the analyst will pick up right where you are."
          action={
            <Link to="/analyst" className={buttonStyles("brand", "md")}>
              <Sparkles className="h-4 w-4" />
              Start a new idea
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

  if (!project) {
    return (
      <div className="mx-auto max-w-5xl">
        {resumable ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center"
          >
            <Link
              to={projectRoute(resumable)}
              className="group inline-flex max-w-full items-center gap-2.5 rounded-full border border-ink-200/80 bg-white/80 py-2 pl-2.5 pr-4 text-xs font-medium text-ink-600 shadow-sm backdrop-blur transition hover:border-brand-300 hover:text-ink-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-brand-400/40 dark:hover:text-white"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/20 dark:text-brand-200">
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">
                Continue <span className="font-bold">{resumable.title}</span>
                <span className="text-ink-400 dark:text-slate-500"> · {stepLabel(resumable.step)}</span>
              </span>
            </Link>
          </motion.div>
        ) : null}

        <div className="flex min-h-[calc(100vh-19rem)] flex-col items-center justify-center py-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 rounded-full border border-ink-200/70 bg-white/80 py-1.5 pl-2 pr-3.5 text-xs font-semibold text-ink-600 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            Brief Analyst
            <span className="ml-1 flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              Online
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 }}
            className="mt-6 max-w-3xl text-balance text-4xl font-extrabold leading-[1.06] tracking-[-0.04em] text-ink-950 dark:text-white sm:text-5xl lg:text-[3.6rem]"
          >
            What are we{" "}
            <span className="font-serif text-[1.1em] font-normal italic tracking-[-0.015em] text-brand-600 dark:text-lime">
              building?
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="mt-4 max-w-xl text-pretty text-[15px] leading-relaxed text-ink-500 dark:text-slate-400 sm:text-base"
          >
            Drop the messy, half-formed version of your hackathon idea. I&apos;ll pressure-test it,
            ask the right questions in this chat, and shape it into a brief worth building.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.15 }}
            className="mt-8 w-full max-w-3xl"
          >
            <form onSubmit={handleHeroSubmit}>
              <div
                className={
                  heroError
                    ? "rounded-[28px] border border-rose-300 bg-white p-2.5 text-left shadow-card dark:border-rose-500/40 dark:bg-[#11111E]"
                    : "rounded-[28px] border border-ink-200/80 bg-white p-2.5 text-left shadow-card transition-all duration-300 focus-within:border-brand-300 focus-within:shadow-[0_28px_70px_-30px_rgba(85,66,228,0.45)] dark:border-white/10 dark:bg-[#11111E] dark:focus-within:border-brand-400/60"
                }
              >
                <AutoTextarea
                  ref={heroInputRef}
                  value={input}
                  onChange={(event) => {
                    setInput(event.target.value);
                    if (heroError) setHeroError("");
                  }}
                  onKeyDown={handleHeroKeyDown}
                  minHeight={92}
                  maxLength={600}
                  autoFocus
                  placeholder="e.g., An app that helps students turn messy lecture notes into adaptive quizzes..."
                  aria-label="Describe your hackathon project idea"
                  className="w-full bg-transparent px-4 pt-3.5 text-[15.5px] leading-relaxed text-ink-950 placeholder:text-ink-400 dark:text-white dark:placeholder:text-slate-500 sm:text-base"
                />
                <div className="mt-1 flex flex-col gap-3 px-2 pb-1 pt-2 sm:flex-row sm:items-center sm:justify-between sm:px-3">
                  <p className="flex items-center gap-2 text-[11.5px] text-ink-400 dark:text-slate-500">
                    <Sparkles className="h-3.5 w-3.5 text-brand-500" />
                    Vague is welcome. Specific is even better.
                  </p>
                  <Button
                    type="submit"
                    variant="brand"
                    size="lg"
                    loading={starting}
                    className="w-full sm:w-auto"
                  >
                    {starting ? "Opening session..." : "Submit"}
                    {!starting ? <ArrowRight className="h-4 w-4" /> : null}
                  </Button>
                </div>
              </div>
              <div className="min-h-[24px] pt-2">
                <AnimatePresence>
                  {heroError ? (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center justify-center gap-1.5 text-[13px] font-medium text-rose-600 dark:text-rose-300"
                      role="alert"
                    >
                      <AlertCircle className="h-3.5 w-3.5" />
                      {heroError}
                    </motion.p>
                  ) : null}
                </AnimatePresence>
              </div>
            </form>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="mr-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-400 dark:text-slate-500">
                Try an idea
              </span>
              {HERO_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setInput(suggestion);
                    setHeroError("");
                    window.requestAnimationFrame(() => {
                      heroInputRef.current?.focus();
                      heroInputRef.current?.setSelectionRange(suggestion.length, suggestion.length);
                    });
                  }}
                  className="rounded-full border border-ink-200/80 bg-white/70 px-3.5 py-1.5 text-xs font-medium text-ink-600 transition hover:-translate-y-0.5 hover:border-brand-300 hover:bg-white hover:text-ink-950 hover:shadow-sm dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-brand-400/40 dark:hover:bg-white/[0.06] dark:hover:text-white"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <p className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11.5px] text-ink-400 dark:text-slate-500">
              <span>No account needed</span>
              <span aria-hidden="true">·</span>
              <span>Saves to this browser</span>
              <span aria-hidden="true">·</span>
              <span>Takes about 10 minutes</span>
            </p>
          </motion.div>
        </div>
      </div>
    );
  }

  const domain = DOMAINS[project.domain];
  const showComposer = project.step !== "idea";
  const flatById = new Map(flatQuestions.map((item) => [item.question.id, item]));
  const firstUserIndex = project.messages.findIndex((message) => message.role === "user");
  const hasProgress =
    handledCount > 0 ||
    project.step === "requirements" ||
    project.step === "brief" ||
    Boolean(project.brief);
  const hideActiveQuestion = thinking && (thinkingMode === "question" || thinkingMode === "confirmation");
  const hideConfirmation = thinking && thinkingMode === "confirmation";
  const progressLabel =
    project.step === "idea"
      ? null
      : activeQuestion
        ? `Question ${activeQuestion.questionIndex + 1} of ${totalQuestions}`
        : allComplete
          ? "Clarification complete"
          : null;

  const editState: MessageEditState = {
    editingMessageId,
    draft: editDraft,
    error: editError,
    onDraftChange: (value) => {
      setEditDraft(value);
      if (editError) setEditError("");
    },
    onStartEdit: startEdit,
    onCancelEdit: cancelEdit,
    onSaveEdit: saveEdit,
  };

  return (
    <div className="mx-auto max-w-5xl">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-base font-extrabold text-ink-950 shadow-sm"
            style={{ backgroundColor: domain.soft }}
          >
            {project.title.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-500 dark:text-slate-400">
              <span>{domain.label}</span>
              <span className="text-ink-300 dark:text-slate-600">/</span>
              <span>AI Analyst session</span>
              {progressLabel ? (
                <>
                  <span className="text-ink-300 dark:text-slate-600">/</span>
                  <span
                    className={
                      activeQuestion
                        ? "text-brand-600 dark:text-brand-300"
                        : "text-emerald-600 dark:text-emerald-300"
                    }
                  >
                    {progressLabel}
                  </span>
                </>
              ) : null}
            </div>
            <h1 className="mt-0.5 truncate text-2xl font-extrabold tracking-[-0.03em] text-ink-950 dark:text-white sm:text-[28px]">
              {project.title}
            </h1>
            <p className="mt-1 line-clamp-1 max-w-2xl text-xs text-ink-500 dark:text-slate-400">
              &ldquo;{truncate(project.idea, 150)}&rdquo;
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {project.step === "requirements" ? (
            <Link to={`/projects/${project.id}/requirements`} className={buttonStyles("brand", "sm")}>
              <ClipboardCheck className="h-4 w-4" />
              Open requirements
            </Link>
          ) : null}
          {project.step === "brief" ? (
            <>
              <Link to={`/projects/${project.id}/brief`} className={buttonStyles("primary", "sm")}>
                <FileText className="h-4 w-4" />
                Open brief
              </Link>
              <Link
                to={`/projects/${project.id}/requirements`}
                className={buttonStyles("secondary", "sm")}
              >
                Requirements
              </Link>
            </>
          ) : null}
          <Link to="/analyst" className={buttonStyles("secondary", "sm")}>
            <Plus className="h-4 w-4" />
            New idea
          </Link>
        </div>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="surface overflow-hidden"
      >
        <div className="flex items-center gap-3 border-b border-ink-200/60 px-4 py-3.5 dark:border-white/[0.07] sm:px-6">
          <AssistantAvatar />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink-950 dark:text-white">Brief Analyst</p>
            <p className="text-[11px] text-ink-500 dark:text-slate-400">
              AI thinking partner for hackathon teams
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-ink-200/70 bg-white px-2.5 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {project.agentWorkflow ? "Django Agent" : "Mock AI · Local"}
            </span>
            <span className="rounded-full bg-brand-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
              {project.progress}% ready
            </span>
          </div>
        </div>

        <div ref={scrollRef} className="chat-scroll px-4 py-6 sm:px-7">
          <div className="space-y-6">
            {project.messages.map((message, index) => {
              if (message.kind === "confirmation" && hideConfirmation) return null;
              const meta = message.questionId ? flatById.get(message.questionId) : undefined;
              return (
                <ChatMessageRow
                  key={message.id}
                  message={message}
                  project={project}
                  question={meta}
                  totalQuestions={totalQuestions}
                  isFirstUserMessage={
                    index === firstUserIndex && message.role === "user" && message.kind !== "answer"
                  }
                  hasProgress={hasProgress}
                  busy={busy}
                  copied={copiedId === message.id}
                  regenerating={regeneratingId === message.id}
                  onCopy={handleCopy}
                  onRegenerate={(target) => void handleRegenerate(target)}
                  edit={editState}
                  editingAnswer={editingAnswerId === message.id}
                  onStartEditAnswer={startEditAnswer}
                  onCancelEditAnswer={() => setEditingAnswerId(null)}
                  onSaveAnswer={handleSaveAnswerEdit}
                />
              );
            })}

            {agentError ? (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-800 dark:border-rose-400/20 dark:bg-rose-500/[0.07] dark:text-rose-200 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{agentError}</span>
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={retryAgentRequest}
                >
                  Retry request
                </Button>
              </div>
            ) : null}

            {activeQuestion && !hideActiveQuestion ? (
              <ChatQuestionCard
                key={activeQuestion.question.id}
                flat={activeQuestion}
                total={totalQuestions}
                handledCount={handledCount}
                disabled={busy}
                onSubmit={handleSubmitAnswer}
              />
            ) : null}

            {thinking ? <TypingBubble mode={thinkingMode} /> : null}
          </div>
        </div>

        {showComposer ? (
          <div className="border-t border-ink-200/60 bg-white/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.02] sm:px-6">
            <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="hidden shrink-0 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-400 dark:text-slate-500 sm:inline">
                Quick asks
              </span>
              {FOLLOW_UP_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    void handleFollowUp(suggestion);
                    composerRef.current?.focus();
                  }}
                  className="shrink-0 rounded-full border border-ink-200/80 bg-white px-3.5 py-1.5 text-xs font-medium text-ink-600 transition hover:border-brand-300 hover:text-ink-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-brand-400/40 dark:hover:text-white"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form onSubmit={handleFollowUpSubmit}>
              <div className="flex items-end gap-2 rounded-[24px] border border-ink-200/80 bg-white p-2 shadow-sm transition-all focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-500/10 dark:border-white/10 dark:bg-[#11111E] dark:focus-within:border-brand-400/60">
                <AutoTextarea
                  ref={composerRef}
                  value={followUp}
                  onChange={(event) => setFollowUp(event.target.value)}
                  onKeyDown={handleFollowUpKeyDown}
                  minHeight={24}
                  maxHeight={168}
                  maxLength={500}
                  placeholder="Ask a follow-up, add context, or challenge the scope..."
                  aria-label="Message Brief Analyst"
                  className="flex-1 bg-transparent px-3 py-2.5 text-sm leading-relaxed text-ink-950 placeholder:text-ink-400 dark:text-white dark:placeholder:text-slate-500"
                />
                <Button
                  type="submit"
                  variant="brand"
                  size="icon"
                  disabled={busy || !followUp.trim()}
                  aria-label="Send message"
                  className="h-10 w-10 shrink-0"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
                  )}
                </Button>
              </div>
            </form>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-[11px] text-ink-400 dark:text-slate-500">
              <p>
                {project.agentWorkflow
                  ? "Analysis and follow-up questions run on the Django backend. Press Enter to send, Shift + Enter for a new line."
                  : "Mock analyst · replies are generated in your browser. Press Enter to send, Shift + Enter for a new line."}
              </p>
              {followUp.length > 0 ? (
                <span className="font-mono text-[10px]">{followUp.length}/500</span>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 border-t border-ink-200/60 px-5 py-4 text-xs text-ink-500 dark:border-white/[0.07] dark:text-slate-400 sm:px-6">
            <Sparkles className="h-3.5 w-3.5 animate-pulse text-brand-500" />
            {thinking
              ? "Mapping the problem, user, and wedge..."
              : "Preparing the analysis and your first question..."}
          </div>
        )}
      </motion.section>

      {!thinking && (project.step === "requirements" || project.step === "brief") ? (
        <NextStepCard project={project} />
      ) : null}

      <Modal
        open={Boolean(pendingIdeaReset)}
        onClose={() => setPendingIdeaReset(null)}
        title="Restart clarification with this idea?"
        description="Editing your project idea rewrites the analyst's read and resets everything built on the previous idea."
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="md" onClick={() => setPendingIdeaReset(null)}>
              Keep current idea
            </Button>
            <Button variant="brand" size="md" onClick={confirmIdeaReset}>
              Save & restart
            </Button>
          </>
        }
      >
        <div className="rounded-2xl border border-amber-300/70 bg-amber-50/80 p-4 text-[13px] leading-relaxed text-amber-900 dark:border-amber-400/25 dark:bg-amber-500/[0.08] dark:text-amber-100">
          <p className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              This clears{" "}
              <strong className="font-bold">
                {handledCount} recorded {handledCount === 1 ? "answer" : "answers"}
              </strong>
              , your requirements, and any generated brief, then starts the conversation again from
              the first question. Your follow-up notes in this chat will be removed too.
            </span>
          </p>
          {pendingIdeaReset ? (
            <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-[12.5px] italic text-amber-900/90 dark:bg-black/20 dark:text-amber-50/90">
              &ldquo;{truncate(pendingIdeaReset.idea, 180)}&rdquo;
            </p>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
