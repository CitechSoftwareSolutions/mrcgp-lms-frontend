export type CourseStatus = "ACTIVE" | "INACTIVE" | "DRAFT";

export type DeliveryMode = "INDIVIDUAL" | "GROUP";

/** Where a course is attended. Each format carries its own Individual/Group prices. */
export type CourseFormat = "ONLINE" | "PHYSICAL";

export type CoursePaymentType = "FULL_PAYMENT" | "TWO_INSTALLMENTS" | "MONTHLY";

export type CourseSessionStatus = "SCHEDULED" | "RESCHEDULED" | "CANCELLED" | "COMPLETED";

export type ExamType = "MIDTERM" | "FINAL" | "QUIZ" | "MOCK";

export interface CourseDeliveryOption {
  deliveryOptionId?: number;
  courseId?: number;
  /** Absent on responses from before formats existed; treat as ONLINE */
  format?: CourseFormat;
  mode: DeliveryMode;
  price: number | string;
  isActive?: boolean;
}

/** A delivery option as sent to the API */
export interface DeliveryOptionInput {
  format: CourseFormat;
  mode: DeliveryMode;
  price: number;
  isActive?: boolean;
}

export interface CoursePaymentOption {
  paymentOptionId?: number;
  courseId?: number;
  paymentType: CoursePaymentType;
  isEnabled?: boolean;
}

