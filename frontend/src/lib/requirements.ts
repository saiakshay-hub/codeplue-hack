import { DOMAINS } from "../data/domains";
import type {
  AnswerValue,
  Project,
  Question,
  QuestionSet,
  Requirement,
  RequirementsState,
  Scope,
  UnresolvedItem,
} from "../types";
import { formatList, lowerFirst, unique, withIndefiniteArticle } from "./utils";

export const ROLE_SHORT: Record<string, string> = {
  Analyzer: "structured insight from messy input",
  Copilot: "reviewable next steps",
  Automator: "bounded end-to-end automation",
  Matchmaker: "trusted, explainable matches",
};

export function emptyScope(): Scope {
  return { summary: "", inScope: [], outOfScope: [] };
}

export function emptyRequirements(): RequirementsState {
  return { confirmed: [], unresolved: [], scope: emptyScope() };
}

export function isAnswered(value: AnswerValue | undefined): boolean {
  if (Array.isArray(value)) return value.some((item) => item.trim().length > 0);
  return typeof value === "string" && value.trim().length > 0;
}

export function formatAnswer(question: Question, value: AnswerValue): string {
  if (Array.isArray(value)) return value.join(", ");
  return value.trim();
}

export function isQuestionSetComplete(
  set: QuestionSet,
  answers: Record<string, AnswerValue>,
): boolean {
  return set.questions.every(
    (question) => !question.required || isAnswered(answers[question.id]),
  );
}

export function allQuestionSetsComplete(
  sets: QuestionSet[],
  answers: Record<string, AnswerValue>,
): boolean {
  return sets.every((set) => isQuestionSetComplete(set, answers));
}

export function countAnsweredQuestions(
  sets: QuestionSet[],
  answers: Record<string, AnswerValue>,
): { answered: number; total: number; requiredTotal: number } {
  const questions = sets.flatMap((set) => set.questions);
  const answered = questions.filter((question) => isAnswered(answers[question.id])).length;
  const requiredTotal = questions.filter((question) => question.required).length;
  return { answered, total: questions.length, requiredTotal };
}

function generateScope(
  project: Pick<Project, "title" | "idea" | "domain">,
  sets: QuestionSet[],
  answers: Record<string, AnswerValue>,
): Scope {
  const domain = DOMAINS[project.domain];
  const mustHaves = Array.isArray(answers.must_haves) ? answers.must_haves : [];
  const platforms = Array.isArray(answers.platform) ? answers.platform : [];
  const primary = typeof answers.primary_user === "string" ? answers.primary_user : domain.audienceShort;
  const aiRole = typeof answers.ai_role === "string" ? answers.ai_role : "Copilot - drafts next steps for the user";
  const demo = typeof answers.demo_moment === "string" ? answers.demo_moment : "";
  const roleLabel = aiRole.split(" - ")[0] || "Copilot";
  const roleLower = roleLabel.toLowerCase();
  const roleShort = ROLE_SHORT[roleLabel] ?? "explainable assistance";
  const platformLower = lowerFirst(platforms[0] || "responsive web app");

  const summary = [
    `${project.title} is a ${platformLower} that helps ${lowerFirst(primary)} ${domain.outcomeVerb}.`,
    `The MVP concentrates on ${formatList(mustHaves.slice(0, 3)) || "a single, reliable core workflow"}, with AI acting as ${withIndefiniteArticle(roleLower)} to deliver ${domain.outputValue}.`,
    "Scope stays deliberately narrow: prove the core loop and the signature demo moment before expanding.",
  ].join(" ");

  const inScope = unique([
    ...mustHaves,
    ...platforms.map((platform) => `${platform} (primary surface)`),
    `AI ${roleLower}: ${roleShort}`,
    ...(demo ? [`Signature demo: ${demo}`] : []),
  ]);

  void sets;
  return {
    summary,
    inScope,
    outOfScope: [...domain.outOfScope],
  };
}

