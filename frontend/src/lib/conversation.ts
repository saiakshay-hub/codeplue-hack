import type {
  AnalystMessage,
  AnswerValue,
  Project,
  Question,
  QuestionSet,
} from "../types";
import { generateAnalystReply, getQuestionSets } from "./mockAI";
import {
  allQuestionSetsComplete,
  formatAnswer,
  isAnswered,
  isQuestionSetComplete,
  rebuildRequirements,
} from "./requirements";
import { uid } from "./utils";

export const SKIPPED_ANSWER_LABEL = "Skipped (optional)";

export interface FlatQuestion {
  question: Question;
  set: QuestionSet;
  setIndex: number;
  setQuestionIndex: number;
  /** Zero-based position across all question sets. */
  questionIndex: number;
}

export function flattenQuestions(sets: QuestionSet[]): FlatQuestion[] {
  const flat: FlatQuestion[] = [];
  sets.forEach((set, setIndex) => {
    set.questions.forEach((question, setQuestionIndex) => {
      flat.push({ question, set, setIndex, setQuestionIndex, questionIndex: flat.length });
    });
  });
  return flat;
}

export function hasOwnAnswer(
  answers: Record<string, AnswerValue>,
  questionId: string,
): boolean {
  return Object.prototype.hasOwnProperty.call(answers, questionId);
}

/**
 * The next question to ask in the chat is the first one that has neither been
 * answered nor explicitly skipped (skipped optional answers are stored as "").
 */
export function getActiveQuestion(
  sets: QuestionSet[],
  answers: Record<string, AnswerValue>,
): FlatQuestion | undefined {
  return flattenQuestions(sets).find((item) => !hasOwnAnswer(answers, item.question.id));
}

export function countHandledQuestions(
  sets: QuestionSet[],
  answers: Record<string, AnswerValue>,
): number {
  return flattenQuestions(sets).filter((item) => hasOwnAnswer(answers, item.question.id)).length;
}

export function isTranscriptComplete(
  sets: QuestionSet[],
  answers: Record<string, AnswerValue>,
): boolean {
  return allQuestionSetsComplete(sets, answers) && !getActiveQuestion(sets, answers);
}

export function formatAnswerForChat(
  question: Question,
  value: AnswerValue | undefined,
): string {
  if (value === undefined || !isAnswered(value)) return SKIPPED_ANSWER_LABEL;
  return formatAnswer(question, value);
}

const CONFIRMATION_PRIORITY = [
  "primary_user",
  "core_pain",
  "platform",
  "must_haves",
  "ai_role",
  "demo_moment",
  "success_metric",
  "time_budget",
  "biggest_risk",
  "data_privacy",
  "team_skills",
  "tech_preferences",
];

export function generateConfirmationReply(
  project: Pick<Project, "title" | "idea" | "domain">,
  sets: QuestionSet[],
  answers: Record<string, AnswerValue>,
  variant = 0,
): string {
  const pass = ((variant % 3) + 3) % 3;
  const flat = flattenQuestions(sets);
  const lockedCount = flat.filter((item) => isAnswered(answers[item.question.id])).length;

  const openings = [
    `That's all ${flat.length} questions - nice work. Here's the confirmed picture for **${project.title}**:`,
    `Perfect, we've covered everything. Here's a second read of what **${project.title}** now commits to:`,
    `All done on the questions. Let me play that back for **${project.title}** in one place:`,
  ];

  const closings = [
    `Your ${lockedCount} answers are now a living requirements doc. Review it, resolve any open decisions, then generate and export your submission-ready brief.`,
    `Everything above is captured in your requirements. Edit any answer right here in the chat and I'll refresh the requirements and this summary. When you're ready, open Requirements and generate the brief.`,
    `That's your build contract in one thread. If something changes, edit the matching answer in the chat - then turn the requirements into your final brief.`,
  ];

  // Play back every recorded answer so edits (new values or newly-skipped
  // optional questions) are always reflected in the final confirmation.
  const priorityOrder = new Map(CONFIRMATION_PRIORITY.map((id, index) => [id, index]));
  const highlights = flat
    .filter((item) => isAnswered(answers[item.question.id]))
    .sort((a, b) => {
      const aRank = priorityOrder.get(a.question.id) ?? CONFIRMATION_PRIORITY.length + a.questionIndex;
      const bRank = priorityOrder.get(b.question.id) ?? CONFIRMATION_PRIORITY.length + b.questionIndex;
      return aRank - bRank;
    });

  const lines: string[] = [openings[pass], ""];
  for (const item of highlights) {
    lines.push(
      `• **${item.question.requirementLabel}:** ${formatAnswer(item.question, answers[item.question.id])}`,
    );
  }
  const skipped = flat.filter(
    (item) => hasOwnAnswer(answers, item.question.id) && !isAnswered(answers[item.question.id]),
  );
  if (skipped.length > 0) {
    lines.push(
      `• **Left open on purpose:** ${skipped.map((item) => item.question.requirementLabel).join(", ")}`,
    );
  }
  lines.push("", closings[pass]);
  return lines.join("\n");
}

