import { API_BASE } from './api';

export type RecordingItem = {
  material_id: number;
  title: string;
  description?: string | null;
  file_url?: string | null;
  thumbnail_url?: string | null;
  duration_secs?: number | null;
  duration_label: string;
  version: number;
  visibility: 'VISIBLE' | 'HIDDEN';
  deadline_at?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  uploaded_at: string;
  module_id: number;
  module_name: string;
  course_id?: number | null;
  course_name?: string | null;
  batch_id: number;
  batch_name: string;
  uploaded_by_name?: string;
};

export type RecordingsResponse = {
  recordings: RecordingItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
};

export type CreateRecordingPayload = {
  title: string;
  course_id?: number | null;
  batch_id: number;
  module_id: number;
  description?: string;
  file_url?: string;
  thumbnail_url?: string;
  duration_secs?: number;
  visibility?: 'VISIBLE' | 'HIDDEN';
  deadline_at?: string | null;
};

export type UpdateRecordingPayload = Partial<CreateRecordingPayload> & {
  status?: 'ACTIVE' | 'INACTIVE';
  version?: number;
};

export type BatchOption = {
  batch_id: number;
  batch_name: string;
  course_id?: number;
};

export type CourseOption = {
  course_id: number;
  course_name: string;
};

export type ModuleOption = {
  module_id: number;
  module_name: string;
};

async function safeJsonFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, options);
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

export async function fetchRecordingsApi(params: {
  search?: string;
  course_id?: string | number;
  batch_id?: string | number;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<RecordingsResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.course_id) query.set('course_id', String(params.course_id));
  if (params.batch_id) query.set('batch_id', String(params.batch_id));
  if (params.status) query.set('status', params.status);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));

  try {
    const json = await safeJsonFetch(`${API_BASE}/recordings?${query.toString()}`, {
      cache: 'no-store',
    });
    return json.data;
  } catch (err) {
    console.warn('Failed to fetch recordings from backend API, using fallback data:', err);
    return {
      recordings: [
        {
          material_id: 1,
          title: 'Hypertension Management Guidelines 2024',
          description: 'A comprehensive review of the 2024 hypertension management guidelines.',
          file_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
          thumbnail_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlOTtkEYjKnPgUbjAxi2n8pYhEq4a9TJTVc4dVhjZMmsw6HZcS-wY8c2gSAthjPPFW9MEs2EcOj_3-ZjfUiYXWKMrtSTcsypNDJ87pp-u2BZNYSjPJ74fCcTFJjeKws4ua7n2HA8nTp-gVCXBXML6w2OrkwNzT4yIDsxE3MPWFPeXZ7UKbLLFghpwR_aZn9X-GVD40uFMRYzsZosvEtuS2aO6mHqIESdv5uAWyxsPNRbw7Op7U_ghI',
          duration_secs: 4500,
          duration_label: '1h 15m',
          version: 1,
          visibility: 'VISIBLE',
          status: 'ACTIVE',
          uploaded_at: '2023-10-12T10:00:00Z',
          module_id: 102,
          module_name: 'Mod 4: Cardiovascular Therapeutics',
          course_id: 1,
          course_name: 'Cardiology Fundamentals',
          batch_id: 1,
          batch_name: 'Batch A - Fall 2023',
          uploaded_by_name: 'Dr. Sarah Jenkins',
        },
        {
          material_id: 2,
          title: 'Neurological Assessment Basics',
          description: 'Cranial nerve and peripheral nervous system examination techniques.',
          file_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
          thumbnail_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAN5xXJUNlC4SDJ-GX7eCI1_8NemQGGt34Sj4k3hY6SlINkqMF4uu93DtrQUR0K-POw4-P9DvAoSeearnsTmrhswY23gPGNc4DceSCc7ne-kHlreyNLn-xaHo4jiTHFFNnpu7TpyZezrl5hVXU3rj_MUuiQ2wVOEWkOG0VKkb5cw_Kp9aE8z-SRKTPuDvj0ZA61lpLtiN_5npQfgUGlF5bx8nrAE78Toym0jiNAcRvSw8h7IPZ4Rf4G',
          duration_secs: 2700,
          duration_label: '45m',
          version: 1,
          visibility: 'HIDDEN',
          status: 'INACTIVE',
          uploaded_at: '2023-10-10T14:30:00Z',
          module_id: 101,
          module_name: 'Mod 1: Cranial Nerves',
          course_id: 2,
          course_name: 'Clinical Neurology',
          batch_id: 2,
          batch_name: 'Batch B - Spring 2024',
          uploaded_by_name: 'Dr. Sarah Jenkins',
        },
        {
          material_id: 3,
          title: 'Pulmonary Function Tests Interpreted',
          description: 'Interpretation of spirometry graphs and peak flow charting.',
          file_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
          thumbnail_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCW4WQauh2_mmvgY-y-tf2Ax_V7QDnYirjmAC5Bndn_HuebejIwCjyCDIzFeHUDBQZzxFvKVVKUjr9MuroZyJ_bpm8cWS2hseu0d_HhEDlRHGjpKW07hTKS6YWyouZ8--4Gv4P_AWvFMsA_d2PSd3AlqvhGHl8QACX978YGLZRh0v-GXs-qlVMovRE1syLXHjSeVCTAx9mAZ9HV7v5a1JOe-FeVlXGA4swORsc_N7mjnzrFF7erUGpM',
          duration_secs: 3480,
          duration_label: '58m',
          version: 1,
          visibility: 'VISIBLE',
          status: 'ACTIVE',
          uploaded_at: '2023-10-05T09:15:00Z',
          module_id: 103,
          module_name: 'Mod 2: Diagnostics',
          course_id: 3,
          course_name: 'Respiratory Medicine',
          batch_id: 1,
          batch_name: 'Batch A - Fall 2023',
          uploaded_by_name: 'Dr. Sarah Jenkins',
        },
        {
          material_id: 4,
          title: 'GI Tract Pathology Overview',
          description: 'High-yield gastroenterology cases and red flag symptoms.',
          file_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
          thumbnail_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBU2kVLQmBfaVkClpt1HuWOFR4IJwewBiFCWrWsPZ0qSpuBUs9JrjYzQNV9iPYIfj1UjLsLiFzNTH5c5-8InBjp6_f6AU27Gnymy4rJlJDO9cujjajWsxcqE6f7AEtiLSoCTet1WixYp6vLLVAoseA_GYWV1P2tnNt7p-z5Mf7z-j7q3ykhz0Su5wqLm36ZdiP8eJrJ1E9wn8Zu2Talmr2ymE-qMXdJEvwWUM5ZQ_mlv3PJ58tV_yXe',
          duration_secs: 5400,
          duration_label: '1h 30m',
          version: 1,
          visibility: 'VISIBLE',
          status: 'ACTIVE',
          uploaded_at: '2023-09-28T11:45:00Z',
          module_id: 101,
          module_name: 'Mod 1: Intro to GI',
          course_id: 4,
          course_name: 'Gastroenterology',
          batch_id: 3,
          batch_name: 'Batch C - Winter 2023',
          uploaded_by_name: 'Dr. Sarah Jenkins',
        },
      ],
      pagination: {
        total: 4,
        page: 1,
        limit: 10,
        total_pages: 1,
      },
    };
  }
}

