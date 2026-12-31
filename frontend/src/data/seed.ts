import type {
  Activity,
  ActivityType,
  AnswerValue,
  DomainKey,
  Project,
  QuestionSet,
  Workspace,
} from "../types";
import { generateBrief } from "../lib/brief";
import { ensureTranscript } from "../lib/conversation";
import {
  AI_ROLE_OPTIONS,
  SUCCESS_METRICS,
  generateAnalystReply,
  generateQuestionSets,
  generateWorkingTitle,
} from "../lib/mockAI";
import {
  emptyRequirements,
  rebuildRequirements,
} from "../lib/requirements";
import { DOMAINS } from "./domains";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function ago(ms: number): string {
  return new Date(Date.now() - ms).toISOString();
}

function isoOffset(baseMs: number, extraMs: number): string {
  return new Date(baseMs + extraMs).toISOString();
}

export function defaultAnswersForSets(sets: QuestionSet[]): Record<string, AnswerValue> {
  const answers: Record<string, AnswerValue> = {};
  for (const set of sets) {
    for (const question of set.questions) {
      switch (question.id) {
        case "primary_user":
          answers[question.id] = question.options?.[1] ?? question.options?.[0] ?? "";
          break;
        case "core_pain":
          answers[question.id] = "";
          break;
        case "platform":
          answers[question.id] = [question.options?.[0] ?? "Responsive web app"];
          break;
        case "success_metric":
          answers[question.id] = SUCCESS_METRICS[1];
          break;
        case "must_haves":
          answers[question.id] = (question.options ?? []).slice(0, 4);
          break;
        case "ai_role":
          answers[question.id] = AI_ROLE_OPTIONS[0];
          break;
        case "demo_moment":
          answers[question.id] = question.options?.[0] ?? "";
          break;
        case "data_privacy":
          answers[question.id] = question.options?.[0] ?? "";
          break;
        case "team_skills":
          answers[question.id] = [
            "Frontend & UX",
            "AI / ML integration",
            "Pitch & storytelling",
          ];
          break;
        case "time_budget":
          answers[question.id] = "A 48-hour hackathon";
          break;
        case "tech_preferences":
          answers[question.id] = "React, Supabase, OpenAI API";
          break;
        case "biggest_risk":
          answers[question.id] = question.options?.[2] ?? question.options?.[0] ?? "";
          break;
        default:
          answers[question.id] = "";
      }
    }
  }
  return answers;
}

interface SampleSpec {
  id: string;
  title: string;
  idea: string;
  domain: DomainKey;
  createdAt: number;
  updatedAt: number;
  setsCompleted: number;
  generateFinalBrief?: boolean;
  overrides?: Record<string, AnswerValue>;
  draftOnly?: boolean;
  questionIndexOverride?: number;
}

function buildProject(spec: SampleSpec): Project {
  const sets = generateQuestionSets(spec.idea, spec.domain);
  const title = spec.title || generateWorkingTitle(spec.idea, spec.domain);
  const domain = DOMAINS[spec.domain];
  const userMessage = {
    id: `${spec.id}_msg_user`,
    role: "user" as const,
    content: spec.idea,
    createdAt: isoOffset(spec.createdAt, 0),
    kind: "user" as const,
  };

  if (spec.draftOnly) {
    return {
      id: spec.id,
      title,
      idea: spec.idea,
      domain: spec.domain,
      createdAt: new Date(spec.createdAt).toISOString(),
      updatedAt: new Date(spec.updatedAt).toISOString(),
      status: "draft",
      step: "idea",
      progress: 12,
      messages: [userMessage],
      questionSetIndex: 0,
      answers: {},
      requirements: emptyRequirements(),
      isSample: true,
    };
  }

  const allAnswers = { ...defaultAnswersForSets(sets), ...spec.overrides };
  const completedSets = sets.slice(0, spec.setsCompleted);
  const answeredIds = new Set(completedSets.flatMap((set) => set.questions.map((q) => q.id)));
  const answers: Record<string, AnswerValue> = {};
  for (const [key, value] of Object.entries(allAnswers)) {
    if (answeredIds.has(key)) answers[key] = value;
  }

  const analystMessage = {
    id: `${spec.id}_msg_ai`,
    role: "assistant" as const,
    content: generateAnalystReply(spec.idea, spec.domain, title),
    createdAt: isoOffset(spec.createdAt, 2 * MINUTE),
    kind: "analysis" as const,
  };

  const allComplete = spec.setsCompleted >= sets.length;
  const baseProject: Project = {
    id: spec.id,
    title,
    idea: spec.idea,
    domain: spec.domain,
    createdAt: new Date(spec.createdAt).toISOString(),
    updatedAt: new Date(spec.updatedAt).toISOString(),
    status: "in_progress",
    step: allComplete ? "requirements" : "questions",
    progress: allComplete ? 70 : 20 + spec.setsCompleted * 15,
    messages: [userMessage, analystMessage],
    questionSetIndex:
      spec.questionIndexOverride ?? Math.min(spec.setsCompleted, sets.length),
    answers,
    requirements: emptyRequirements(),
    isSample: true,
  };

  if (spec.setsCompleted > 0) {
    baseProject.requirements = rebuildRequirements(baseProject, sets, answers);
  }

  // Expand the saved answers into the same Q&A transcript the chat produces.
  const project = ensureTranscript(baseProject, new Date(spec.updatedAt).toISOString());

  if (spec.generateFinalBrief && allComplete) {
    const brief = generateBrief(project);
    return {
      ...project,
      title: brief.title,
      brief,
      status: "completed",
      step: "brief",
      progress: 100,
    };
  }

  // Tags keep the domain label close to sample data without changing the model.
  void domain;
  return project;
}

