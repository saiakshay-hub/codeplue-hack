export type Theme = "light" | "dark";

export type DomainKey =
  | "health"
  | "education"
  | "climate"
  | "fintech"
  | "community"
  | "productivity"
  | "accessibility"
  | "generic";

export type ProjectStatus = "draft" | "in_progress" | "completed";
export type ProjectStep = "idea" | "questions" | "requirements" | "brief";

export type QuestionType = "radio" | "checkbox" | "text" | "select";
export type AnswerValue = string | string[];

export type RequirementCategory =
  | "Problem"
  | "Audience"
  | "Scope"
  | "Technology"
  | "Impact"
  | "Constraints"
  | "Decision";

export interface Requirement {
  id: string;
  label: string;
  value: string;
  category: RequirementCategory;
  source: string;
  origin: "auto" | "manual" | "resolved";
  edited?: boolean;
  createdAt: string;
}

export interface UnresolvedItem {
  id: string;
  label: string;
  detail: string;
  whyItMatters: string;
}

export interface Scope {
  summary: string;
  inScope: string[];
  outOfScope: string[];
}

export interface RequirementsState {
  confirmed: Requirement[];
  unresolved: UnresolvedItem[];
  scope: Scope;
}

export interface Question {
  id: string;
  prompt: string;
  helper?: string;
  type: QuestionType;
  options?: string[];
  placeholder?: string;
  required: boolean;
  requirementLabel: string;
  requirementCategory: RequirementCategory;
}

export interface QuestionSet {
  id: string;
  title: string;
  description: string;
  icon: "target" | "sparkles" | "hammer";
  questions: Question[];
}

export type AnalystMessageKind =
  | "analysis"
  | "followup"
  | "user"
  | "question"
  | "answer"
  | "confirmation";

export interface AnalystMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  kind?: AnalystMessageKind;
  /** Links question/answer messages to an entry in the generated question sets. */
  questionId?: string;
  /** Set when the user edits a message or an answer in the conversation. */
  editedAt?: string;
  /** Bumped each time an AI response is regenerated so the copy varies. */
  variant?: number;
}

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  priority: "Must-have" | "Should-have" | "Delight" | "Core";
}

export interface TechItem {
  id: string;
  name: string;
  category: string;
  reason: string;
}

export interface PlanPhase {
  id: string;
  phase: string;
  timeline: string;
  tasks: string;
  deliverable: string;
}

export interface Brief {
  title: string;
  tagline: string;
  problemStatement: string;
  proposedSolution: string;
  objectives: string[];
  targetAudience: string;
  features: FeatureItem[];
  techStack: TechItem[];
  implementationPlan: PlanPhase[];
  expectedOutcomes: string[];
  generatedAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  title: string;
  idea: string;
  domain: DomainKey;
  createdAt: string;
  updatedAt: string;
  status: ProjectStatus;
  step: ProjectStep;
  progress: number;
  messages: AnalystMessage[];
  questionSetIndex: number;
  answers: Record<string, AnswerValue>;
  requirements: RequirementsState;
  agentWorkflow?: boolean;
  agentStatus?: "pending" | "needs_information" | "analysis_completed";
  agentQuestionSets?: QuestionSet[];
  agentAnalysis?: string;
  brief?: Brief;
  isSample?: boolean;
}

export type ActivityType =
  | "created"
  | "analysis"
  | "answered"
  | "requirements"
  | "updated"
  | "brief"
  | "export"
  | "renamed";

export interface Activity {
  id: string;
  type: ActivityType;
  message: string;
  projectId: string;
  projectTitle: string;
  timestamp: string;
}

export interface Workspace {
  version: number;
  projects: Project[];
  activities: Activity[];
}

export type ToastKind = "success" | "info" | "error";

export interface Toast {
  id: string;
  kind: ToastKind;
  message: string;
}
