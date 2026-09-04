import {
  Batch,
  BatchFilters,
  CreateBatchInput,
  AssignStudentInput,
  EnrollmentResult,
  CourseSummary,
  ApiResponse,
} from "../types/batch.types";
import { apiRequest } from "./api";

/**
 * Fetch list of batches with optional backend query filters
 * Calls GET /api/batches
 */
export async function getBatches(filters: BatchFilters = {}): Promise<Batch[]> {
  const params = new URLSearchParams();
  if (filters.search) params.append("search", filters.search);
  if (filters.courseId) params.append("courseId", filters.courseId.toString());
  if (filters.batchType) params.append("batchType", filters.batchType);
  if (filters.status) params.append("status", filters.status);
  if (filters.accessStatus) params.append("accessStatus", filters.accessStatus);
  if (filters.minCapacity) params.append("minCapacity", filters.minCapacity.toString());
  if (filters.maxCapacity) params.append("maxCapacity", filters.maxCapacity.toString());
  if (filters.startDateFrom) params.append("startDateFrom", filters.startDateFrom);
  if (filters.startDateTo) params.append("startDateTo", filters.startDateTo);
  if (filters.sortBy) params.append("sortBy", filters.sortBy);
  if (filters.sortOrder) params.append("sortOrder", filters.sortOrder);

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await apiRequest<ApiResponse<Batch[]>>(`/api/batches${queryString}`);
  return response.data || [];
}

/**
 * Fetch a single batch by ID
 * Calls GET /api/batches/:batchId
 */
export async function getBatchById(batchId: number): Promise<Batch> {
  const response = await apiRequest<ApiResponse<Batch>>(`/api/batches/${batchId}`);
  return response.data;
}

/**
 * Create a new batch
 * Calls POST /api/batches
 */
export async function createBatch(input: CreateBatchInput): Promise<Batch> {
  const response = await apiRequest<ApiResponse<Batch>>("/api/batches", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}

/**
 * Assign a student to a batch
 * Calls POST /api/batches/:batchId/students
 */
export async function assignStudentToBatch(
  batchId: number,
  input: AssignStudentInput
): Promise<EnrollmentResult> {
  const response = await apiRequest<ApiResponse<EnrollmentResult>>(
    `/api/batches/${batchId}/students`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return response.data;
}

/**
 * Delete a batch by ID
 * Calls DELETE /api/batches/:batchId
 */
export async function deleteBatch(batchId: number): Promise<Batch> {
  const response = await apiRequest<ApiResponse<Batch>>(`/api/batches/${batchId}`, {
    method: "DELETE",
  });
  return response.data;
}

/**
 * Fetch available courses for dropdown filter and creation
 * Calls GET /api/courses
 */
export async function getCourses(): Promise<CourseSummary[]> {
  try {
    const response = await apiRequest<ApiResponse<CourseSummary[]>>("/api/courses");
    return response.data || [];
  } catch (error) {
    console.error("Failed to load courses:", error);
    return [];
  }
}
