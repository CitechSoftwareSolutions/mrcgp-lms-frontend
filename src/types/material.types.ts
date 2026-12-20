/**
 * Material Management Types (LMS-MAT-07)
 *
 * A material has two independent axes:
 *   category     what it is academically (chosen first in the upload flow)
 *   materialType how it reaches the student
 *
 * VIDEO is absent on purpose: recordings are owned by the Recordings module.
 */

export type MaterialCategory =
  | "SHORT_NOTE"
  | "NICE_SUMMARY"
  | "LECTURE_MATERIAL"
  | "GUIDELINE"
  | "OTHER";

export type MaterialType = "PDF" | "DOCUMENT" | "IMAGE" | "LINK" | "TEXT";

export type MaterialStatus = "ACTIVE" | "INACTIVE";
export type MaterialVisibility = "VISIBLE" | "HIDDEN";

export type MaterialSortField =
  | "uploadedAt"
  | "title"
  | "deadlineAt"
  | "version"
  | "materialType"
  | "category"
  | "weekNumber";

export type MaterialSortOrder = "asc" | "desc";

/** Display order of the category picker. Mirrors the backend enum. */
export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  "SHORT_NOTE",
  "NICE_SUMMARY",
  "LECTURE_MATERIAL",
  "GUIDELINE",
  "OTHER",
];

export const MATERIAL_CATEGORY_LABELS: Record<MaterialCategory, string> = {
  SHORT_NOTE: "Short Note",
  NICE_SUMMARY: "NICE Summary",
  LECTURE_MATERIAL: "Lecture Material",
  GUIDELINE: "Guideline",
  OTHER: "Other",
};

export const MATERIAL_CATEGORY_DESCRIPTIONS: Record<MaterialCategory, string> = {
  SHORT_NOTE: "Condensed revision notes",
  NICE_SUMMARY: "NICE guideline summaries",
  LECTURE_MATERIAL: "Slides and handouts",
  GUIDELINE: "Full clinical guidelines",
  OTHER: "Anything else",
};

export const MATERIAL_TYPE_LABELS: Record<MaterialType, string> = {
  PDF: "PDF File",
  DOCUMENT: "Office Document",
  IMAGE: "Image",
  LINK: "External Link",
  TEXT: "Written Note",
};

export const MATERIAL_TYPE_DESCRIPTIONS: Record<MaterialType, string> = {
  PDF: "Upload a .pdf",
  DOCUMENT: "Word, Excel, PowerPoint, text",
  IMAGE: "PNG, JPG, WEBP, GIF",
  LINK: "Point students to a web page",
  TEXT: "Write or paste a formatted note — students read it as a page",
};

/**
 * Delivery formats offered per category. Kept in step with
 * CATEGORY_ALLOWED_TYPES in the backend material service.
 */
export const CATEGORY_ALLOWED_TYPES: Record<MaterialCategory, MaterialType[]> = {
  SHORT_NOTE: ["PDF", "DOCUMENT", "IMAGE", "LINK", "TEXT"],
  NICE_SUMMARY: ["PDF", "DOCUMENT", "IMAGE", "LINK", "TEXT"],
  LECTURE_MATERIAL: ["PDF", "DOCUMENT", "IMAGE", "LINK", "TEXT"],
  GUIDELINE: ["PDF", "DOCUMENT", "IMAGE", "LINK", "TEXT"],
  OTHER: ["PDF", "DOCUMENT", "IMAGE", "LINK", "TEXT"],
};

/** File picker `accept` attribute per file-backed type. */
export const MATERIAL_TYPE_ACCEPT: Partial<Record<MaterialType, string>> = {
  PDF: ".pdf",
  DOCUMENT: ".doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.rtf,.zip",
  IMAGE: ".png,.jpg,.jpeg,.webp,.gif,.bmp,.tiff",
};

/** Types whose content is an uploaded binary file. */
export function isFileBackedType(type: MaterialType): boolean {
  return type === "PDF" || type === "DOCUMENT" || type === "IMAGE";
}

