const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export { API_BASE };

export type CreateQuestionPayload = {
  course_id: number;
  category: "modular" | "final";
  module_id: number | null;
  question_type: "mcq" | "true_false" | "short_answer" | "essay";
  question_text: string;
  marks: number;
  difficulty: "easy" | "medium" | "hard";
  options: { option_text: string; is_correct: boolean }[];
};

export async function createQuestion(payload: CreateQuestionPayload) {
  const res = await fetch(`${API_BASE}/courses/${payload.course_id}/question-bank`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Authorization: `Bearer ${token}`, // wire up to your auth/session
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok || !json.success) {
    throw new ApiError(json.message || "Request failed", json.errors);
  }

  return json.data;
}

export class ApiError extends Error {
  errors?: { field: string; message: string }[];
  constructor(message: string, errors?: { field: string; message: string }[]) {
    super(message);
    this.errors = errors;
  }
}
