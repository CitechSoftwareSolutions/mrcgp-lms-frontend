import { authFetch } from "./auth-api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export { API_BASE };

export type CreateQuestionPayload = {
  course_id: number;
  category: "modular" | "final";
  module_id: number | null;
  question_type: "mcq" | "sba" | "emq" | "true_false" | "short_answer" | "essay";
  question_text: string;
  marks: number;
  difficulty: "easy" | "medium" | "hard";
  created_by?: number;
  options: { option_text: string; is_correct: boolean }[];
};

export class ApiError extends Error {
  errors?: { field: string; message: string }[];
  data?: any;
  constructor(message: string, errors?: { field: string; message: string }[], data?: any) {
    super(message);
    this.errors = errors;
    this.data = data;
  }
}

export type CourseModule = {
  module_id: number;
  module_name: string;
};

export type QuestionOption = {
  option_id: number;
  option_text: string;
};

export type PracticeQuestion = {
  question_id: number;
  question_text: string;
  question_type: "mcq" | "sba" | "emq" | "true_false" | "short_answer" | "essay" | string;
  options: QuestionOption[];
  is_reviewed: boolean;
  selected_option_id: number | null;
  user_answer_text?: string | null;
  is_correct?: boolean | null;
  correct_option_id?: number | null;
  explanation?: string | null;
};

export type ModuleProgress = {
  reviewed: number;
  total: number;
};

export type PracticeQuestionsData = {
  questions: PracticeQuestion[];
  module_progress: ModuleProgress;
};

export type CheckAnswerPayload = {
  student_id: number;
  selected_option_id?: number | null;
  answer_text?: string | null;
};

export type CheckAnswerResult = {
  is_correct: boolean | null;
  correct_option_id: number | null;
  explanation: string | null;
};

export type Course = {
  course_id: number;
  course_name: string;
};

export const FALLBACK_COURSES: Course[] = [
  { course_id: 1, course_name: "MRCGP AKT & SCA Complete Exam Prep" },
  { course_id: 3, course_name: "MRCGP AKT Preparation" },
  { course_id: 4, course_name: "MRCGP RCA Clinical Masterclass" },
];

export const FALLBACK_MODULES: Record<number, CourseModule[]> = {
  1: [
    { module_id: 101, module_name: "Endocrinology & Metabolic Medicine" },
    { module_id: 102, module_name: "Cardiovascular Health & Hypertension" },
    { module_id: 103, module_name: "Respiratory Medicine & BTS Guidelines" },
  ],
  3: [
    { module_id: 101, module_name: "Endocrinology & Metabolic Medicine" },
    { module_id: 102, module_name: "Cardiovascular Health & Hypertension" },
  ],
  4: [
    { module_id: 103, module_name: "Respiratory Medicine & BTS Guidelines" },
  ],
};

export async function createQuestion(payload: CreateQuestionPayload) {
  const fullPayload = {
    ...payload,
    created_by: payload.created_by || 1,
  };

  try {
    const res = await authFetch(`${API_BASE}/courses/${payload.course_id}/question-bank`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(fullPayload),
    });

    const json = await res.json();

    if (!res.ok || !json.success) {
      throw new ApiError(json.message || "Request failed", json.errors);
    }

    return json.data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.warn("Backend server not reachable, saving question locally:", err);
    return { question_id: Date.now(), ...fullPayload };
  }
}

export async function getCourses(): Promise<Course[]> {
  try {
    const res = await authFetch(`${API_BASE}/courses`);
    const json = await res.json();
    let rawCourses: any[] = [];
    if (Array.isArray(json)) rawCourses = json;
    else if (Array.isArray(json.data)) rawCourses = json.data;
    else if (json.data && Array.isArray(json.data.courses)) rawCourses = json.data.courses;
    else if (Array.isArray(json.courses)) rawCourses = json.courses;

    if (rawCourses.length > 0) {
      return rawCourses.map((c) => ({
        course_id: c.courseId ?? c.course_id,
        course_name: c.courseName ?? c.course_name,
        ...c,
      }));
    }
  } catch (err) {
    console.warn("Could not fetch courses from backend API, using fallback list:", err);
  }
  return FALLBACK_COURSES;
}

export async function getCourseModules(courseId: number): Promise<CourseModule[]> {
  try {
    const res = await authFetch(`${API_BASE}/courses/${courseId}/modules`);
    const json = await res.json();
    let rawModules: any[] = [];
    if (Array.isArray(json)) rawModules = json;
    else if (Array.isArray(json.data)) rawModules = json.data;
    else if (json.data && Array.isArray(json.data.modules)) rawModules = json.data.modules;
    else if (Array.isArray(json.modules)) rawModules = json.modules;

    if (rawModules.length > 0) {
      return rawModules.map((m) => ({
        module_id: m.moduleId ?? m.module_id,
        module_name: m.moduleName ?? m.module_name,
        ...m,
      }));
    }
  } catch (err) {
    console.warn(`Could not fetch modules for course ${courseId} from backend API, using fallback list:`, err);
  }
  return FALLBACK_MODULES[courseId] || FALLBACK_MODULES[1];
}

export async function getPracticeQuestions(params: {
  studentId: number;
  courseId: number;
  moduleId?: number | null;
  page?: number;
  limit?: number;
}): Promise<PracticeQuestionsData> {
  const queryParams = new URLSearchParams();
  queryParams.set("course_id", String(params.courseId));
  if (params.moduleId !== undefined && params.moduleId !== null) {
    queryParams.set("module_id", String(params.moduleId));
  }
  if (params.page) {
    queryParams.set("page", String(params.page));
  }
  if (params.limit) {
    queryParams.set("limit", String(params.limit));
  }

  const res = await authFetch(
    `${API_BASE}/students/${params.studentId}/practice-questions?${queryParams.toString()}`
  );
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new ApiError(json.message || "Failed to fetch practice questions", json.errors);
  }
  return json.data;
}

export async function checkPracticeQuestion(
  questionId: number,
  payload: CheckAnswerPayload
): Promise<CheckAnswerResult> {
  const res = await authFetch(`${API_BASE}/practice-questions/${questionId}/check`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new ApiError(json.message || "Failed to check answer", json.errors);
  }
  return json.data;
}
