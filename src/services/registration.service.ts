import { apiRequest } from "./api";
import type { ReminderResult, UnpaidList, UnpaidRegistration, UnpaidType } from "@/types/registration.types";

const PATH: Record<UnpaidType, string> = { COURSE: "course", MOCK_EXAM: "mock-exam", WORKSHOP: "workshop" };

export async function getUnpaidRegistrations(params: { type?: UnpaidType; search?: string; page: number; limit: number }): Promise<UnpaidList> {
  const query = new URLSearchParams({ page: String(params.page), limit: String(params.limit) });
  if (params.type) query.set("type", params.type);
  if (params.search) query.set("search", params.search);
  return (await apiRequest<{ data: UnpaidList }>(`/admin/registrations/unpaid?${query}`)).data;
}

/** Email someone their payment link */
export async function sendRegistrationReminder(row: Pick<UnpaidRegistration, "type" | "id">): Promise<ReminderResult> {
  return (await apiRequest<{ data: ReminderResult }>(`/admin/registrations/${PATH[row.type]}/${row.id}/reminder`, { method: "POST" })).data;
}

/** Email a student about an unpaid installment */
export async function sendInstallmentReminder(installmentId: number): Promise<ReminderResult> {
  return (await apiRequest<{ data: ReminderResult }>(`/payments/installments/${installmentId}/reminder`, { method: "POST" })).data;
}

/** Email a student a one-time password */
export async function resetStudentPassword(studentId: number, enableLogin: boolean): Promise<{ email: string; status: string }> {
  return (
    await apiRequest<{ data: { email: string; status: string } }>(`/students/${studentId}/reset-password`, {
      method: "POST",
      body: JSON.stringify({ enableLogin }),
    })
  ).data;
}
