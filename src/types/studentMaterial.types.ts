/**
 * Course materials as a student sees them.
 *
 * Read-only. A managed file is never given as a storage URL: the server
 * supplies a downloadPath that enforces enrollment, deadline, download
 * permission and payment status before redirecting.
 */

import {
  MaterialCategory,
  MATERIAL_CATEGORIES,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_CATEGORY_DESCRIPTIONS,
} from "./material.types";

export type StudentMaterialType = "PDF" | "DOCUMENT" | "IMAGE" | "LINK" | "TEXT";

/**
 * The category axis is the administrator's, re-exported rather than restated.
 *
 * A student has to see a material filed exactly as it was filed, so the values,
 * their order and their wording all come from one place: a category added on
 * the admin side shows up here without a second edit.
 */
export type StudentMaterialCategory = MaterialCategory;

export const STUDENT_MATERIAL_CATEGORIES: StudentMaterialCategory[] = MATERIAL_CATEGORIES;

export const STUDENT_MATERIAL_CATEGORY_LABELS: Record<StudentMaterialCategory, string> =
  MATERIAL_CATEGORY_LABELS;

export const STUDENT_MATERIAL_CATEGORY_DESCRIPTIONS: Record<StudentMaterialCategory, string> =
  MATERIAL_CATEGORY_DESCRIPTIONS;

export const STUDENT_MATERIAL_TYPE_LABELS: Record<StudentMaterialType, string> = {
  PDF: "PDF",
  DOCUMENT: "Document",
  IMAGE: "Image",
  LINK: "Link",
  TEXT: "Note",
};

export interface StudentMaterial {
  materialId: number;
  title: string;
  description: string | null;
  category: StudentMaterialCategory;
  materialType: StudentMaterialType;
  /** Week of the course, or null for a material filed under no week. */
  weekNumber: number | null;
  fileName: string | null;
  fileSizeBytes: number | null;
  mimeType: string | null;
  pageCount: number | null;
  uploadedAt: string;
  deadlineAt: string | null;
  /** False when the admin disabled downloads or a payment is overdue. */
  allowDownload: boolean;
  /** False when the admin turned the viewer's watermark off */
  showWatermark?: boolean;
  /** Body text for TEXT materials, so they read without a download. */
  textContent: string | null;
  /** Populated for LINK only. */
  externalUrl: string | null;
  /** Authorised backend path for managed files; null when not downloadable. */
  downloadPath: string | null;
  /**
   * Authorised path for reading a PDF or image on screen in the LMS viewer.
   * Offered even when downloading is switched off; null for other formats and
   * while a payment is outstanding.
   */
  viewPath: string | null;
  isPaymentLocked: boolean;
  module: { moduleId: number; moduleName: string; moduleOrder: number } | null;
  course: { courseId: number; courseName: string } | null;
  batch: { batchId: number; batchName: string } | null;
  isCompleted: boolean;
  lastPage: number | null;
}

/** One module of a course, as the student's module cards show it. */
export interface StudentMaterialModule {
  moduleId: number;
  moduleName: string;
  moduleOrder: number;
  description: string | null;
  /** Set on a sub-module: the main module it sits under */
  parentModuleId?: number | null;
  /** Visible materials in this module; 0 shows as "No materials yet". */
  materialCount: number;
}

/** A course the student is enrolled in, used for the course picker. */
export interface StudentMaterialCourse {
  courseId: number;
  courseName: string;
  /** The course's advertised length in weeks. */
  durationWeeks: number | null;
  /** R2 key of the course cover; build its URL with getCourseCoverUrl */
  coverImageKey?: string | null;
  /** Visible materials across every batch of this course the student is in. */
  materialCount: number;
  batches: { batchId: number; batchName: string }[];
  /** The course's active modules, in the admin's order (empty ones included). */
  modules: StudentMaterialModule[];
}

export interface StudentMaterialFilters {
  page?: number;
  limit?: number;
  search?: string;
  courseId?: number;
  batchId?: number;
  moduleId?: number;
  category?: StudentMaterialCategory;
  materialType?: StudentMaterialType;
}

export interface StudentMaterialPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface StudentMaterialsResult {
  materials: StudentMaterial[];
  courses: StudentMaterialCourse[];
  /** The categories the open course or module holds, in the fixed order. */
  categories: StudentMaterialCategory[];
  pagination: StudentMaterialPagination;
}