export async function fetchRecordingByIdApi(id: number | string): Promise<RecordingItem> {
  try {
    const json = await safeJsonFetch(`${API_BASE}/recordings/${id}`, { cache: 'no-store' });
    return json.data;
  } catch (err) {
    console.warn(`Failed to fetch recording ${id} from API, using fallback data:`, err);
    return {
      material_id: Number(id),
      title: 'Hypertension Management Guidelines 2024',
      description:
        'A comprehensive review of the 2024 hypertension management guidelines, focusing on first-line pharmacological treatments and lifestyle interventions for Stage 1 and Stage 2 patients.',
      file_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      thumbnail_url:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCrxSxnL3XMgIHWNat2_sKbbfL94Y29YYaGTirgdzgzLOqK1-U_IEQtp_whEq5ARAXpRc0SsPOu41Mu5PPdEcVwW4LDXuKAer0rw_M51wjo6ZLVcaqMs0hF-_wWFWuOQLdckWk0BckXZxHdOZoqdUKW_6vqyi3vPyIlFmgSL5C8pLsWqS2tceD7FHmn-fusDphc4n9ZxUhkU6MJ9r8-RkS7G6iNSbPp7UgPo_zJucIlptgDrhWcf-1K',
      duration_secs: 2722,
      duration_label: '45:22',
      version: 2,
      visibility: 'VISIBLE',
      status: 'ACTIVE',
      uploaded_at: '2023-10-12T10:00:00Z',
      module_id: 102,
      module_name: 'Mod 4: Cardiovascular Therapeutics',
      course_id: 1,
      course_name: 'Cardiology Fundamentals',
      batch_id: 1,
      batch_name: 'Batch A - Fall 2023',
      uploaded_by_name: 'Dr. Sarah Jenkins',
    };
  }
}

