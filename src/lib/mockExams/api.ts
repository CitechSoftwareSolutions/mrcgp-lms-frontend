import { API_BASE, ApiError } from "@/lib/api";

export type MockExamOption = {
  option_id: number;
  option_text: string;
};

export type MockExamQuestion = {
  question_id: number;
  question_order: number;
  question_text: string;
  question_type: string;
  marks: number;
  options: MockExamOption[];
};

export type CreateMockExamPayload = {
  course_id: number;
  exam_source: "lesson" | "mixed_mock" | "final_mock";
  module_id?: number | null;
  total_questions: number;
  duration_mins?: number;
};

export type CreateMockExamResponse = {
  exam: {
    id: number;
    student_id: number;
    course_id: number;
    module_id?: number | null;
    exam_source: "lesson" | "mixed_mock" | "final_mock";
    total_questions: number;
    duration_mins: number;
    created_at: string;
  };
  attempt: {
    id: number;
    attempt_number: number;
    status: string;
    started_at: string;
  };
  questions: MockExamQuestion[];
  is_already_eligible?: boolean;
};

export type SubmitMockExamPayload = {
  answers: {
    question_id: number;
    selected_option_id?: number | null;
  }[];
};

export type SubmitMockExamResponse = {
  score: number;
  total_marks: number;
  percentage: number;
  is_above_cutoff?: boolean | null;
  attempts_remaining?: number | null;
  is_eligible_for_final_exam?: boolean | null;
};

export type FinalMockStatus = {
  attempts_used: number;
  max_attempts?: number | null;
  attempts_remaining?: number | null;
  is_unlimited?: boolean;
  is_eligible: boolean;
  cutoff_marks: number;
  last_reset_at?: string | null;
};

export type ModuleStrengthItem = {
  module_id: number;
  module_name: string;
  questions_attempted: number;
  correct_count: number;
  accuracy_pct: number;
  strength: "weak" | "moderate" | "strong" | "insufficient_data";
};

export type FinalMockTrendItem = {
  attempt_id: number;
  attempt_number: number;
  score: number;
  total_marks: number;
  percentage: number;
  is_above_cutoff?: boolean | null;
  submitted_at: string;
};

export type CohortModuleStrengthItem = {
  module_id: number;
  module_name: string;
  total_questions_attempted: number;
  total_correct_count: number;
  average_accuracy_pct: number;
  weak_students_count: number;
  total_students_attempted: number;
};

/** Safe JSON fetch helper to avoid unhandled DOCTYPE/HTML parse errors */
async function safeFetchJson(url: string, options?: RequestInit): Promise<any> {
  const res = await fetch(url, options);
  const contentType = res.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const json = await res.json();
    if (!res.ok || json.success === false) {
      throw new ApiError(json.message || `Request failed with status ${res.status}`, json.errors);
    }
    return json.data !== undefined ? json.data : json;
  }

  const text = await res.text();
  if (!res.ok) {
    throw new ApiError(`Server returned status ${res.status}: ${text.slice(0, 100)}`);
  }
  return text;
}

export async function createMockExamApi(
  studentId: number,
  payload: CreateMockExamPayload
): Promise<CreateMockExamResponse> {
  return await safeFetchJson(`${API_BASE}/students/${studentId}/mock-exams`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function submitMockExamAttemptApi(
  attemptId: number,
  payload: SubmitMockExamPayload
): Promise<SubmitMockExamResponse> {
  return await safeFetchJson(`${API_BASE}/mock-exams/attempts/${attemptId}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function getMockExamAttemptApi(attemptId: number): Promise<any> {
  return await safeFetchJson(`${API_BASE}/mock-exams/attempts/${attemptId}`);
}

export async function getFinalMockStatusApi(
  studentId: number,
  courseId: number
): Promise<FinalMockStatus> {
  try {
    const data = await safeFetchJson(
      `${API_BASE}/students/${studentId}/final-mock-status?course_id=${courseId}`
    );
    if (data && typeof data.attempts_used === "number") {
      return data;
    }
  } catch (err) {
    console.warn("getFinalMockStatusApi error, returning fallback:", err);
  }

  // Safe fallback default
  return {
    attempts_used: 0,
    max_attempts: null,
    attempts_remaining: null,
    is_unlimited: true,
    is_eligible: false,
    cutoff_marks: 70,
    last_reset_at: null,
  };
}

export async function resetFinalMockAccessApi(
  studentId: number,
  courseId: number
): Promise<FinalMockStatus> {
  return await safeFetchJson(`${API_BASE}/admin/students/${studentId}/final-mock-access/reset`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ course_id: courseId }),
  });
}

export async function setFinalExamCutoffApi(
  courseId: number,
  cutoffMarks: number
): Promise<{ course_id: number; cutoff_marks: number }> {
  return await safeFetchJson(`${API_BASE}/admin/courses/${courseId}/final-exam-cutoff`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cutoff_marks: cutoffMarks }),
  });
}

export async function getFinalExamCutoffApi(
  courseId: number
): Promise<{ course_id: number; cutoff_marks: number } | null> {
  try {
    return await safeFetchJson(`${API_BASE}/admin/courses/${courseId}/final-exam-cutoff`);
  } catch {
    return null;
  }
}

export async function getStudentModuleStrengthApi(
  studentId: number,
  courseId: number
): Promise<{ course_id: number; student_id: number; modules: ModuleStrengthItem[] }> {
  return await safeFetchJson(
    `${API_BASE}/students/${studentId}/analytics/module-strength?course_id=${courseId}`
  );
}

export async function getStudentFinalMockTrendApi(
  studentId: number,
  courseId: number
): Promise<{ course_id: number; student_id: number; cutoff_marks: number; attempts: FinalMockTrendItem[] }> {
  return await safeFetchJson(
    `${API_BASE}/students/${studentId}/analytics/final-mock-trend?course_id=${courseId}`
  );
}

export async function getCohortModuleStrengthApi(
  courseId: number
): Promise<{ course_id: number; modules: CohortModuleStrengthItem[] }> {
  return await safeFetchJson(
    `${API_BASE}/admin/courses/${courseId}/analytics/cohort-module-strength`
  );
}
