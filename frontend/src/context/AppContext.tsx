import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  Activity,
  ActivityType,
  AnalystMessage,
  AnswerValue,
  Brief,
  Project,
  QuestionSet,
  RequirementCategory,
  Scope,
  Theme,
  Toast,
  ToastKind,
  Workspace,
} from "../types";
import { createSeedWorkspace } from "../data/seed";
import { generateBrief } from "../lib/brief";
import {
  applyAnswer,
  ensureTranscript,
  generateConfirmationReply,
} from "../lib/conversation";
import {
  detectDomain,
  generateAnalystReply,
  generateFollowUpReply,
  generateQuestionSets,
  generateWorkingTitle,
  getQuestionSets,
} from "../lib/mockAI";
import {
  allQuestionSetsComplete,
  countAnsweredQuestions,
  emptyRequirements,
  resolveUnresolvedItem,
} from "../lib/requirements";
import { uid } from "../lib/utils";
import type { AgentResponse } from "../lib/agentApi";

const WORKSPACE_KEY = "hackbrief.workspace.v1";
const THEME_KEY = "hackbrief.theme.v1";

interface ProjectDetailsInput {
  title: string;
  idea: string;
}

interface AppContextValue {
  projects: Project[];
  activities: Activity[];
  theme: Theme;
  toasts: Toast[];
  getProject: (id: string | undefined) => Project | undefined;
  createProject: (idea: string) => { project: Project; reply: string };
  applyAgentResponse: (projectId: string, response: AgentResponse) => void;
  recordIdeaAnalysis: (projectId: string, reply: string) => void;
  addUserMessage: (projectId: string, content: string) => void;
  addFollowUpReply: (projectId: string, content: string) => void;
  answerQuestion: (
    projectId: string,
    questionId: string,
    value: AnswerValue,
  ) => { nextIndex: number; allComplete: boolean; changed: boolean; wasEdit: boolean };
  editUserMessage: (projectId: string, messageId: string, content: string) => boolean;
  regenerateReply: (projectId: string, messageId: string) => boolean;
  submitAnswerSet: (
    projectId: string,
    setIndex: number,
    answersForSet: Record<string, AnswerValue>,
  ) => { nextIndex: number; allComplete: boolean };
  resetQuestionProgress: (projectId: string) => void;
  updateRequirement: (projectId: string, requirementId: string, value: string) => void;
  addRequirement: (
    projectId: string,
    input: { label: string; value: string; category: RequirementCategory },
  ) => void;
  removeRequirement: (projectId: string, requirementId: string) => void;
  resolveUnresolved: (projectId: string, unresolvedId: string, value: string) => void;
  updateScope: (projectId: string, scope: Scope) => void;
  generateBriefFor: (projectId: string) => Brief | undefined;
  updateBrief: (projectId: string, brief: Brief) => void;
  updateProjectDetails: (projectId: string, input: ProjectDetailsInput) => void;
  deleteProject: (projectId: string) => void;
  restoreSampleProjects: () => void;
  markExported: (projectId: string) => void;
  toggleTheme: () => void;
  pushToast: (message: string, kind?: ToastKind) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadWorkspace(): Workspace {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Workspace;
      if (parsed && Array.isArray(parsed.projects) && Array.isArray(parsed.activities)) {
        return {
          version: parsed.version ?? 1,
          // Older saves stored only analysis + follow-up messages, so their
          // in-chat Q&A transcript is rebuilt from the recorded answers.
          projects: parsed.projects.map((project) => ensureTranscript(project)),
          activities: parsed.activities,
        };
      }
    }
  } catch {
    // Storage can be unavailable in private mode; fall back to seed data.
  }
  return createSeedWorkspace();
}

function loadTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // ignore
  }
  if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

function makeActivity(
  type: ActivityType,
  message: string,
  project: Pick<Project, "id" | "title">,
  timestamp: string,
): Activity {
  return {
    id: uid("act"),
    type,
    message,
    projectId: project.id,
    projectTitle: project.title,
    timestamp,
  };
}

