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
  /** Cloudflare R2 file URL or signed playback URL */
  file_url: string | null;
  file_name?: string | null;
  file_size_bytes?: number | null;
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
  batch_id: number;
  batch_name: string;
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
  batchId: string;
  status: string;
  page: number;
  limit: number;
};

export type RecordingPayload = {
  title?: string;
  description?: string;
  batch_id?: number;
  module_id?: number;
  /** A video file uploaded directly via drag & drop (up to 250MB) to Cloudflare R2 */
  file?: File | null;
  /** A Vimeo link or ID; the server keeps only the ID */
  vimeo_video_id?: string;
  thumbnail_url?: string | null;
  duration_secs?: number | null;
  visibility?: 'VISIBLE' | 'HIDDEN';
  deadline_at?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
};

type ApiEnvelope<T> = { success: boolean; message?: string; data: T };

function buildRecordingRequestBody(payload: RecordingPayload): FormData | string {
  if (payload.file) {
    const fd = new FormData();
    fd.append('file', payload.file);
    if (payload.title !== undefined) fd.append('title', payload.title);
    if (payload.description !== undefined && payload.description !== null) fd.append('description', payload.description);
    if (payload.batch_id !== undefined) fd.append('batch_id', String(payload.batch_id));
    if (payload.module_id !== undefined) fd.append('module_id', String(payload.module_id));
    if (payload.vimeo_video_id !== undefined && payload.vimeo_video_id !== null) fd.append('vimeo_video_id', payload.vimeo_video_id);
    if (payload.thumbnail_url !== undefined && payload.thumbnail_url !== null) fd.append('thumbnail_url', payload.thumbnail_url);
    if (payload.duration_secs !== undefined && payload.duration_secs !== null) fd.append('duration_secs', String(payload.duration_secs));
    if (payload.visibility !== undefined) fd.append('visibility', payload.visibility);
    if (payload.deadline_at !== undefined && payload.deadline_at !== null) fd.append('deadline_at', payload.deadline_at);
    if (payload.status !== undefined) fd.append('status', payload.status);
    return fd;
  }
  return JSON.stringify(payload);
}

export async function fetchRecordingsApi(filters: RecordingFilters): Promise<RecordingsResponse> {
  const query = new URLSearchParams();
  if (filters.search.trim()) query.set('search', filters.search.trim());
  if (filters.courseId) query.set('course_id', filters.courseId);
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
    body: buildRecordingRequestBody(payload),
  });
  return res.data;
}

export async function updateRecordingApi(id: number | string, payload: RecordingPayload): Promise<RecordingItem> {
  const res = await apiRequest<ApiEnvelope<RecordingItem>>(`/api/recordings/${id}`, {
    method: 'PUT',
    body: buildRecordingRequestBody(payload),
  });
  return res.data;
}

export async function deleteRecordingApi(id: number | string): Promise<void> {
  await apiRequest<ApiEnvelope<null>>(`/api/recordings/${id}`, { method: 'DELETE' });
}

/** Every course in the database, for the course pickers */
export async function fetchCourseOptions(): Promise<CourseSummary[]> {
  const res = await apiRequest<ApiEnvelope<CourseSummary[]>>('/api/courses', { cache: 'no-store' });
  return res.data || [];
}