function isStructuredMessage(message: AnalystMessage): boolean {
  return (
    message.kind === "question" ||
    message.kind === "answer" ||
    message.kind === "confirmation"
  );
}

function makeQuestionMessage(flat: FlatQuestion, createdAt: string): AnalystMessage {
  return {
    id: uid("msg"),
    role: "assistant",
    kind: "question",
    questionId: flat.question.id,
    content: flat.question.prompt,
    createdAt,
  };
}

function makeAnswerMessage(
  flat: FlatQuestion,
  answers: Record<string, AnswerValue>,
  createdAt: string,
): AnalystMessage {
  return {
    id: uid("msg"),
    role: "user",
    kind: "answer",
    questionId: flat.question.id,
    content: formatAnswerForChat(flat.question, answers[flat.question.id]),
    createdAt,
  };
}

/**
 * Makes sure a project's `messages` array holds the complete conversation:
 * idea → analysis → question/answer pairs → follow-ups → confirmation.
 * Older saved workspaces only stored the analysis and follow-up messages, so
 * their Q&A transcript is synthesized from `project.answers` here.
 * The function is idempotent and returns the same project object when nothing
 * needs to change.
 */
export function ensureTranscript(project: Project, nowIso = new Date().toISOString()): Project {
  if (project.agentWorkflow) return project;
  const sets = getQuestionSets(project);
  const flat = flattenQuestions(sets);
  const answers: Record<string, AnswerValue> = { ...project.answers };

  const allCompleteBeforeFill = allQuestionSetsComplete(sets, answers);
  const clearedClarification = project.step === "requirements" || project.step === "brief";
  if (allCompleteBeforeFill && clearedClarification) {
    // Legacy projects that cleared clarification never stored a skipped optional answer.
    for (const item of flat) {
      if (!hasOwnAnswer(answers, item.question.id)) answers[item.question.id] = "";
    }
  }

  const original = project.messages;

  // Fresh draft: nothing to add until the analyst has produced its first read.
  if (project.step === "idea" && !original.some((message) => message.role === "assistant")) {
    return project;
  }

  const hasRichMessages = original.some(isStructuredMessage);
  const questionById = new Map(flat.map((item) => [item.question.id, item.question]));
  const existingConfirmation = original.find((message) => message.kind === "confirmation");
  let nextMessages: AnalystMessage[];

  if (!hasRichMessages) {
    const ideaIndex = original.findIndex((message) => message.role === "user");
    const ideaMessage: AnalystMessage =
      ideaIndex >= 0
        ? original[ideaIndex]
        : {
            id: uid("msg"),
            role: "user",
            kind: "user",
            content: project.idea,
            createdAt: project.createdAt,
          };
    const existingAnalysis = original.find((message) => message.kind === "analysis");
    const analysisMessage: AnalystMessage = existingAnalysis ?? {
      id: uid("msg"),
      role: "assistant",
      kind: "analysis",
      content: generateAnalystReply(project.idea, project.domain, project.title),
      createdAt: project.createdAt,
    };
    const extras = original.filter(
      (message, index) => index !== ideaIndex && message.id !== existingAnalysis?.id,
    );
    const pairs: AnalystMessage[] = [];
    for (const item of flat) {
      if (!hasOwnAnswer(answers, item.question.id)) continue;
      pairs.push(makeQuestionMessage(item, nowIso), makeAnswerMessage(item, answers, nowIso));
    }
    nextMessages = [ideaMessage, analysisMessage, ...pairs, ...extras];
  } else {
    nextMessages = [...original];

    // Repair any question/answer pair that is missing from the transcript.
    const missing: AnalystMessage[] = [];
    for (const item of flat) {
      const id = item.question.id;
      if (!hasOwnAnswer(answers, id)) continue;
      if (!nextMessages.some((message) => message.kind === "question" && message.questionId === id)) {
        missing.push(makeQuestionMessage(item, nowIso));
      }
      if (!nextMessages.some((message) => message.kind === "answer" && message.questionId === id)) {
        missing.push(makeAnswerMessage(item, answers, nowIso));
      }
    }
    if (missing.length > 0) {
      const confirmationIndex = nextMessages.findIndex((message) => message.kind === "confirmation");
      if (confirmationIndex >= 0) nextMessages.splice(confirmationIndex, 0, ...missing);
      else nextMessages.push(...missing);
    }

    if (!nextMessages.some((message) => message.kind === "analysis") && project.step !== "idea") {
      const ideaIndex = nextMessages.findIndex((message) => message.role === "user");
      nextMessages.splice(ideaIndex + 1, 0, {
        id: uid("msg"),
        role: "assistant",
        kind: "analysis",
        content: generateAnalystReply(project.idea, project.domain, project.title),
        createdAt: nowIso,
      });
    }

    // Keep the answer bubbles in sync with the structured answers.
    nextMessages = nextMessages.map((message) => {
      if (message.kind !== "answer" || !message.questionId) return message;
      const question = questionById.get(message.questionId);
      if (!question) return message;
      const content = formatAnswerForChat(question, answers[message.questionId]);
      return message.content === content ? message : { ...message, content };
    });
  }

  const transcriptComplete = isTranscriptComplete(sets, answers);
  const confirmationIndex = nextMessages.findIndex((message) => message.kind === "confirmation");
  if (transcriptComplete && !project.agentWorkflow) {
    const content = generateConfirmationReply(
      project,
      sets,
      answers,
      existingConfirmation?.variant ?? 0,
    );
    if (confirmationIndex >= 0) {
      nextMessages = nextMessages.map((message) =>
        message.kind === "confirmation" && message.content !== content
          ? { ...message, content }
          : message,
      );
    } else {
      nextMessages.push({
        id: uid("msg"),
        role: "assistant",
        kind: "confirmation",
        content,
        createdAt: nowIso,
        variant: 0,
      });
    }
  } else if (confirmationIndex >= 0) {
    nextMessages = nextMessages.filter((message) => message.kind !== "confirmation");
  }

  const answersChanged =
    Object.keys(answers).length !== Object.keys(project.answers).length ||
    flat.some(
      (item) =>
        hasOwnAnswer(answers, item.question.id) && !hasOwnAnswer(project.answers, item.question.id),
    );
  const messagesChanged =
    nextMessages.length !== original.length ||
    nextMessages.some((message, index) => message !== original[index]);

  if (!answersChanged && !messagesChanged) return project;

  return {
    ...project,
    answers: answersChanged ? answers : project.answers,
    messages: messagesChanged ? nextMessages : project.messages,
  };
}

