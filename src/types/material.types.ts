/**
 * Material Management Types (LMS-MAT-07)
 * Strictly limited to PDF, DOCUMENT, LINK (VIDEO strictly excluded)
 */

export type MaterialType =
  | "SHORT_NOTE"
  | "NICE_SUMMARY"
  | "LECTURE_MATERIALS"
  | "RECORDINGS"
  | "PDF"
  | "DOCUMENT"
  | "LINK";
export type MaterialStatus = "ACTIVE" | "INACTIVE";
export type MaterialVisibility = "VISIBLE" | "HIDDEN";

export type MaterialSortField =
  | "uploadedAt"
  | "title"
  | "deadlineAt"
  | "version"
  | "materialType";

export type MaterialSortOrder = "asc" | "desc";

export interface MaterialModule {
  moduleId: number;
  moduleName: string;
  courseId: number;
}

export interface MaterialBatch {
  batchId: number;
  batchName: string;
  courseId: number;
}

export interface MaterialUploader {
  userId: number;
  fullName: string;
  email: string;
}

export interface Material {
  materialId: number;
  moduleId: number;
  batchId: number;
  materialType: MaterialType;
  title: string;
  fileUrl: string;
  durationSecs?: number | null;
  pageCount?: number | null;
  version?: string | null;
  visibility: MaterialVisibility;
  uploadedBy: number;
  uploadedAt: string;
  deadlineAt?: string | null;
  status: MaterialStatus;
  module?: MaterialModule;
  batch?: MaterialBatch;
  uploader?: MaterialUploader;
}

export interface MaterialPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface MaterialFilters {
  page?: number;
  limit?: number;
  search?: string;
  moduleId?: number;
  batchId?: number;
  materialType?: MaterialType;
  visibility?: MaterialVisibility;
  status?: MaterialStatus;
  uploadedBy?: number;
  uploadedFrom?: string;
  uploadedTo?: string;
  deadlineFrom?: string;
  deadlineTo?: string;
  sortBy?: MaterialSortField;
  sortOrder?: MaterialSortOrder;
}

export interface PaginatedMaterialsResult {
  data: Material[];
  pagination: MaterialPagination;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: MaterialPagination;
}

export interface CreateMaterialInput {
  moduleId: number;
  batchId: number;
  materialType: MaterialType;
  title: string;
  file?: File;
  fileUrl?: string; // For LINK type
  pageCount?: number;
  version?: string;
  visibility?: MaterialVisibility;
  deadlineAt?: string;
  status?: MaterialStatus;
}

export interface UpdateMaterialInput {
  title?: string;
  moduleId?: number;
  batchId?: number;
  materialType?: MaterialType;
  file?: File;
  fileUrl?: string;
  pageCount?: number;
  version?: string;
  visibility?: MaterialVisibility;
  deadlineAt?: string;
  status?: MaterialStatus;
}
