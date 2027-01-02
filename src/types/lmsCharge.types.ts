/** The LMS charge a candidate pays on top of the institute's fee */
export interface LmsCharge {
  /** US dollars */
  usd: number;
  /** Rupees per US dollar used for this price */
  rate: number;
  /** The charge in rupees */
  amount: number;
}

export interface CourseTier {
  /** Longest course this row covers; null on the last row, which covers everything longer */
  maxWeeks: number | null;
  chargeUsd: number;
}

export interface LmsChargeSettings {
  isEnabled: boolean;
  /** Null until the super admin sets one; nothing is charged before that */
  usdToLkrRate: number | null;
  /** True: the rate follows the daily market rate. False: it was typed in */
  autoRate: boolean;
  /** When an automatic rate last updated */
  rateUpdatedAt: string | null;
  eventChargeUsd: number;
  courseTiers: CourseTier[];
  updatedAt: string;
}

export type LmsChargeInput = Pick<LmsChargeSettings, "isEnabled" | "autoRate" | "usdToLkrRate" | "eventChargeUsd" | "courseTiers">;

export interface MarketRate {
  /** Rupees per US dollar */
  rate: number;
  date: string;
}

export type EarningKind = "COURSE" | "WORKSHOP" | "MOCK_EXAM";

export interface EarningTotal {
  count: number;
  usd: number;
  lkr: number;
}

export interface Earning {
  kind: EarningKind;
  /** ONLINE: the candidate paid the charge. STAFF: staff added the student, so the institute owes it */
  source: "ONLINE" | "STAFF";
  title: string;
  durationWeeks: number | null;
  reference: string;
  name: string;
  email: string;
  currencyCode: string;
  instituteAmount: number;
  chargeUsd: number;
  rate: number;
  chargeAmount: number;
  /** Null when staff added the student: nothing was paid online */
  totalPaid: number | null;
  /** When it was paid, or when staff added the student */
  paidAt: string;
  /** Staff additions only */
  chargeId?: number;
  addedBy?: string | null;
  stillEnrolled?: boolean;
  /** When the institute handed the charge over; null while it is owed */
  receivedAt?: string | null;
}

export interface LmsEarnings {
  total: EarningTotal;
  /** The part of the total for students added by staff */
  addedByStaff: EarningTotal;
  /** addedByStaff, split by whether the institute has handed it over */
  staffReceived: EarningTotal;
  staffOwed: EarningTotal;
  byKind: Record<EarningKind, EarningTotal>;
  registrations: Earning[];
}

export interface StaffAccount {
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: "SUPER_ADMIN" | "ADMIN" | "MANAGER";
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  staffPermissions: string[];
  /** They have not replaced their one-time password yet */
  mustChangePassword: boolean;
  createdAt: string;
}

export interface StaffAccountList {
  accounts: StaffAccount[];
  permissions: { key: string; label: string }[];
}

export interface StaffAccountInput {
  fullName?: string;
  email?: string;
  role?: "ADMIN" | "MANAGER";
  permissions?: string[];
  status?: "ACTIVE" | "INACTIVE";
}