export interface ApplyAnswerResult {
  project: Project;
  activityMessage: string | null;
  wasEdit: boolean;
  changed: boolean;
  allComplete: boolean;
}

/**
 * Applies a new or edited answer to a project. Keeps `answers`, the chat
 * transcript, requirements, step, and progress in lockstep.
 */
export function applyAnswer(
  project: Project,
  questionId: string,
  rawValue: AnswerValue,
  nowIso: string,
): ApplyAnswerResult | null {
  const sets = getQuestionSets(project);
  const flat = flattenQuestions(sets);
  const target = flat.find((item) => item.question.id === questionId);
  if (!target) return null;

  const cleaned: AnswerValue = Array.isArray(rawValue)
    ? rawValue.map((item) => item.trim()).filter(Boolean)
    : rawValue.trim();

  const wasEdit = hasOwnAnswer(project.answers, questionId);
  if (target.question.required && !isAnswered(cleaned)) return null;

  const wasComplete = isTranscriptComplete(sets, project.answers);
  const previousValue = project.answers[questionId];
  if (wasEdit && JSON.stringify(previousValue) === JSON.stringify(cleaned)) {
    return {
      project,
      activityMessage: null,
      wasEdit: true,
      changed: false,
      allComplete: allQuestionSetsComplete(sets, project.answers),
    };
  }

  const setWasComplete = isQuestionSetComplete(target.set, project.answers);
  const answers: Record<string, AnswerValue> = { ...project.answers, [questionId]: cleaned };
  const allComplete = allQuestionSetsComplete(sets, answers);
  const active = getActiveQuestion(sets, answers);
  const nextIndex = active ? active.setIndex : sets.length;
  const completedSetCount = sets.filter((set) => isQuestionSetComplete(set, answers)).length;
  const requirements = rebuildRequirements({ ...project, answers }, sets, answers);

  const laterStage = project.step === "requirements" || project.step === "brief";
  let step = project.step;
  let status = project.status;
  let progress = project.progress;

  if (allComplete) {
    progress = project.brief ? 100 : Math.max(progress, 70);
    if (!laterStage) {
      step = "requirements";
      status = "in_progress";
    }
  } else if (!laterStage) {
    step = "questions";
    if (status === "draft") status = "in_progress";
    progress = Math.max(progress, Math.min(65, 20 + completedSetCount * 15));
  }

  const answerContent = formatAnswerForChat(target.question, cleaned);
  let messages = [...project.messages];

  if (wasEdit) {
    const answerIndex = messages.findIndex(
      (message) => message.kind === "answer" && message.questionId === questionId,
    );
    if (answerIndex >= 0) {
      messages[answerIndex] = { ...messages[answerIndex], content: answerContent, editedAt: nowIso };
    } else {
      messages.push(
        makeQuestionMessage(target, nowIso),
        { ...makeAnswerMessage(target, answers, nowIso), editedAt: nowIso },
      );
    }
  } else {
    if (!messages.some((message) => message.kind === "question" && message.questionId === questionId)) {
      messages.push(makeQuestionMessage(target, nowIso));
    }
    messages.push(makeAnswerMessage(target, answers, nowIso));
  }

  const transcriptComplete = allComplete && !active;
  const confirmationIndex = messages.findIndex((message) => message.kind === "confirmation");
  const baseProject: Project = {
    ...project,
    answers,
    requirements,
    questionSetIndex: nextIndex,
    step,
    status,
    progress,
    messages,
    updatedAt: nowIso,
  };

  if (transcriptComplete && !project.agentWorkflow) {
    const variant = confirmationIndex >= 0 ? messages[confirmationIndex].variant ?? 0 : 0;
    const confirmationContent = generateConfirmationReply(baseProject, sets, answers, variant);
    if (confirmationIndex >= 0) {
      messages[confirmationIndex] = {
        ...messages[confirmationIndex],
        content: confirmationContent,
      };
    } else {
      messages.push({
        id: uid("msg"),
        role: "assistant",
        kind: "confirmation",
        content: confirmationContent,
        createdAt: nowIso,
        variant: 0,
      });
    }
  } else if (confirmationIndex >= 0) {
    messages = messages.filter((message) => message.kind !== "confirmation");
  }

  const updated: Project = { ...baseProject, messages };

  const setJustCompleted = !setWasComplete && isQuestionSetComplete(target.set, answers);
  let activityMessage: string | null = null;
  if (transcriptComplete && !wasComplete) {
    activityMessage = `Completed all clarification questions for ${updated.title}`;
  } else if (laterStage || wasComplete) {
    activityMessage = `Revised "${target.set.title}" answers for ${updated.title}`;
  } else if (setJustCompleted) {
    activityMessage = `Completed "${target.set.title}" for ${updated.title}`;
  }

  return { project: updated, activityMessage, wasEdit, changed: true, allComplete };
}
