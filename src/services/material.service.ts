import {
  Material,
  MaterialFilters,
  PaginatedMaterialsResult,
  CreateMaterialInput,
  UpdateMaterialInput,
  ApiResponse,
} from "../types/material.types";
import { apiRequest } from "./api";

/**
 * Fetch paginated list of materials with optional backend filters
 * Calls GET /api/materials
 */
export async function getMaterials(
  filters: MaterialFilters = {}
): Promise<PaginatedMaterialsResult> {
  const params = new URLSearchParams();

  if (filters.page) params.append("page", filters.page.toString());
  if (filters.limit) params.append("limit", filters.limit.toString());
  if (filters.search) params.append("search", filters.search);
  if (filters.moduleId) params.append("moduleId", filters.moduleId.toString());
  if (filters.batchId) params.append("batchId", filters.batchId.toString());
  if (filters.materialType) params.append("materialType", filters.materialType);
  if (filters.visibility) params.append("visibility", filters.visibility);
  if (filters.status) params.append("status", filters.status);
  if (filters.uploadedBy) params.append("uploadedBy", filters.uploadedBy.toString());
  if (filters.uploadedFrom) params.append("uploadedFrom", filters.uploadedFrom);
  if (filters.uploadedTo) params.append("uploadedTo", filters.uploadedTo);
  if (filters.deadlineFrom) params.append("deadlineFrom", filters.deadlineFrom);
  if (filters.deadlineTo) params.append("deadlineTo", filters.deadlineTo);
  if (filters.sortBy) params.append("sortBy", filters.sortBy);
  if (filters.sortOrder) params.append("sortOrder", filters.sortOrder);

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await apiRequest<ApiResponse<Material[]>>(
    `/api/materials${queryString}`
  );

  return {
    data: response.data || [],
    pagination: response.pagination || {
      page: filters.page || 1,
      limit: filters.limit || 20,
      total: response.data ? response.data.length : 0,
      totalPages: 1,
    },
  };
}

/**
 * Fetch a single material by ID
 * Calls GET /api/materials/:materialId
 */
export async function getMaterialById(materialId: number): Promise<Material> {
  const response = await apiRequest<ApiResponse<Material>>(
    `/api/materials/${materialId}`
  );
  return response.data;
}

/**
 * Create a new material
 * Supports File upload (PDF / DOCUMENT) or URL (LINK)
 * Calls POST /api/materials
 */
export async function createMaterial(
  input: CreateMaterialInput
): Promise<Material> {
  const formData = new FormData();

  formData.append("moduleId", input.moduleId.toString());
  formData.append("batchId", input.batchId.toString());
  formData.append("materialType", input.materialType);
  formData.append("title", input.title);

  if (input.file) {
    formData.append("file", input.file);
  }
  if (input.fileUrl) {
    formData.append("fileUrl", input.fileUrl);
  }
  if (input.pageCount !== undefined && input.pageCount !== null) {
    formData.append("pageCount", input.pageCount.toString());
  }
  if (input.version) {
    formData.append("version", input.version);
  }
  if (input.visibility) {
    formData.append("visibility", input.visibility);
  }
  if (input.deadlineAt) {
    formData.append("deadlineAt", input.deadlineAt);
  }
  if (input.status) {
    formData.append("status", input.status);
  }

  const response = await apiRequest<ApiResponse<Material>>("/api/materials", {
    method: "POST",
    body: formData,
  });

  return response.data;
}

/**
 * Update an existing material
 * Calls PUT /api/materials/:materialId
 */
export async function updateMaterial(
  materialId: number,
  input: UpdateMaterialInput
): Promise<Material> {
  const formData = new FormData();

  if (input.title) formData.append("title", input.title);
  if (input.moduleId) formData.append("moduleId", input.moduleId.toString());
  if (input.batchId) formData.append("batchId", input.batchId.toString());
  if (input.materialType) formData.append("materialType", input.materialType);
  if (input.file) formData.append("file", input.file);
  if (input.fileUrl) formData.append("fileUrl", input.fileUrl);
  if (input.pageCount !== undefined && input.pageCount !== null) {
    formData.append("pageCount", input.pageCount.toString());
  }
  if (input.version) formData.append("version", input.version);
  if (input.visibility) formData.append("visibility", input.visibility);
  if (input.deadlineAt) formData.append("deadlineAt", input.deadlineAt);
  if (input.status) formData.append("status", input.status);

  const response = await apiRequest<ApiResponse<Material>>(
    `/api/materials/${materialId}`,
    {
      method: "PUT",
      body: formData,
    }
  );

  return response.data;
}

/**
 * Delete a material
 * Calls DELETE /api/materials/:materialId
 */
export async function deleteMaterial(materialId: number): Promise<void> {
  await apiRequest<ApiResponse<unknown>>(`/api/materials/${materialId}`, {
    method: "DELETE",
  });
}

/**
 * Build the backend download redirect URL for a material
 */
export function getMaterialDownloadUrl(materialId: number): string {
  const rawBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const cleanBase = rawBase.replace(/\/$/, "");
  const base = cleanBase.endsWith("/api") ? cleanBase : `${cleanBase}/api`;
  return `${base}/materials/${materialId}/download`;
}
