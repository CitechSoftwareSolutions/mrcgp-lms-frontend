import {
  StudentMaterial,
  StudentMaterialFilters,
  StudentMaterialsResult,
} from "../types/studentMaterial.types";
import { apiRequest, API_ORIGIN } from "./api";

interface StudentMaterialsApiResponse {
  success: boolean;
  message: string;
  data: StudentMaterial[];
  courses: StudentMaterialsResult["courses"];
  weeks: StudentMaterialsResult["weeks"];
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
  if (filters.weekNumber !== undefined) {
    params.append("weekNumber", String(filters.weekNumber));
  }
  if (filters.category) params.append("category", filters.category);
  if (filters.materialType) params.append("materialType", filters.materialType);

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await apiRequest<StudentMaterialsApiResponse>(
    `/api/students/materials${queryString}`
  );

  return {
    materials: response.data || [],
    courses: response.courses || [],
    weeks: response.weeks || [],
    pagination: response.pagination || {
      page: filters.page || 1,
      limit: filters.limit || 20,
      total: response.data ? response.data.length : 0,
      totalPages: 1,
    },
  };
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
 * Absolute URL for a material's authorised download.
 *
 * The backend answers with a 302 to a short-lived signed URL after re-checking
 * enrollment, deadline, download permission and payment status, so this link
 * must not be cached or shared.
 */
export function getMaterialDownloadUrl(downloadPath: string): string {
  return `${API_ORIGIN}${downloadPath}`;
}
