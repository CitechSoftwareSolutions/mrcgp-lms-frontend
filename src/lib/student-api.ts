import { API_BASE, authStorage } from "./auth-api";

export interface StudentRecord {
  studentId: number;
  studentCode: string;
  dob?: string | null;
  address?: string | null;
  userId?: number;
  user: {
    userId: number;
    fullName: string;
    email: string;
    phone?: string | null;
    role: "STUDENT" | "ADMIN";
    status: "ACTIVE" | "INACTIVE" | "PENDING";
    createdAt?: string;
  };
  enrollments?: Array<{
    enrollmentId: number;
    batchId: number;
    accessStatus: "OPEN" | "CLOSED";
    status: "ACTIVE" | "SUSPENDED" | "COMPLETED";
    batch?: {
      batchId: number;
      batchName: string;
      course?: {
        courseId: number;
        courseName: string;
      };
    };
  }>;
}

export interface StudentPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface FetchStudentsParams {
  search?: string;
  status?: string;
  batchId?: string | number;
  page?: number;
  limit?: number;
}

export async function fetchStudents(params: FetchStudentsParams = {}) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  if (params.batchId) query.set("batchId", String(params.batchId));
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit || 10));
  query.set("_t", String(Date.now()));

  const token = authStorage.getAccessToken();
  const res = await fetch(`${API_BASE}/students?${query.toString()}`, {
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch student directory");
  }

  return {
    students: (json.data || []) as StudentRecord[],
    pagination: (json.pagination || {
      total: json.data?.length || 0,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    }) as StudentPagination,
  };
}

export interface CourseWithBatches {
  courseId: number;
  courseName: string;
  description?: string | null;
  price: string | number;
  durationWeeks: number;
  status: string;
  batches?: Array<{
    batchId: number;
    courseId: number;
    batchName: string;
    startDate?: string | null;
    endDate?: string | null;
    capacity: number;
    accessStatus: "OPEN" | "CLOSED";
    status: "ACTIVE" | "INACTIVE" | "COMPLETED";
  }>;
}

export interface CreateStudentPayload {
  fullName: string;
  email: string;
  password?: string;
  studentCode?: string;
  phone?: string;
  dob?: string;
  address?: string;
  country?: string;
  courseId?: number | string;
  batchId?: number | string;
  enrollmentType?: "INDIVIDUAL" | "BATCH";
  startDate?: string;
  endDate?: string;
  paymentPlan?: {
    type: "FULL" | "INSTALLMENTS";
    deadline?: string;
    applyScope?: "INDIVIDUAL" | "BATCH" | "COURSE";
    installments?: Array<{
      id?: string;
      installmentNo: number;
      amount: number | string;
      dueDate: string;
      periodLabel?: string;
    }>;
  };
}

export async function fetchCoursesAndBatches(): Promise<CourseWithBatches[]> {
  const token = authStorage.getAccessToken();
  const res = await fetch(`${API_BASE}/courses`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch available courses");
  }

  return (json.data || []) as CourseWithBatches[];
}

export async function createStudent(payload: CreateStudentPayload) {
  const token = authStorage.getAccessToken();
  const res = await fetch(`${API_BASE}/students/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to create student");
    error.errors = json.errors;
    throw error;
  }
  return json.data;
}

export async function updateStudent(
  id: number | string,
  payload: {
    fullName?: string;
    email?: string;
    phone?: string;
    dob?: string;
    address?: string;
    status?: string;
  }
) {
  const token = authStorage.getAccessToken();
  const res = await fetch(`${API_BASE}/students/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to update student");
    error.errors = json.errors;
    throw error;
  }
  return json.data;
}

export async function deleteStudent(id: number | string) {
  const token = authStorage.getAccessToken();
  const res = await fetch(`${API_BASE}/students/${id}`, {
    method: "DELETE",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete student");
  }
  return json;
}
