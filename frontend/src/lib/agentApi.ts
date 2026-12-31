import type { AnswerValue } from "../types";

export interface AgentRequest {
  project_info: string;
  answers: Record<string, AnswerValue>;
  previous_questions: string[];
  follow_up?: string;
}

export interface AgentResponse {
  status: "needs_information" | "analysis_completed";
  message: string;
  questions: string[];
  analysis: string | null;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export async function requestAgent(input: AgentRequest): Promise<AgentResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/agent/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error("Could not reach the Django API. Check that the backend is running.");
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error(`The Django API returned an invalid response (HTTP ${response.status}).`);
  }

  if (!data || typeof data !== "object") {
    throw new Error("The Django API returned an invalid response.");
  }
  const body = data as Record<string, unknown>;
  if (!response.ok || body.status === "error") {
    throw new Error(
      typeof body.message === "string"
        ? body.message
        : `The Django API request failed (HTTP ${response.status}).`,
    );
  }

  if (
    (body.status !== "needs_information" && body.status !== "analysis_completed") ||
    typeof body.message !== "string" ||
    !Array.isArray(body.questions) ||
    !body.questions.every((question) => typeof question === "string") ||
    (body.analysis !== null && typeof body.analysis !== "string")
  ) {
    throw new Error("The Django API returned an invalid agent response.");
  }

  return {
    status: body.status,
    message: body.message,
    questions: body.questions,
    analysis: body.analysis,
  };
}
