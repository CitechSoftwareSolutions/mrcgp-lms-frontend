export type UnpaidType = "COURSE" | "MOCK_EXAM" | "WORKSHOP";

/** Someone who registered and has not paid. The amount is the institute's fee, without the LMS charge */
export interface UnpaidRegistration {
  type: UnpaidType;
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  title: string;
  /** e.g. "Online Group", for courses */
  option: string | null;
  amount: number;
  currencyCode: string;
  paymentStarted: boolean;
  paymentFailed: boolean;
  registeredAt: string;
  eventDate: string | null;
  lastReminderAt: string | null;
  reminderCount: number;
  /** Why they can no longer pay; null when a reminder can be sent */
  blockedReason: string | null;
}

export interface UnpaidList {
  items: UnpaidRegistration[];
  counts: Record<UnpaidType, number>;
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface ReminderResult {
  sent: boolean;
  /** The bank already had their payment, so they were confirmed instead */
  alreadyPaid: boolean;
  email?: string;
}