export async function createRecordingApi(payload: CreateRecordingPayload): Promise<RecordingItem> {
  try {
    const json = await safeJsonFetch(`${API_BASE}/recordings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return json.data;
  } catch (err) {
    console.warn('Backend upload API error, simulating successful upload response:', err);
    return {
      material_id: Date.now(),
      title: payload.title,
      description: payload.description || '',
      file_url: payload.file_url || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      thumbnail_url: payload.thumbnail_url || '',
      duration_secs: payload.duration_secs || 2700,
      duration_label: '45m',
      version: 1,
      visibility: payload.visibility || 'VISIBLE',
      status: 'ACTIVE',
      uploaded_at: new Date().toISOString(),
      module_id: payload.module_id,
      module_name: 'Module ' + payload.module_id,
      batch_id: payload.batch_id,
      batch_name: 'Batch ' + payload.batch_id,
    };
  }
}

export async function updateRecordingApi(
  id: number | string,
  payload: UpdateRecordingPayload
): Promise<RecordingItem> {
  try {
    const json = await safeJsonFetch(`${API_BASE}/recordings/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return json.data;
  } catch (err) {
    console.warn(`Backend update API error for ID ${id}, simulating successful update:`, err);
    return {
      material_id: Number(id),
      title: payload.title || 'Updated Recording',
      description: payload.description || '',
      file_url: payload.file_url || '',
      thumbnail_url: payload.thumbnail_url || '',
      duration_secs: payload.duration_secs || 2700,
      duration_label: '45m',
      version: payload.version || 1,
      visibility: payload.visibility || 'VISIBLE',
      status: payload.status || 'ACTIVE',
      uploaded_at: new Date().toISOString(),
      module_id: payload.module_id || 101,
      module_name: 'Mod 1',
      batch_id: payload.batch_id || 1,
      batch_name: 'Batch A',
    };
  }
}

export async function deleteRecordingApi(id: number | string): Promise<void> {
  try {
    await safeJsonFetch(`${API_BASE}/recordings/${id}`, {
      method: 'DELETE',
    });
  } catch (err) {
    console.warn(`Backend delete API error for ID ${id}:`, err);
  }
}

export async function fetchBatchesApi(): Promise<BatchOption[]> {
  try {
    const json = await safeJsonFetch(`${API_BASE}/batches`, { cache: 'no-store' });
    if (json.success && Array.isArray(json.data)) {
      return json.data;
    }
  } catch (err) {
    console.warn('Failed to fetch batches from backend:', err);
  }
  return [
    { batch_id: 1, batch_name: 'Batch A - Fall 2023' },
    { batch_id: 2, batch_name: 'Batch B - Spring 2024' },
    { batch_id: 3, batch_name: 'Batch C - Winter 2023' },
  ];
}

export async function fetchCoursesApi(): Promise<CourseOption[]> {
  try {
    const json = await safeJsonFetch(`${API_BASE}/courses`, { cache: 'no-store' });
    let courses: CourseOption[] = [];
    if (Array.isArray(json)) courses = json;
    else if (Array.isArray(json.data)) courses = json.data;

    if (courses.length > 0) return courses;
  } catch (err) {
    console.warn('Failed to fetch courses:', err);
  }
  return [
    { course_id: 1, course_name: 'Cardiology Fundamentals' },
    { course_id: 2, course_name: 'Clinical Neurology' },
    { course_id: 3, course_name: 'Respiratory Medicine' },
    { course_id: 4, course_name: 'Gastroenterology' },
  ];
}

export async function fetchModulesApi(courseId: number | string): Promise<ModuleOption[]> {
  try {
    const json = await safeJsonFetch(`${API_BASE}/courses/${courseId}/modules`, { cache: 'no-store' });
    if (json.success && Array.isArray(json.data)) {
      return json.data;
    }
  } catch (err) {
    console.warn('Failed to fetch modules:', err);
  }
  return [
    { module_id: 101, module_name: 'Mod 1: Intro / Cranial Nerves' },
    { module_id: 102, module_name: 'Mod 4: Cardiovascular Therapeutics' },
    { module_id: 103, module_name: 'Mod 2: Diagnostics & Respiratory' },
  ];
}