export function createSeedWorkspace(): Workspace {
  const now = Date.now();

  const vitaCreated = now - 6 * DAY;
  const terraCreated = now - 9 * DAY;
  const lumenCreated = now - 2 * DAY - 4 * HOUR;
  const pennyCreated = now - 1 * DAY - 3 * HOUR;
  const civicCreated = now - 35 * MINUTE;

  const projects: Project[] = [
    buildProject({
      id: "proj_vitapulse",
      title: "VitaPulse",
      idea: "A voice-first companion that turns messy daily symptom notes into a clear health timeline and tells you when to check in with a clinician.",
      domain: "health",
      createdAt: vitaCreated,
      updatedAt: now - 1 * DAY - 2 * HOUR,
      setsCompleted: 3,
      generateFinalBrief: true,
      overrides: {
        primary_user: "Patients managing a recurring condition",
        core_pain:
          "When symptoms flare at night and they cannot tell whether it is urgent, a 3am search spiral leaves them scared and no closer to a plan.",
        platform: ["Mobile-first PWA", "Voice / chat interface"],
        success_metric: "Faster decision or response",
        must_haves: [
          "Voice-to-timeline symptom capture",
          "Pattern & trigger insights",
          "Smart red-flag guidance",
          "Doctor-ready summary",
        ],
        ai_role: "Analyzer - turns messy input into clear insight",
        demo_moment: "A voice note becomes a clear timeline and insight in under 30 seconds",
        data_privacy: "User-provided data, processed locally",
        team_skills: ["Frontend & UX", "AI / ML integration", "Pitch & storytelling"],
        time_budget: "A 48-hour hackathon",
        tech_preferences: "React, Supabase, OpenAI API",
        biggest_risk: "AI output quality or reliability",
      },
    }),
    buildProject({
      id: "proj_terraloop",
      title: "TerraLoop",
      idea: "A campus food-waste tracker that lets students snap leftovers and uses AI to suggest weekly low-waste actions and meal rescues.",
      domain: "climate",
      createdAt: terraCreated,
      updatedAt: now - 3 * DAY - 5 * HOUR,
      setsCompleted: 3,
      generateFinalBrief: true,
      overrides: {
        primary_user: "Campus sustainability teams",
        core_pain:
          "Every week, cafeteria staff toss edible food without knowing which items are wasted most or which two changes would cut the waste fastest.",
        platform: ["Responsive web app", "Mobile-first PWA"],
        success_metric: "Higher completion or adherence",
        must_haves: [
          "Snap-and-log waste tracker",
          "Personal impact dashboard",
          "Smart next-action coach",
          "Campus or team challenges",
        ],
        ai_role: "Copilot - drafts next steps for the user",
        demo_moment: "Snap a photo of leftovers and see a week of impact in under 30 seconds",
        data_privacy: "Synthetic or sample data only",
        team_skills: ["Frontend & UX", "Backend & APIs", "Data & analytics"],
        time_budget: "A one-week sprint",
        tech_preferences: "Next.js, Supabase, Gemini API",
        biggest_risk: "Data access and preparation",
      },
    }),
    buildProject({
      id: "proj_lumenlearn",
      title: "LumenLearn",
      idea: "An AI study buddy that turns lecture notes into adaptive five-minute quizzes and shows exactly which concepts a student is missing.",
      domain: "education",
      createdAt: lumenCreated,
      updatedAt: now - 6 * HOUR,
      setsCompleted: 3,
      overrides: {
        primary_user: "University students in large lecture courses",
        core_pain:
          "Two nights before an exam, students reread 40 pages of notes but still cannot tell which concepts they actually understand.",
        platform: ["Responsive web app"],
        success_metric: "Time saved per task",
        must_haves: [
          "Notes-to-quiz generator",
          "Adaptive gap map",
          "Socratic explain-back tutor",
          "Five-minute review sprints",
        ],
        ai_role: "Copilot - drafts next steps for the user",
        demo_moment: "Watch the gap map update live after a wrong answer",
        data_privacy: "Synthetic or sample data only",
        team_skills: ["Frontend & UX", "AI / ML integration", "Pitch & storytelling"],
        time_budget: "A 48-hour hackathon",
        tech_preferences: "React, FastAPI, OpenAI API",
        biggest_risk: "Scope creep and time",
      },
    }),
    buildProject({
      id: "proj_pennypilot",
      title: "PennyPilot",
      idea: "A friendly financial copilot for gig workers that forecasts irregular income and builds a realistic weekly savings plan.",
      domain: "fintech",
      createdAt: pennyCreated,
      updatedAt: now - 2 * HOUR,
      setsCompleted: 1,
      overrides: {
        primary_user: "Gig workers with irregular pay",
        core_pain:
          "When weekly income swings by 40%, they either over-save and miss rent or under-save and get hit by a surprise tax bill.",
        platform: ["Mobile-first PWA"],
        success_metric: "Faster decision or response",
      },
    }),
    buildProject({
      id: "proj_civicloop",
      title: "CivicLoop",
      idea: "A neighborhood help finder where residents describe what they need in plain words and get trusted local options plus a warm handoff.",
      domain: "community",
      createdAt: civicCreated,
      updatedAt: civicCreated,
      setsCompleted: 0,
      draftOnly: true,
    }),
  ];

  const makeActivity = (
    id: string,
    type: ActivityType,
    message: string,
    project: Project,
    timestamp: string,
  ): Activity => ({
    id,
    type,
    message,
    projectId: project.id,
    projectTitle: project.title,
    timestamp,
  });

  const [vita, terra, lumen, penny, civic] = projects;

  const activities: Activity[] = [
    makeActivity("act_civic_1", "created", "Started a new brief: CivicLoop", civic, ago(35 * MINUTE)),
    makeActivity("act_penny_3", "answered", "Completed Set 1: Problem & people", penny, ago(2 * HOUR)),
    makeActivity("act_penny_2", "analysis", "Completed AI analysis for PennyPilot", penny, ago(1 * DAY + 3 * HOUR)),
    makeActivity("act_penny_1", "created", "Started a new brief: PennyPilot", penny, ago(1 * DAY + 3 * HOUR + 2 * MINUTE)),
    makeActivity("act_lumen_4", "requirements", "Generated requirements for LumenLearn", lumen, ago(6 * HOUR)),
    makeActivity("act_lumen_3", "answered", "Completed all clarification questions", lumen, ago(7 * HOUR)),
    makeActivity("act_lumen_2", "analysis", "Completed AI analysis for LumenLearn", lumen, ago(2 * DAY + 4 * HOUR)),
    makeActivity("act_lumen_1", "created", "Started a new brief: LumenLearn", lumen, ago(2 * DAY + 4 * HOUR + 2 * MINUTE)),
    makeActivity("act_vita_5", "export", "Exported the VitaPulse brief as PDF", vita, ago(1 * DAY + 2 * HOUR)),
    makeActivity("act_vita_4", "brief", "Generated final project brief for VitaPulse", vita, ago(2 * DAY)),
    makeActivity("act_vita_3", "answered", "Completed all clarification questions", vita, ago(4 * DAY)),
    makeActivity("act_vita_2", "analysis", "Completed AI analysis for VitaPulse", vita, ago(6 * DAY + 2 * MINUTE)),
    makeActivity("act_vita_1", "created", "Started a new brief: VitaPulse", vita, ago(6 * DAY)),
    makeActivity("act_terra_5", "brief", "Generated final project brief for TerraLoop", terra, ago(3 * DAY + 5 * HOUR)),
    makeActivity("act_terra_4", "requirements", "Resolved open decision: Impact assumptions", terra, ago(4 * DAY)),
    makeActivity("act_terra_3", "answered", "Completed all clarification questions", terra, ago(5 * DAY)),
    makeActivity("act_terra_2", "analysis", "Completed AI analysis for TerraLoop", terra, ago(9 * DAY + 2 * MINUTE)),
    makeActivity("act_terra_1", "created", "Started a new brief: TerraLoop", terra, ago(9 * DAY)),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return { version: 1, projects, activities };
}