export interface CourseSession {
  sessionId: number;
  batchId: number;
  sessionNumber: number;
  title: string | null;
  scheduledStartAt: string;
  scheduledEndAt: string;
  timezone: string;
  liveUrl: string | null;
  status: CourseSessionStatus;
  originalStartAt: string | null;
  originalEndAt: string | null;
  rescheduleReason: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExamItem {
  examId: number;
  batchId: number;
  title: string;
  examType: ExamType;
  startAt: string;
  endAt: string;
  durationMins?: number;
  totalMarks?: number;
  passMarks?: number;
  status?: string;
}

export interface BatchItem {
  batchId: number;
  batchName: string;
  batchType: "CORE_THEORY" | "RAPID_REVISION" | null;
  capacity: number;
  accessStatus?: "OPEN" | "CLOSED";
  status: "ACTIVE" | "INACTIVE" | "COMPLETED";
  startDate: string | null;
  endDate: string | null;
  courseSessions?: CourseSession[];
  exams?: ExamItem[];
}

export interface CourseModule {
  moduleId: number;
  courseId: number;
  moduleName: string;
  moduleOrder: number;
  description?: string | null;
  status: "ACTIVE" | "INACTIVE";
  bannerImageUrl?: string | null;
  curriculumText?: string | null;
  curriculumPdfUrl?: string | null;
}

export interface CreateModuleInput {
  moduleName: string;
  description?: string | null;
  status?: "ACTIVE" | "INACTIVE";
  curriculumText?: string | null;
}

export interface UpdateModuleInput {
  moduleName?: string;
  description?: string | null;
  status?: "ACTIVE" | "INACTIVE";
  curriculumText?: string | null;
}

export interface Course {
  courseId: number;
  courseName: string;
  description: string | null;
  price: number | string;
  durationWeeks: number;
  status: CourseStatus;
  currencyCode?: string | null;
  /** Free courses have no prices or payment plans and are listed on the public free-courses page */
  isFree?: boolean;
  /** R2 key of the cover image; build its URL with getCourseCoverUrl */
  coverImageKey?: string | null;
  /** Where the physical classes are held; only set while the course offers the PHYSICAL format */
  physicalVenue?: string | null;
  /** Present on an update response when the venue changed and students were (or could not be) told */
  venueNotification?: VenueChangeNotification;
  createdAt: string;
  deliveryOptions?: CourseDeliveryOption[];
  paymentOptions?: CoursePaymentOption[];
  batches?: BatchItem[];
  modules?: CourseModule[];
  // Compatibility aliases
  course_id?: number;
  course_name?: string;
}

export interface CourseFilters {
  search?: string;
  status?: CourseStatus | "";
  minPrice?: number | string;
  maxPrice?: number | string;
  minDurationWeeks?: number | string;
  maxDurationWeeks?: number | string;
  sortBy?: "createdAt" | "courseName" | "price" | "durationWeeks";
  sortOrder?: "asc" | "desc";
}

export interface CreateCourseInput {
  courseName: string;
  description?: string | null;
  price?: number;
  durationWeeks: number;
  status?: CourseStatus;
  currencyCode?: string | null;
  isFree?: boolean;
  physicalVenue?: string | null;
  deliveryOptions?: DeliveryOptionInput[];
  paymentOptions?: Array<{ paymentType: CoursePaymentType; isEnabled?: boolean } | CoursePaymentType>;
  initialBatch?: {
    batchName: string;
    batchType: "CORE_THEORY" | "RAPID_REVISION";
    capacity?: number;
    accessStatus?: "OPEN" | "CLOSED";
    status?: "ACTIVE" | "INACTIVE";
    startDate?: string;
    endDate?: string;
    sessions?: Array<{
      sessionNumber: number;
      title: string;
      scheduledStartAt: string;
      scheduledEndAt: string;
      timezone?: string;
      liveUrl?: string | null;
    }>;
    exams?: Array<{
      title: string;
      examType: ExamType;
      startAt: string;
      endAt: string;
      totalMarks?: number;
      passMarks?: number;
    }>;
  };
  modules?: Array<{
    moduleName: string;
    description?: string | null;
    curriculumText?: string | null;
    status?: "ACTIVE" | "INACTIVE";
  }>;
}

export interface UpdateCourseInput {
  courseName?: string;
  description?: string | null;
  price?: number;
  durationWeeks?: number;
  status?: CourseStatus;
  currencyCode?: string | null;
  isFree?: boolean;
  physicalVenue?: string | null;
  deliveryOptions?: DeliveryOptionInput[];
  paymentOptions?: Array<{ paymentType: CoursePaymentType; isEnabled?: boolean } | CoursePaymentType>;
}

/** Outcome of the automatic notification sent when a physical venue changes */
export interface VenueChangeNotification {
  notified: boolean;
  recipientCount: number;
  notificationId?: number;
  /** Set when the venue was saved but students could not be told */
  error?: string;
}

/** Cover image changes made alongside a create or update */
export interface CourseCoverChange {
  /** New image to upload */
  file?: File | null;
  /** Remove the current image (ignored when a file is given) */
  remove?: boolean;
}

/** Copyable share details of a free course */
export interface FreeCourseShare {
  courseId: number;
  courseName: string;
  isPubliclyListed: boolean;
  shareLink: string;
  shareMessage: string;
}

export interface FreeCourseNotifyResult {
  notified: boolean;
  notificationId?: number;
  recipientCount: number;
  shareLink: string;
  shareMessage: string;
}

/** A free course as shown on the public, no-login page */
export interface PublicFreeCourse {
  courseId: number;
  courseName: string;
  description: string | null;
  durationWeeks: number;
  coverImageKey: string | null;
  createdAt: string;
  modules: Array<{
    moduleId: number;
    moduleName: string;
    moduleOrder: number;
    description: string | null;
    curriculumText: string | null;
  }>;
  upcomingSessions: Array<{
    sessionId: number;
    sessionNumber: number;
    title: string | null;
    scheduledStartAt: string;
    scheduledEndAt: string;
    timezone: string;
    liveUrl: string | null;
    status: CourseSessionStatus;
    batchName: string;
  }>;
}

export interface GenerateScheduleInput {
  startDate: string;
  academicWeeks: number;
  recurringDays: number[];
  startTime: string;
  endTime: string;
  timezone?: string;
  liveUrl?: string;
}

export interface RescheduleSessionInput {
  scheduledStartAt: string;
  scheduledEndAt: string;
  rescheduleReason?: string;
}

export interface UpdateSessionInput {
  title?: string;
  liveUrl?: string | null;
}

export interface CreateExamInput {
  title: string;
  examType: ExamType;
  startAt: string;
  endAt: string;
  totalMarks: number;
  passMarks: number;
  durationMins?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