function buildUnresolvedCandidates(
  domainKey: Project["domain"],
  answers: Record<string, AnswerValue>,
): UnresolvedItem[] {
  const domain = DOMAINS[domainKey];
  const candidates: UnresolvedItem[] = [
    {
      id: "u-domain",
      label: domain.unresolvedExtra.label,
      detail: domain.unresolvedExtra.detail,
      whyItMatters: domain.unresolvedExtra.whyItMatters,
    },
    {
      id: "u-data",
      label: "Data & access plan",
      detail:
        "Which exact dataset or API will power the demo, and what is the fallback if it is unavailable?",
      whyItMatters:
        "Locks the build scope and prevents a last-minute data scramble before judging.",
    },
    {
      id: "u-demo",
      label: "Demo day fallback",
      detail:
        "What is the backup plan if live AI or the network fails during the three-minute demo?",
      whyItMatters: "Keeps the presentation credible under pressure and protects the wow moment.",
    },
  ];

  if (!isAnswered(answers.tech_preferences)) {
    candidates.push({
      id: "u-tech",
      label: "Final technology stack",
      detail:
        "Confirm the specific frameworks, model provider, and hosting the team will commit to.",
      whyItMatters:
        "A named stack removes ambiguity in the build plan and makes the implementation estimate more reliable.",
    });
  }

  return candidates;
}

export function rebuildRequirements(
  project: Pick<Project, "title" | "idea" | "domain" | "requirements" | "answers">,
  sets: QuestionSet[],
  answersOverride?: Record<string, AnswerValue>,
): RequirementsState {
  const answers = answersOverride ?? project.answers ?? {};
  const prev = project.requirements ?? emptyRequirements();
  const prevById = new Map(prev.confirmed.map((req) => [req.id, req]));
  const now = new Date().toISOString();

  const autoRequirements: Requirement[] = [];
  for (const set of sets) {
    for (const question of set.questions) {
      const answer = answers[question.id];
      if (!isAnswered(answer)) continue;
      const existing = prevById.get(`auto-${question.id}`);
      autoRequirements.push({
        id: `auto-${question.id}`,
        label: question.requirementLabel,
        value: existing?.edited ? existing.value : formatAnswer(question, answer as AnswerValue),
        category: question.requirementCategory,
        source: set.title,
        origin: "auto",
        edited: existing?.edited,
        createdAt: existing?.createdAt ?? now,
      });
    }
  }

  const preserved = prev.confirmed.filter((req) => req.origin !== "auto");
  const resolvedIds = new Set(
    preserved.filter((req) => req.origin === "resolved").map((req) => req.id),
  );

  const unresolved = buildUnresolvedCandidates(project.domain, answers).filter(
    (item) => !resolvedIds.has(`resolved-${item.id}`),
  );

  const confirmed = [...autoRequirements, ...preserved];

  const scope = prev.scope?.summary
    ? prev.scope
    : allQuestionSetsComplete(sets, answers)
      ? generateScope(project, sets, answers)
      : emptyScope();

  return { confirmed, unresolved, scope };
}

export function resolveUnresolvedItem(
  requirements: RequirementsState,
  unresolvedId: string,
  value: string,
): RequirementsState {
  const item = requirements.unresolved.find((entry) => entry.id === unresolvedId);
  if (!item) return requirements;
  const now = new Date().toISOString();
  const resolved: Requirement = {
    id: `resolved-${item.id}`,
    label: item.label,
    value: value.trim(),
    category: "Decision",
    source: "Your decision",
    origin: "resolved",
    createdAt: now,
  };
  return {
    ...requirements,
    confirmed: [...requirements.confirmed, resolved],
    unresolved: requirements.unresolved.filter((entry) => entry.id !== unresolvedId),
  };
}

export function describeScope(
  project: Pick<Project, "title" | "domain">,
  scope: Scope,
): string {
  const domain = DOMAINS[project.domain];
  if (scope.summary) return scope.summary;
  return `${project.title} is a focused ${domain.shortLabel.toLowerCase()} concept. Complete the clarifying questions to generate a precise scope statement.`;
}
