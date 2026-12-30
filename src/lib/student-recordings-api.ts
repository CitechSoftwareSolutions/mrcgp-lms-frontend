import { API_BASE } from './api';
import { authFetch } from './auth-api';

export type StudentRecordingItem = {
  material_id: number;
  title: string;
  description?: string | null;
  thumbnail_url?: string | null;
  duration_secs: number;
  duration_label: string;
  module_id: number;
  module_name: string;
  course_id?: number | null;
  course_name: string;
  category: string;
  watched_pct: number;
  watched_secs: number;
  is_completed: boolean;
  is_locked: boolean;
  lock_reason?: string;
  uploaded_at?: string;
};

export type StudentRecordingsResponse = {
  student_name: string;
  student_code: string;
  student_id?: string | number;
  phone_number?: string;
  recordings: StudentRecordingItem[];
  /** The student's courses with their modules and recording counts */
  courses?: StudentRecordingCourse[];
};

export type StudentRecordingCourse = {
  course_id: number;
  course_name: string;
  cover_image_key: string | null;
  recording_count: number;
  /** In the admin's order; a sub-module carries its main module's id */
  modules: { module_id: number; module_name: string; parent_module_id?: number | null; recording_count: number }[];
};

export type SinglePlayerResponse = {
  recording: {
    material_id: number;
    title: string;
    description?: string | null;
    /** FILE and ZOOM are opened with fetchStudentRecordingLinkApi */
    source: 'VIMEO' | 'YOUTUBE' | 'FILE' | 'ZOOM' | null;
    can_download: boolean;
    vimeo_video_id?: string | null;
    youtube_video_id?: string | null;
    thumbnail_url?: string | null;
    duration_secs: number;
    module_id: number;
    /** Set when the recording is in a sub-module: its main module */
    parent_module_id?: number | null;
    course_id?: number | null;
    module_name: string;
    course_name: string;
    watched_secs: number;
    is_completed: boolean;
  };
  watermark: {
    student_name: string;
    student_code: string;
    student_id?: string | number;
    phone_number?: string;
  };
  module_sidebar: {
    recordings: {
      material_id: number;
      title: string;
      thumbnail_url?: string | null;
      duration_label: string;
      is_completed: boolean;
      is_active: boolean;
    }[];
    total_count: number;
    completed_count: number;
    progress_pct: number;
  };
};

async function safeJsonFetch(url: string, options?: RequestInit) {
  const res = await authFetch(url, options);
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const text = await res.text();
    console.warn(`[API] Non-JSON response received from ${url}:`, text.substring(0, 150));
    throw new Error(`Server returned non-JSON response (${res.status})`);
  }
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Request failed with status ${res.status}`);
  }
  return json;
}

export async function fetchStudentRecordingsApi(params?: {
  student_id?: number;
  module_id?: number | string;
  search?: string;
}): Promise<StudentRecordingsResponse> {
  const query = new URLSearchParams();
  if (params?.student_id) query.set('student_id', String(params.student_id));
  if (params?.module_id) query.set('module_id', String(params.module_id));
  if (params?.search) query.set('search', params.search);

  // A failure is reported, not turned into an empty list: "no lectures" must mean there really are none
  const json = await safeJsonFetch(`${API_BASE}/student-portal/recordings?${query.toString()}`, {
    cache: 'no-store',
  });
  return json.data;
}

export async function fetchStudentRecordingByIdApi(
  id: number | string,
  studentId?: number
): Promise<SinglePlayerResponse> {
  const query = new URLSearchParams();
  if (studentId) query.set('student_id', String(studentId));

  const json = await safeJsonFetch(`${API_BASE}/student-portal/recordings/${id}?${query.toString()}`, {
    cache: 'no-store',
  });
  return json.data;
}

/** A short-lived link to an uploaded video, or (with `download`) to save it where that is allowed */
export async function fetchStudentRecordingLinkApi(id: number | string, { download = false } = {}): Promise<{ url: string; expires_in: number }> {
  const json = await safeJsonFetch(`${API_BASE}/student-portal/recordings/${id}/link${download ? '?download=1' : ''}`, { cache: 'no-store' });
  return json.data;
}

export async function saveStudentRecordingProgressApi(
  id: number | string,
  payload: { student_id?: number; watched_secs: number; is_completed?: boolean }
): Promise<void> {
  try {
    await safeJsonFetch(`${API_BASE}/student-portal/recordings/${id}/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.warn(`Failed to save watch progress for recording ${id}:`, err);
  }
}
