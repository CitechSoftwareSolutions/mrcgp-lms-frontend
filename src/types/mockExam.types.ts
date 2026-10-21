import type { BookingPass } from "./eventPass.types";

/** Physical mock exams that candidates book a seat for (not question-bank mock exams) */

export type MockExamStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type MockExamBookingStatus = "PENDING" | "PAID" | "FAILED";
export type MockExamBookingSource = "WEBSITE" | "LMS";

/** What students and the public see */
export interface PublicMockExam {
  mockExamId: number;
  title: string;
  description: string | null;
  /** ISO date-time of the exam's start */
  examDate: string;
  venue: string;
  price: number;
  currencyCode: string;
  totalSlots: number;
  bookedSlots: number;
  availableSlots: number;
  /** Published, upcoming and not full */
  isBookable: boolean;
  /** Backend path (no origin) of the poster image, or null */
  posterUrl: string | null;
}

export interface AdminMockExam extends PublicMockExam {
  status: MockExamStatus;
  /** Admin override: a published exam stays listed and bookable after its date */
  keepPublicAfterDate: boolean;
  /** Shown first on the website and in its home slideshow */
  isFeatured: boolean;
  /** When it ends; empty means 3 hours after the start. Guests' session links stop working 30 minutes later */
  endsAt: string | null;
  /** Has a join link, so it is held online and website guests get a personal session link */
  isOnline: boolean;
  /** Link to join an online mock exam. Guests only get it through their personal session link */
  joinUrl: string | null;
  posterImageKey: string | null;
  createdAt: string;
  updatedAt: string;
  /** Only on the single-exam endpoint */
  bookingCounts?: Record<MockExamBookingStatus, number>;
}

export interface MockExamInput {
  title: string;
  description: string;
  examDate: string;
  venue: string;
  price: number;
  totalSlots: number;
  status?: MockExamStatus;
  keepPublicAfterDate?: boolean;
  isFeatured?: boolean;
  joinUrl?: string;
  /** Empty string clears it */
  endsAt?: string;
}

export interface AdminMockExamBooking {
  bookingId: number;
  reference: string;
  status: MockExamBookingStatus;
  source: MockExamBookingSource;
  studentId: number | null;
  studentCode: string | null;
  firstName: string;
  lastName: string | null;
  email: string;
  phone: string | null;
  amount: number;
  currencyCode: string;
  orderId: string | null;
  slotNumber: number | null;
  paidAt: string | null;
  emailSentAt: string | null;
  createdAt: string;
  pass: BookingPass;
}

/** A candidate's own booking */
export interface MockExamBooking {
  reference: string;
  status: MockExamBookingStatus;
  source: MockExamBookingSource;
  firstName: string;
  lastName: string | null;
  email: string;
  phone: string | null;
  amount: number;
  currencyCode: string;
  slotNumber: number | null;
  paidAt: string | null;
  createdAt: string;
  /** Link to join an online mock exam; present only once the seat is paid, for an LMS student */
  joinUrl?: string | null;
  exam?: PublicMockExam;
}

export interface BookingFormInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface CheckoutSession {
  sessionId: string;
  checkoutScriptUrl: string;
  booking: MockExamBooking;
}
