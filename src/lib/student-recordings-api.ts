import { API_BASE } from './api';
import { authStorage } from './auth-api';

export type StudentRecordingItem = {
  material_id: number;
  title: string;
  description?: string | null;
  file_url?: string | null;
  thumbnail_url?: string | null;
  duration_secs: number;
  duration_label: string;
  module_id: number;
  module_name: string;
  course_name: string;
  category: string;
  watched_pct: number;
  watched_secs: number;
  is_completed: boolean;
  is_locked: boolean;
};

export type StudentRecordingsResponse = {
  student_name: string;
  student_code: string;
  student_id?: string | number;
  phone_number?: string;
  recordings: StudentRecordingItem[];
};

export type SinglePlayerResponse = {
  recording: {
    material_id: number;
    title: string;
    description?: string | null;
    file_url: string;
    thumbnail_url?: string | null;
    duration_secs: number;
    module_id: number;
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
  const headers = new Headers(options?.headers || {});
  const token = authStorage.getAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(url, { ...options, headers });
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

  try {
    const json = await safeJsonFetch(`${API_BASE}/student-portal/recordings?${query.toString()}`, {
      cache: 'no-store',
    });
    return json.data;
  } catch (err) {
    console.warn('Backend student recordings error, using fallback dataset:', err);
    return {
      student_name: 'Nethmi Perera',
      student_code: '2026-MED-042',
      recordings: [
        {
          material_id: 1,
          title: 'Hypertension Assessment and Management in Primary Care',
          description: 'Review clinical presentations and comprehensive cardiovascular medical lectures.',
          file_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
          thumbnail_url:
            'https://lh3.googleusercontent.com/aida-public/AB6AXuDihmQaUPePgCcCvbWX-YwQ7sDM9jjIMnHvTnWUE-cG4xN7uiey4zBnvkFccfpcq7ifUDUmV_wtp9jywikeuzKkjlvyIvn2vicAyX1dGPXVnkD7jQXIRSacEht6nxx_ZjEFcY8M4Xk_ak7hWpj_B4kNfkkkCItQC0ZDb4DPHRXv8POkcoF2nrQkykH2j4WzMC2gKIyIiIbFr4y9nA5lPZQ6nbIj-pZay5OYukqD7E-y3Q8St6mjF4C6',
          duration_secs: 2720,
          duration_label: '45:20',
          module_id: 102,
          module_name: 'Module 04',
          course_name: 'Cardiovascular Medicine',
          category: 'Cardiovascular',
          watched_pct: 60,
          watched_secs: 1632,
          is_completed: false,
          is_locked: false,
        },
        {
          material_id: 2,
          title: 'Ischemic Heart Disease: Clinical Pathways',
          description: 'Step-by-step diagnostic and treatment algorithms for ischemic heart disease.',
          file_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
          thumbnail_url:
            'https://lh3.googleusercontent.com/aida-public/AB6AXuBR-B3xn2iEznLfGsiF1bu4HSnfaWiRAHYbazJDAPXF2PMB1YXUyIkQW0mpOrtnzXDHv8khUqeGRaKprRKY2Qz57fJexcy1rSe8ImYPZ3usgXAve7OoB49zCL5_HDrsN-no1gikpGJkD8m50MwB-HNY9kFass0X0syrIG2EDcXuX3r9Gg9D98dtSoJQf0u818gtfzYmUYZiAXfKjDrmwqbHg1csZI9c2O4x0u8ObtbXA6cFvgF4Yksd',
          duration_secs: 3135,
          duration_label: '52:15',
          module_id: 102,
          module_name: 'Module 04',
          course_name: 'Cardiovascular Medicine',
          category: 'Cardiovascular',
          watched_pct: 0,
          watched_secs: 0,
          is_completed: false,
          is_locked: false,
        },
        {
          material_id: 3,
          title: 'Heart Failure: Diagnostic Criteria and Pharmacology',
          description: 'Comprehensive guidelines on HF diagnostic criteria, biomarkers, and drug therapies.',
          file_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
          thumbnail_url:
            'https://lh3.googleusercontent.com/aida-public/AB6AXuAcpjxcUWNLgtt2N4_IGQeRhlE9yU2EIBpm8rJP1_sdlQItiQqWT4W318PooSXUYiBCAOxQy4V9ToVGFuyDy6UjE0w1OFMAFxF-ZDoW1nc_TwSqKotvIxDNdZlQtvIhiIo-r3n9FZYNGJ2tPdEt0oJr8TH2tGlSPSG06iCUfwBNOpHfKnolWnp4mm5kot0icsnTYsluzq_8zNEgOVv1pOqE-qbKyFI6jl-3MIKn3rbrKExzqGdipQiF',
          duration_secs: 2490,
          duration_label: '41:30',
          module_id: 102,
          module_name: 'Module 04',
          course_name: 'Cardiovascular Medicine',
          category: 'Cardiovascular',
          watched_pct: 0,
          watched_secs: 0,
          is_completed: false,
          is_locked: true,
        },
      ],
    };
  }
}

export async function fetchStudentRecordingByIdApi(
  id: number | string,
  studentId?: number
): Promise<SinglePlayerResponse> {
  const query = new URLSearchParams();
  if (studentId) query.set('student_id', String(studentId));

  try {
    const json = await safeJsonFetch(`${API_BASE}/student-portal/recordings/${id}?${query.toString()}`, {
      cache: 'no-store',
    });
    return json.data;
  } catch (err) {
    console.warn(`Backend student player error for ID ${id}, using fallback data:`, err);
    return {
      recording: {
        material_id: Number(id),
        title: 'Hypertension Assessment and Management',
        description: 'Comprehensive clinical lecture covering Stage 1 and Stage 2 hypertension treatment protocols.',
        file_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        thumbnail_url:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuBdO75GHquppEC4Ys4wIbYc0xSkCRkVaZrqoOyrIX6JJNFRDVuSjyA-hda-QiZB5CN3sdIqP6sDJgOg_TWGO2lBYbSLXJZWMC-N50h3kYjhwWjuUPAiIBUsBfBLvpA4yqaiaIh7J_L9HNsZQ-ZtHyfctotoCr3uj7qxda1gjV6tu4kacHy0SWfYtTfUzWWsZ8PvwvSXahNj1DZrBHDjdV7--bRyEGozJ_voxOxRcCJ-6KfxT-bJcmuy',
        duration_secs: 2700,
        module_id: 102,
        module_name: 'Module 04: Cardiovascular Medicine',
        course_name: 'Cardiovascular Medicine',
        watched_secs: 862,
        is_completed: false,
      },
      watermark: {
        student_name: 'Nethmi Perera',
        student_code: '2026-MED-042',
        student_id: '2026-MED-042',
        phone_number: '+44 7700 900077',
      },
      module_sidebar: {
        recordings: [
          {
            material_id: 1,
            title: 'Ischemic Heart Disease: Clinical Pathways',
            thumbnail_url:
              'https://lh3.googleusercontent.com/aida-public/AB6AXuCI485mo4TFEg5OWz7WUhqgCaoCUOoe_-2Ss-zlghmvM99suUWlVIObv_JoENY77HmQLQU4-z5SYAJvloq3iYG4v3oPi_5QjRsxyEACxiSYN-qdn32QZDITrDFT-lv_QEWWbuphPn9asFth1XZD1KNXWeR58u24KF4-S_RSJXMaI9tz-kbualSQtLl_SZDSyI9wxE12NuOiBl0ag_hAyJGQtC4kct_Se3cnYX_dBMxW6JXa9ZRXJHW-',
            duration_label: '22:15',
            is_completed: true,
            is_active: Number(id) === 1,
          },
          {
            material_id: 2,
            title: 'Heart Failure: Diagnostic Criteria',
            thumbnail_url:
              'https://lh3.googleusercontent.com/aida-public/AB6AXuCS7uBpg5gJEMGju7uilZckcEtvY8hU0Jmml01grJfDr0Z5fk3P0D7M1SKIwwtOE0RqobXF8Y6rOJ5QH9HdNbjbuHNVaTNBoZyCgJeNnf5Xze06vK_8_uZfeQ5gSqmiiLpzxol037i-ReljNvNx_GPsyCeF4aJkLQYeA2gz0ol8cZCTnseg8J3AAhL-Mt8-_In76Fh4Xse1nTtr49g2bHVubxe0J505Xaik2CUFhYB6T-pFzBlht2ap',
            duration_label: '34:50',
            is_completed: false,
            is_active: Number(id) === 2,
          },
          {
            material_id: 3,
            title: 'Valvular Heart Disease Overview',
            thumbnail_url:
              'https://lh3.googleusercontent.com/aida-public/AB6AXuAJYMmQbj5BdvtJEGJaWHM86JpOQctWTLp5jlhyRb633h7hScZVCGlU5PSCQH-UejtEgGL1G5nLcPbkN6eNDMaQo-Jow-xMxyrAH6NAuDWYjw_qWPi8VHLCNZwd1hcBc4Tdu8fK4fPbNaGhSRID9NmU8gpQbZTUdEymgAV5cBTCSzWud6KTfuBFb-xKqvlz_owHNxA9rj8hkmKSdRmvpwiN_PVxkBPsRYuLDCEH-X-eJ7zdm_bZhVP3',
            duration_label: '41:10',
            is_completed: false,
            is_active: Number(id) === 3,
          },
        ],
        total_count: 8,
        completed_count: 3,
        progress_pct: 37.5,
      },
    };
  }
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
