import { apiRequest } from "./api";
import type { LmsChargeInput, LmsChargeSettings, LmsEarnings, MarketRate, StaffAccount, StaffAccountInput, StaffAccountList } from "@/types/lmsCharge.types";

/** Super admin only: the API refuses every other account */

async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await apiRequest<{ data: T }>(`/super-admin${path}`, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return res.data;
}

export const getLmsCharge = () => call<LmsChargeSettings | null>("/lms-charge");
export const saveLmsCharge = (settings: LmsChargeInput) => call<LmsChargeSettings>("/lms-charge", "PUT", settings);

export const getMarketRate = () => call<MarketRate>("/exchange-rate");

export function getLmsEarnings(startDate: string, endDate: string) {
  const query = new URLSearchParams({ ...(startDate && { startDate }), ...(endDate && { endDate }) }).toString();
  return call<LmsEarnings>(`/lms-earnings${query ? `?${query}` : ""}`);
}

/** Mark charges for students added by staff as received from the institute, or not */
export const setStaffChargesReceived = (chargeIds: number[], received: boolean) =>
  call<{ updated: number }>("/lms-earnings/staff/received", "PUT", { chargeIds, received });

/** Cancel the charge for a student staff added by mistake */
export const cancelStaffCharge = (chargeId: number) => call<{ chargeId: number }>(`/lms-earnings/staff/${chargeId}`, "DELETE");

export const getStaffAccounts = () => call<StaffAccountList>("/accounts");
export const createStaffAccount = (input: StaffAccountInput) => call<StaffAccount & { emailSent: boolean }>("/accounts", "POST", input);
/** Email them a one-time password */
export const resetStaffPassword = (userId: number) => call<{ email: string }>(`/accounts/${userId}/reset-password`, "POST");
export const updateStaffAccount = (userId: number, input: StaffAccountInput) => call<StaffAccount>(`/accounts/${userId}`, "PATCH", input);