export interface MaterialModule {
  moduleId: number;
  moduleName: string;
  courseId: number;
  /** Set on a sub-module: the main module it sits under */
  parentModuleId?: number | null;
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

/** The team a student belongs to in a course: format x delivery mode */
export type StudentTeam = "ONLINE_INDIVIDUAL" | "ONLINE_GROUP" | "PHYSICAL_INDIVIDUAL" | "PHYSICAL_GROUP";

export const STUDENT_TEAMS: StudentTeam[] = ["ONLINE_INDIVIDUAL", "ONLINE_GROUP", "PHYSICAL_INDIVIDUAL", "PHYSICAL_GROUP"];

export const STUDENT_TEAM_LABELS: Record<StudentTeam, string> = {
  ONLINE_INDIVIDUAL: "Online · Individual",
  ONLINE_GROUP: "Online · Group",
  PHYSICAL_INDIVIDUAL: "Physical · Individual",
  PHYSICAL_GROUP: "Physical · Group",
};

/**
 * How a material audience reads. [] (or every team) is everyone; the two
 * format pairs read as "All Online" / "All Physical".
 */
export function formatAudience(teams: StudentTeam[] | null | undefined): string {
  const list = teams ?? [];
  if (list.length === 0 || list.length === STUDENT_TEAMS.length) return "Everyone";
  const has = (t: StudentTeam) => list.includes(t);
  if (list.length === 2 && has("ONLINE_INDIVIDUAL") && has("ONLINE_GROUP")) return "All Online";
  if (list.length === 2 && has("PHYSICAL_INDIVIDUAL") && has("PHYSICAL_GROUP")) return "All Physical";
  return STUDENT_TEAMS.filter(has).map((t) => STUDENT_TEAM_LABELS[t]).join(", ");
}

export interface Material {
  materialId: number;
  moduleId: number;
  batchId: number | null;
  /** Teams in the batch (or course, when batchId is null) who may see it; empty means everyone */
  audienceTeams?: StudentTeam[];
  category: MaterialCategory;
  materialType: MaterialType;
  /** Week of the course this material belongs to; null when not filed to one. */
  weekNumber?: number | null;
  /** Shared by the copies one upload made for several batches. */
  copyGroupId?: string | null;
  /** Every batch the copies reach, when this is one of several copies. */
  copyBatches?: { batchId: number; batchName: string }[];
  title: string;
  description?: string | null;
  fileUrl: string;
  fileName?: string | null;
  fileSizeBytes?: number | null;
  mimeType?: string | null;
  textContent?: string | null;
  allowDownload: boolean;
  /** The LMS viewer draws the student's name and email over it */
  showWatermark?: boolean;
  durationSecs?: number | null;
  pageCount?: number | null;
  version?: number | null;
  visibility: MaterialVisibility;
  uploadedBy: number;
  uploadedAt: string;
  deadlineAt?: string | null;
  status: MaterialStatus;
  module?: MaterialModule;
  batch?: MaterialBatch | null;
  uploader?: MaterialUploader;
}

export interface MaterialPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** One module's materials at a glance (recordings excluded). */
export interface MaterialModuleSummary {
  total: number;
  /** Hidden from students by the admin */
  hidden: number;
  /** Students may not save a copy */
  noDownload: number;
  byCategory: Record<MaterialCategory, number>;
}

export interface MaterialOverviewModule {
  moduleId: number;
  moduleName: string;
  moduleOrder: number;
  status: "ACTIVE" | "INACTIVE";
  /** Set on a sub-module: the main module it sits under */
  parentModuleId?: number | null;
  summary: MaterialModuleSummary;
}

/** A course as the admin's materials screens show it. */
export interface MaterialOverviewCourse {
  courseId: number;
  courseName: string;
  coverImageKey: string | null;
  status: string;
  materialCount: number;
  modules: MaterialOverviewModule[];
}

export interface MaterialFilters {
  page?: number;
  limit?: number;
  search?: string;
  /** Resolved server-side through the material's batch relation. */
  courseId?: number;
  moduleId?: number;
  batchId?: number;
  /** A week number, or "none" for the materials filed under no week. */
  weekNumber?: number | "none";
  category?: MaterialCategory;
  materialType?: MaterialType;
  visibility?: MaterialVisibility;
  status?: MaterialStatus;
  allowDownload?: boolean;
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
  batchId?: number | null;
  /** Course-wide upload: one copy per listed batch (batchId is ignored when set); omit both for all current & future batches of the course */
  batchIds?: number[];
  /** Teams who may see it; omit or [] for everyone */
  audienceTeams?: StudentTeam[];
  category: MaterialCategory;
  materialType: MaterialType;
  /** Omit to leave the material unfiled from any particular week. */
  weekNumber?: number | null;
  title: string;
  description?: string;
  file?: File;
  /** LINK only */
  fileUrl?: string;
  /** TEXT only — rendered to a downloadable PDF by the backend */
  textContent?: string;
  allowDownload?: boolean;
  pageCount?: number;
  version?: number;
  visibility?: MaterialVisibility;
  deadlineAt?: string;
  status?: MaterialStatus;
}

export interface UpdateMaterialInput {
  /** [] makes it visible to everyone again */
  audienceTeams?: StudentTeam[];
  title?: string;
  description?: string;
  moduleId?: number;
  batchId?: number | null;
  category?: MaterialCategory;
  materialType?: MaterialType;
  /** null clears the week; omit to leave it unchanged. */
  weekNumber?: number | null;
  file?: File;
  fileUrl?: string;
  textContent?: string;
  allowDownload?: boolean;
  showWatermark?: boolean;
  pageCount?: number;
  version?: number;
  visibility?: MaterialVisibility;
  /** null clears the deadline; omit to leave it unchanged. */
  deadlineAt?: string | null;
  status?: MaterialStatus;
}

export interface BulkMaterialQueueItem {
  id: string;
  file?: File;
  title: string;
  fileUrl?: string;
  textContent?: string;
}

export interface CreateMaterialBulkInput {
  moduleId: number;
  batchId?: number | null;
  /** Course-wide upload: one copy per listed batch (batchId is ignored when set); omit both for all current & future batches of the course */
  batchIds?: number[];
  /** Teams who may see them; omit or [] for everyone */
  audienceTeams?: StudentTeam[];
  category: MaterialCategory;
  materialType: MaterialType;
  /** Applied to every item in the batch. */
  weekNumber?: number | null;
  description?: string;
  allowDownload?: boolean;
  visibility?: MaterialVisibility;
  deadlineAt?: string;
  status?: MaterialStatus;
  items: BulkMaterialQueueItem[];
}

/**
 * Where a material reaches, for the admin list: one batch, every batch of the
 * course, or all the batches one upload was copied to.
 */
export function formatMaterialBatches(material: Material): string {
  const copies = material.copyBatches || [];
  if (copies.length > 1) return `${copies.length} batches`;
  return material.batch?.batchName || (material.batchId ? `Batch #${material.batchId}` : "All Batches");
}

/** How a week reads in the UI. null is a material filed under no week. */
export function formatWeekLabel(weekNumber: number | null | undefined): string {
  return weekNumber === null || weekNumber === undefined
    ? "General"
    : `Week ${weekNumber}`;
}

/** Upper bound accepted by the backend, used to bound the week picker. */
export const MAX_WEEK_NUMBER = 104;
