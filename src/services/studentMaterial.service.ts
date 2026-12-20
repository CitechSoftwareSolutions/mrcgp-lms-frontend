import {
  StudentMaterial,
  StudentMaterialFilters,
  StudentMaterialsResult,
} from "../types/studentMaterial.types";
import { apiRequest, API_ORIGIN } from "./api";
import { authFetch } from "../lib/auth-api";

interface StudentMaterialsApiResponse {
  success: boolean;
  message: string;
  data: StudentMaterial[];
  courses: StudentMaterialsResult["courses"];
  categories?: StudentMaterialsResult["categories"];
  pagination: StudentMaterialsResult["pagination"];
}

/**
 * Course materials the signed-in student may open.
 * Calls GET /api/students/materials
 */
export async function getMyMaterials(
  filters: StudentMaterialFilters = {}
): Promise<StudentMaterialsResult> {
  const params = new URLSearchParams();

  if (filters.page) params.append("page", filters.page.toString());
  if (filters.limit) params.append("limit", filters.limit.toString());
  if (filters.search) params.append("search", filters.search);
  if (filters.courseId) params.append("courseId", filters.courseId.toString());
  if (filters.batchId) params.append("batchId", filters.batchId.toString());
  if (filters.moduleId) params.append("moduleId", filters.moduleId.toString());
  if (filters.category) params.append("category", filters.category);
  if (filters.materialType) params.append("materialType", filters.materialType);

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await apiRequest<StudentMaterialsApiResponse>(
    `/api/students/materials${queryString}`
  );

  return {
    materials: response.data || [],
    courses: response.courses || [],
    categories: response.categories || [],
    pagination: response.pagination || {
      page: filters.page || 1,
      limit: filters.limit || 20,
      total: response.data ? response.data.length : 0,
      totalPages: 1,
    },
  };
}

/**
 * One material the signed-in student may open (with a written note's text).
 * Calls GET /api/students/materials/:materialId
 */
export async function getMyMaterial(materialId: number): Promise<StudentMaterial> {
  const response = await apiRequest<{ success: boolean; data: StudentMaterial }>(
    `/api/students/materials/${materialId}`
  );
  return response.data;
}

/**
 * Record that the student opened a material.
 * Calls POST /api/students/materials/:materialId/opened
 */
export async function markMaterialOpened(materialId: number): Promise<void> {
  await apiRequest<{ success: boolean }>(
    `/api/students/materials/${materialId}/opened`,
    { method: "POST", body: JSON.stringify({}) }
  );
}

/**
 * Absolute URL for a material's authorised download endpoint.
 *
 * Not usable as a plain link: the endpoint requires a Bearer token, which a
 * browser navigation cannot send. Use downloadMaterial instead.
 */
export function getMaterialDownloadUrl(downloadPath: string): string {
  return `${API_ORIGIN}${downloadPath}`;
}

/**
 * Ask the backend for a short-lived signed URL for a material.
 *
 * Sent over an authenticated fetch because the endpoint re-checks enrollment,
 * deadline, download permission and payment before it will issue anything.
 */
export async function getMaterialSignedUrl(downloadPath: string): Promise<string> {
  const response = await authFetch(`${API_ORIGIN}${downloadPath}?redirect=false`);

  if (!response.ok) {
    let message = "Could not open this material.";
    try {
      const body = await response.json();
      if (body && typeof body.message === "string") message = body.message;
    } catch {
      /* not JSON */
    }
    throw new Error(message);
  }

  const body = await response.json();
  const url = body?.data?.url;
  if (typeof url !== "string" || url === "") {
    throw new Error("Could not open this material.");
  }
  return url;
}

/**
 * Save a material to the student's device.
 *
 * The download URL is signed as an attachment, so pointing the current tab at
 * it starts a download and the LMS page stays where it is. No new tab is
 * opened: one opened with "noopener" cannot be controlled afterwards, which
 * used to leave a blank tab behind on every click.
 *
 * @param downloadPath the authorised path the API supplied for this material
 * @returns null on success, or a message to show the student
 */
export async function downloadMaterial(downloadPath: string): Promise<string | null> {
  try {
    const url = await getMaterialSignedUrl(downloadPath);
    window.location.assign(url);
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : "Could not download this material.";
  }
}

export interface MaterialViewInfo {
  url: string;
  materialType: "PDF" | "IMAGE";
  mimeType: string | null;
  fileName: string | null;
}

/**
 * A short-lived URL for reading a PDF or image in the LMS viewer.
 * Calls GET /api/students/materials/:materialId/view, which re-checks
 * enrollment, deadline and payment but not the download setting.
 */
export async function getMaterialViewInfo(viewPath: string): Promise<MaterialViewInfo> {
  const response = await authFetch(`${API_ORIGIN}${viewPath}`);

  let body: { message?: string; data?: MaterialViewInfo } | null = null;
  try {
    body = await response.json();
  } catch {
    /* not JSON */
  }

  if (!response.ok || !body?.data?.url) {
    throw new Error(body?.message || "Could not open this material.");
  }
  return body.data;
}