function prependActivity(activities: Activity[], activity: Activity): Activity[] {
  return [activity, ...activities].slice(0, 140);
}

function syncActivityTitle(activities: Activity[], projectId: string, title: string): Activity[] {
  return activities.map((activity) =>
    activity.projectId === projectId ? { ...activity, projectTitle: title } : activity,
  );
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState<Workspace>(loadWorkspace);
  const [theme, setTheme] = useState<Theme>(loadTheme);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore quota / privacy-mode errors; the in-memory session still works.
    }
  }, [workspace]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#080812" : "#F6F5FB");
  }, [theme]);

  const dismissToast = (id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  function pushToast(message: string, kind: ToastKind = "success") {
    const id = uid("toast");
    setToasts((current) => [...current, { id, kind, message }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4200);
  }

  const getProject = (id: string | undefined) =>
    id ? workspace.projects.find((project) => project.id === id) : undefined;

  const createProject = (rawIdea: string) => {
    const idea = rawIdea.trim().replace(/\s+/g, " ");
    const domain = detectDomain(idea);
    const title = generateWorkingTitle(idea, domain);
    const now = new Date().toISOString();
    const project: Project = {
      id: uid("proj"),
      title,
      idea,
      domain,
      createdAt: now,
      updatedAt: now,
      status: "draft",
      step: "idea",
      progress: 12,
      messages: [
        {
          id: uid("msg"),
          role: "user",
          content: idea,
          createdAt: now,
          kind: "user",
        },
      ],
      questionSetIndex: 0,
      answers: {},
      requirements: emptyRequirements(),
      agentWorkflow: true,
      agentStatus: "pending",
    };
    const reply = "";
    setWorkspace((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
      activities: prependActivity(
        prev.activities,
        makeActivity("created", `Started a new brief: ${title}`, project, now),
      ),
    }));
    return { project, reply };
  };

  const applyAgentResponse = (projectId: string, response: AgentResponse) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project || !project.agentWorkflow) return prev;

      const nextQuestionSets = [...(project.agentQuestionSets ?? [])];
      if (response.status === "needs_information") {
        const batch = nextQuestionSets.length + 1;
        const firstIndex = nextQuestionSets.reduce(
          (total, set) => total + set.questions.length,
          0,
        );
        nextQuestionSets.push({
          id: `agent-followups-${batch}`,
          title: `Follow-up ${batch}`,
          description: "Answer these questions to complete your project analysis.",
          icon: "sparkles",
          questions: response.questions.map((prompt, index) => ({
            id: `agent_${batch}_${index + 1}`,
            prompt,
            type: "text",
            required: true,
            requirementLabel: `AI clarification ${firstIndex + index + 1}`,
            requirementCategory: "Decision",
          })),
        });
      }

      const analysis =
        response.status === "analysis_completed" ? response.analysis?.trim() ?? "" : undefined;
      const assistantMessage: AnalystMessage = {
        id: uid("msg"),
        role: "assistant",
        content: analysis || response.message,
        createdAt: now,
        kind: response.status === "analysis_completed" || project.agentStatus === "pending"
          ? "analysis"
          : "followup",
      };
      const updated: Project = {
        ...project,
        agentQuestionSets: nextQuestionSets,
        agentStatus: response.status,
        agentAnalysis: analysis ?? project.agentAnalysis,
        status: "in_progress",
        step: response.status === "needs_information" ? "questions" : "requirements",
        progress: Math.max(project.progress, response.status === "needs_information" ? 20 : 70),
        messages: [
          ...project.messages.filter(
            (message) =>
              !(response.status === "needs_information" && message.kind === "confirmation"),
          ),
          assistantMessage,
        ],
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: prependActivity(
          prev.activities,
          makeActivity(
            "analysis",
            response.status === "analysis_completed"
              ? `Completed AI analysis for ${updated.title}`
              : `Requested project clarification for ${updated.title}`,
            updated,
            now,
          ),
        ),
      };
    });
  };

  const recordIdeaAnalysis = (projectId: string, reply: string) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      if (project.step !== "idea") return prev;
      const now = new Date().toISOString();
      const analysisMessage: AnalystMessage = {
        id: uid("msg"),
        role: "assistant",
        content: reply,
        createdAt: now,
        kind: "analysis",
      };
      const updated: Project = {
        ...project,
        status: project.status === "draft" ? "in_progress" : project.status,
        step: "questions",
        progress: Math.max(project.progress, 20),
        messages: [...project.messages, analysisMessage],
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: prependActivity(
          prev.activities,
          makeActivity(
            "analysis",
            `Completed AI analysis for ${updated.title}`,
            updated,
            now,
          ),
        ),
      };
    });
  };

  const addUserMessage = (projectId: string, content: string) => {
    const cleaned = content.trim();
    if (!cleaned) return;
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      const now = new Date().toISOString();
      const message: AnalystMessage = {
        id: uid("msg"),
        role: "user",
        content: cleaned,
        createdAt: now,
        kind: "user",
      };
      const updated: Project = {
        ...project,
        messages: [...project.messages, message],
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: prependActivity(
          prev.activities,
          makeActivity(
            "updated",
            `Refined the concept in analyst chat for ${updated.title}`,
            updated,
            now,
          ),
        ),
      };
    });
  };

  const addFollowUpReply = (projectId: string, content: string) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      const now = new Date().toISOString();
      const message: AnalystMessage = {
        id: uid("msg"),
        role: "assistant",
        content,
        createdAt: now,
        kind: "followup",
      };
      const updated: Project = {
        ...project,
        messages: [...project.messages, message],
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
      };
    });
  };

  const answerQuestion = (
    projectId: string,
    questionId: string,
    value: AnswerValue,
  ) => {
    const project = workspace.projects.find((item) => item.id === projectId);
    if (!project) {
      return { nextIndex: 0, allComplete: false, changed: false, wasEdit: false };
    }
    const now = new Date().toISOString();
    const result = applyAnswer(project, questionId, value, now);
    if (!result) {
      return {
        nextIndex: project.questionSetIndex,
        allComplete: allQuestionSetsComplete(getQuestionSets(project), project.answers),
        changed: false,
        wasEdit: false,
      };
    }
    if (!result.changed) {
      return {
        nextIndex: result.project.questionSetIndex,
        allComplete: result.allComplete,
        changed: false,
        wasEdit: result.wasEdit,
      };
    }
    const updated = result.project;
    const activityMessage = result.activityMessage;
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
      activities: activityMessage
        ? prependActivity(
            prev.activities,
            makeActivity("answered", activityMessage, updated, now),
          )
        : prev.activities,
    }));
    return {
      nextIndex: updated.questionSetIndex,
      allComplete: result.allComplete,
      changed: true,
      wasEdit: result.wasEdit,
    };
  };

  const editUserMessage = (projectId: string, messageId: string, rawContent: string): boolean => {
    const project = workspace.projects.find((item) => item.id === projectId);
    if (!project) return false;
    const cleaned = rawContent.trim().replace(/[ \t]+\n/g, "\n");
    if (!cleaned) return false;
    const index = project.messages.findIndex((message) => message.id === messageId);
    if (index < 0) return false;
    const target = project.messages[index];
    if (target.role !== "user" || target.kind === "answer") return false;
    // The first user message is the project idea; editing it restarts clarification.
    const firstUserIndex = project.messages.findIndex((message) => message.role === "user");
    if (index === firstUserIndex) return false;
    if (target.content === cleaned) return false;

    const now = new Date().toISOString();
    const messages = project.messages.map((message, messageIndex) =>
      messageIndex === index ? { ...message, content: cleaned, editedAt: now } : message,
    );

    // Refresh the analyst reply that followed this note, if one exists.
    let replyIndex = -1;
    for (let cursor = index + 1; cursor < messages.length; cursor += 1) {
      const candidate = messages[cursor];
      if (candidate.role === "user") break;
      if (candidate.kind === "followup") {
        replyIndex = cursor;
        break;
      }
    }
    if (replyIndex >= 0 && project.agentWorkflow) {
      messages.splice(replyIndex, 1);
    } else if (replyIndex >= 0) {
      const reply = messages[replyIndex];
      const variant = (reply.variant ?? 0) + 1;
      messages[replyIndex] = {
        ...reply,
        content: generateFollowUpReply(
          project.idea,
          project.domain,
          cleaned,
          project.title,
          variant,
        ),
        variant,
        createdAt: now,
      };
    }

    const updated: Project = { ...project, messages, updatedAt: now };
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
    }));
    return true;
  };

  const regenerateReply = (projectId: string, messageId: string): boolean => {
    const project = workspace.projects.find((item) => item.id === projectId);
    if (!project) return false;
    const index = project.messages.findIndex((message) => message.id === messageId);
    if (index < 0) return false;
    const target = project.messages[index];
    const nextVariant = (target.variant ?? 0) + 1;
    const now = new Date().toISOString();
    let content: string | null = null;

    if (target.kind === "analysis") {
      content = generateAnalystReply(project.idea, project.domain, project.title, nextVariant);
    } else if (target.kind === "confirmation") {
      content = generateConfirmationReply(
        project,
        getQuestionSets(project),
        project.answers,
        nextVariant,
      );
    } else if (target.kind === "followup") {
      let userMessage: AnalystMessage | undefined;
      for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
        const candidate = project.messages[cursor];
        if (candidate.role === "user") {
          if (candidate.kind === "user") userMessage = candidate;
          break;
        }
      }
      if (userMessage) {
        content = generateFollowUpReply(
          project.idea,
          project.domain,
          userMessage.content,
          project.title,
          nextVariant,
        );
      }
    }

    if (!content) return false;
    const nextContent = content;
    const updated: Project = {
      ...project,
      messages: project.messages.map((message, messageIndex) =>
        messageIndex === index
          ? { ...message, content: nextContent, variant: nextVariant }
          : message,
      ),
      updatedAt: now,
    };
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
    }));
    return true;
  };

  const submitAnswerSet = (
    projectId: string,
    _setIndex: number,
    answersForSet: Record<string, AnswerValue>,
  ) => {
    const project = workspace.projects.find((item) => item.id === projectId);
    if (!project) return { nextIndex: 0, allComplete: false };
    const now = new Date().toISOString();
    let current = project;
    let activityMessage: string | null = null;
    for (const [questionId, value] of Object.entries(answersForSet)) {
      const result = applyAnswer(current, questionId, value, now);
      if (result?.changed) {
        current = result.project;
        if (result.activityMessage) activityMessage = result.activityMessage;
      }
    }
    if (current !== project) {
      const updated = current;
      const message = activityMessage;
      setWorkspace((prev) => ({
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: message
          ? prependActivity(
              prev.activities,
              makeActivity("answered", message, updated, now),
            )
          : prev.activities,
      }));
    }
    const sets = getQuestionSets(current);
    return {
      nextIndex: current.questionSetIndex,
      allComplete: allQuestionSetsComplete(sets, current.answers),
    };
  };

  const resetQuestionProgress = (projectId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((project) =>
        project.id === projectId ? { ...project, questionSetIndex: 0 } : project,
      ),
    }));
  };

  const updateRequirement = (projectId: string, requirementId: string, value: string) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      const target = project.requirements.confirmed.find((req) => req.id === requirementId);
      if (!target) return prev;
      const now = new Date().toISOString();
      const updated: Project = {
        ...project,
        requirements: {
          ...project.requirements,
          confirmed: project.requirements.confirmed.map((req) =>
            req.id === requirementId ? { ...req, value: value.trim(), edited: true } : req,
          ),
        },
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: prependActivity(
          prev.activities,
          makeActivity("updated", `Updated requirement: ${target.label}`, updated, now),
        ),
      };
    });
  };

  const addRequirement = (
    projectId: string,
    input: { label: string; value: string; category: RequirementCategory },
  ) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      const now = new Date().toISOString();
      const updated: Project = {
        ...project,
        requirements: {
          ...project.requirements,
          confirmed: [
            ...project.requirements.confirmed,
            {
              id: uid("manual"),
              label: input.label.trim(),
              value: input.value.trim(),
              category: input.category,
              source: "Added by you",
              origin: "manual",
              createdAt: now,
            },
          ],
        },
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: prependActivity(
          prev.activities,
          makeActivity("updated", `Added requirement: ${input.label.trim()}`, updated, now),
        ),
      };
    });
  };

  const removeRequirement = (projectId: string, requirementId: string) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      const target = project.requirements.confirmed.find((req) => req.id === requirementId);
      if (!target || target.origin === "auto") return prev;
      const now = new Date().toISOString();
      const updated: Project = {
        ...project,
        requirements: {
          ...project.requirements,
          confirmed: project.requirements.confirmed.filter((req) => req.id !== requirementId),
        },
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: prependActivity(
          prev.activities,
          makeActivity("updated", `Removed requirement: ${target.label}`, updated, now),
        ),
      };
    });
  };

  const resolveUnresolved = (projectId: string, unresolvedId: string, value: string) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      const item = project.requirements.unresolved.find((entry) => entry.id === unresolvedId);
      if (!item) return prev;
      const now = new Date().toISOString();
      const updated: Project = {
        ...project,
        requirements: resolveUnresolvedItem(project.requirements, unresolvedId, value),
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((entry) => (entry.id === projectId ? updated : entry)),
        activities: prependActivity(
          prev.activities,
          makeActivity("requirements", `Resolved open decision: ${item.label}`, updated, now),
        ),
      };
    });
  };

  const updateScope = (projectId: string, scope: Scope) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      const now = new Date().toISOString();
      const updated: Project = {
        ...project,
        requirements: { ...project.requirements, scope },
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: prependActivity(
          prev.activities,
          makeActivity("updated", `Refined the project scope for ${updated.title}`, updated, now),
        ),
      };
    });
  };

  const generateBriefFor = (projectId: string): Brief | undefined => {
    const project = workspace.projects.find((item) => item.id === projectId);
    if (!project) return undefined;
    const sets = getQuestionSets(project);
    if (!allQuestionSetsComplete(sets, project.answers)) {
      pushToast("Finish the clarifying questions before generating a brief.", "error");
      return undefined;
    }
    const now = new Date().toISOString();
    const brief = generateBrief(project);
    brief.generatedAt = now;
    brief.updatedAt = now;
    const hadBrief = Boolean(project.brief);
    const updated: Project = {
      ...project,
      title: brief.title,
      brief,
      step: "brief",
      status: "completed",
      progress: 100,
      updatedAt: now,
    };
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
      activities: prependActivity(
        prev.activities,
        makeActivity(
          "brief",
          hadBrief
            ? `Regenerated the project brief for ${updated.title}`
            : `Generated a submission-ready brief for ${updated.title}`,
          updated,
          now,
        ),
      ),
    }));
    return brief;
  };

  const updateBrief = (projectId: string, brief: Brief) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      const now = new Date().toISOString();
      const nextTitle = brief.title.trim() || project.title;
      const nextBrief: Brief = { ...brief, updatedAt: now };
      const updated: Project = {
        ...project,
        title: nextTitle,
        brief: nextBrief,
        updatedAt: now,
      };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: syncActivityTitle(prev.activities, projectId, nextTitle),
      };
    });
  };

  const updateProjectDetails = (projectId: string, input: ProjectDetailsInput) => {
    const project = workspace.projects.find((item) => item.id === projectId);
    if (!project) return;
    const nextTitle = input.title.trim() || project.title;
    const nextIdea = input.idea.trim().replace(/\s+/g, " ");
    const now = new Date().toISOString();

    if (nextIdea === project.idea) {
      setWorkspace((prev) => {
        const updated: Project = {
          ...project,
          title: nextTitle,
          brief: project.brief ? { ...project.brief, title: nextTitle, updatedAt: now } : undefined,
          updatedAt: now,
        };
        return {
          ...prev,
          projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
          activities: prependActivity(
            syncActivityTitle(prev.activities, projectId, nextTitle),
            makeActivity("renamed", `Renamed project to ${nextTitle}`, updated, now),
          ),
        };
      });
      pushToast("Project details updated.");
      return;
    }

    const domain = detectDomain(nextIdea);
    const sets = generateQuestionSets(nextIdea, domain);
    const reply = project.agentWorkflow
      ? ""
      : generateAnalystReply(nextIdea, domain, nextTitle);
    const updated: Project = {
      ...project,
      title: nextTitle,
      idea: nextIdea,
      domain,
      status: project.agentWorkflow ? "draft" : "in_progress",
      step: project.agentWorkflow ? "idea" : "questions",
      progress: project.agentWorkflow ? 12 : 20,
      messages: [
        {
          id: uid("msg"),
          role: "user",
          content: nextIdea,
          createdAt: now,
          kind: "user",
        },
        ...(reply
          ? [{
              id: uid("msg"),
              role: "assistant" as const,
              content: reply,
              createdAt: now,
              kind: "analysis" as const,
            }]
          : []),
      ],
      questionSetIndex: 0,
      answers: {},
      agentStatus: project.agentWorkflow ? "pending" : undefined,
      agentQuestionSets: project.agentWorkflow ? [] : undefined,
      agentAnalysis: undefined,
      requirements: emptyRequirements(),
      brief: undefined,
      updatedAt: now,
    };
    void sets;
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
      activities: prependActivity(
        syncActivityTitle(prev.activities, projectId, nextTitle),
        makeActivity(
          "analysis",
          `Reworked the idea and restarted clarification for ${nextTitle}`,
          updated,
          now,
        ),
      ),
    }));
    pushToast("Idea updated. Clarification has been reset.", "info");
  };

  const deleteProject = (projectId: string) => {
    const target = workspace.projects.find((item) => item.id === projectId);
    if (!target) return;
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.filter((item) => item.id !== projectId),
      activities: prev.activities.filter((activity) => activity.projectId !== projectId),
    }));
    pushToast(`Deleted "${target.title}".`, "info");
  };

  const restoreSampleProjects = () => {
    const seed = createSeedWorkspace();
    setWorkspace((prev) => {
      const existingProjectIds = new Set(prev.projects.map((item) => item.id));
      const newProjects = seed.projects.filter((item) => !existingProjectIds.has(item.id));
      const existingActivityIds = new Set(prev.activities.map((item) => item.id));
      const restoredIds = new Set(newProjects.map((item) => item.id));
      const newActivities = seed.activities.filter((item) => {
        if (existingActivityIds.has(item.id)) return false;
        return restoredIds.has(item.projectId) || existingProjectIds.has(item.projectId);
      });
      return {
        ...prev,
        projects: [...prev.projects, ...newProjects],
        activities: [...prev.activities, ...newActivities].sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        ),
      };
    });
    pushToast("Sample projects restored to your workspace.");
  };

  const markExported = (projectId: string) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      const now = new Date().toISOString();
      const updated: Project = { ...project, updatedAt: now };
      return {
        ...prev,
        projects: prev.projects.map((item) => (item.id === projectId ? updated : item)),
        activities: prependActivity(
          prev.activities,
          makeActivity("export", `Exported the ${project.title} brief as PDF`, updated, now),
        ),
      };
    });
  };

  const toggleTheme = () => setTheme((current) => (current === "dark" ? "light" : "dark"));

  const value: AppContextValue = {
    projects: workspace.projects,
    activities: workspace.activities,
    theme,
    toasts,
    getProject,
    createProject,
    applyAgentResponse,
    recordIdeaAnalysis,
    addUserMessage,
    addFollowUpReply,
    answerQuestion,
    editUserMessage,
    regenerateReply,
    submitAnswerSet,
    resetQuestionProgress,
    updateRequirement,
    addRequirement,
    removeRequirement,
    resolveUnresolved,
    updateScope,
    generateBriefFor,
    updateBrief,
    updateProjectDetails,
    deleteProject,
    restoreSampleProjects,
    markExported,
    toggleTheme,
    pushToast,
    dismissToast,
  };

  void countAnsweredQuestions;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}
