import { apiRequest } from '@/services/api';
import type { CourseSummary } from '@/types/batch.types';

/**
 * Recording management (admin). Every call is signed in as the admin and reports real failures; nothing is
 * faked when the server says no. Courses, batches and modules come from their own APIs
 * (getCourses / getBatches / getModulesByCourseId), so what the forms offer is always what is in the database.
 */

export type RecordingItem = {
  material_id: number;
  title: string;
  description: string | null;
  source: 'VIMEO' | 'YOUTUBE' | 'FILE' | 'ZOOM' | null;
  /** A short-lived link to an uploaded video; only when one recording is opened, never in lists */
  file_url: string | null;
  file_name: string | null;
  youtube_video_id: string | null;
  zoom_url: string | null;
  /** Students may save the video (uploaded files and Zoom links only) */
  allow_download: boolean;
  /** The Vimeo video ID (only the ID is stored, never a link) */
  vimeo_video_id: string | null;
  thumbnail_url: string | null;
  duration_secs: number | null;
  duration_label: string | null;
  version: number;
  visibility: 'VISIBLE' | 'HIDDEN';
  deadline_at: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  uploaded_at: string;
  module_id: number;
  module_name: string;
  course_id: number;
  course_name: string;
  /** null until a batch is assigned; students cannot see it meanwhile */
  batch_id: number | null;
  batch_name: string | null;
  uploaded_by_name: string;
};

export type RecordingsSummary = {
  total: number;
  active: number;
  visible: number;
  hidden: number;
};

export type RecordingsResponse = {
  recordings: RecordingItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
  summary: RecordingsSummary;
};

export type RecordingFilters = {
  search: string;
  courseId: string;
  /** One module's recordings */
  moduleId?: string;
  batchId: string;
  status: string;
  page: number;
  limit: number;
};

export type RecordingPayload = {
  title?: string;
  description?: string;
  /** null takes it off its batch (hidden from students until one is assigned) */
  batch_id?: number | null;
  module_id?: number;
  /** A Vimeo link or ID; the server keeps only the ID */
  vimeo_video_id?: string;
  youtube_video_id?: string;
  zoom_url?: string;
  /** Names a file sent with uploadRecordingFile */
  upload_token?: string;
  allow_download?: boolean;
  thumbnail_url?: string | null;
  duration_secs?: number | null;
  visibility?: 'VISIBLE' | 'HIDDEN';
  deadline_at?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
};

type ApiEnvelope<T> = { success: boolean; message?: string; data: T };

export async function fetchRecordingsApi(filters: RecordingFilters): Promise<RecordingsResponse> {
  const query = new URLSearchParams();
  if (filters.search.trim()) query.set('search', filters.search.trim());
  if (filters.courseId) query.set('course_id', filters.courseId);
  if (filters.moduleId) query.set('module_id', filters.moduleId);
  if (filters.batchId) query.set('batch_id', filters.batchId);
  if (filters.status) query.set('status', filters.status);
  query.set('page', String(filters.page));
  query.set('limit', String(filters.limit));

  const res = await apiRequest<ApiEnvelope<RecordingsResponse>>(`/api/recordings?${query.toString()}`, {
    cache: 'no-store',
  });
  return res.data;
}

export async function fetchRecordingByIdApi(id: number | string): Promise<RecordingItem> {
  const res = await apiRequest<ApiEnvelope<RecordingItem>>(`/api/recordings/${id}`, { cache: 'no-store' });
  return res.data;
}

export async function createRecordingApi(payload: RecordingPayload): Promise<RecordingItem> {
  const res = await apiRequest<ApiEnvelope<RecordingItem>>('/api/recordings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateRecordingApi(id: number | string, payload: RecordingPayload): Promise<RecordingItem> {
  const res = await apiRequest<ApiEnvelope<RecordingItem>>(`/api/recordings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteRecordingApi(id: number | string): Promise<void> {
  await apiRequest<ApiEnvelope<null>>(`/api/recordings/${id}`, { method: 'DELETE' });
}

export type RecordingOverviewModule = {
  module_id: number;
  module_name: string;
  module_order: number;
  status: 'ACTIVE' | 'INACTIVE';
  /** Set on a sub-module: the main module it sits under */
  parent_module_id?: number | null;
  recording_count: number;
  hidden_count: number;
};

export type RecordingOverviewCourse = {
  course_id: number;
  course_name: string;
  cover_image_key: string | null;
  recording_count: number;
  modules: RecordingOverviewModule[];
};

/** Every course with its modules and how many recordings each holds */
export async function fetchRecordingOverviewApi(): Promise<RecordingOverviewCourse[]> {
  const res = await apiRequest<ApiEnvelope<RecordingOverviewCourse[]>>('/api/recordings/overview', {
    cache: 'no-store',
  });
  return res.data || [];
}

/** The batch a recording is shown to, or a note that it has none yet */
export function recordingBatchLabel(rec: Pick<RecordingItem, 'batch_name'>): string {
  return rec.batch_name || 'No batch yet';
}

/** Every course in the database, for the course pickers */
export async function fetchCourseOptions(): Promise<CourseSummary[]> {
  const res = await apiRequest<ApiEnvelope<CourseSummary[]>>('/api/courses', { cache: 'no-store' });
  return res.data || [];
}
