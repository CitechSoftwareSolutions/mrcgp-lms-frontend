"use client";

import React, { useEffect, useState } from "react";
import { AdminPageHeader, LoadError, PANEL } from "@/components/admin/AdminPageHeader";
import { BarChartIcon } from "@/components/ui/Icons";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cancelStaffCharge, getLmsEarnings, setStaffChargesReceived } from "@/services/superAdmin.service";
import type { Earning, EarningKind, LmsEarnings } from "@/types/lmsCharge.types";

const KINDS: { kind: EarningKind; label: string; plural: string }[] = [
  { kind: "COURSE", label: "Course", plural: "Courses" },
  { kind: "WORKSHOP", label: "Workshop", plural: "Workshops" },
  { kind: "MOCK_EXAM", label: "Mock exam", plural: "Mock exams" },
];
const KIND_LABEL = Object.fromEntries(KINDS.map((k) => [k.kind, k.label])) as Record<EarningKind, string>;

const LINK = "font-semibold underline underline-offset-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const money = (n: number, currency = "LKR") =>
  `${currency} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric" });

export default function LmsEarningsPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [state, setState] = useState<{ key: string; data: LmsEarnings | null; error: string | null } | null>(null);
  const [version, setVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const key = `${startDate}|${endDate}|${version}`;

  useEffect(() => {
    let cancelled = false;
    getLmsEarnings(startDate, endDate).then(
      (data) => !cancelled && setState({ key, data, error: null }),
      (err: unknown) =>
        !cancelled && setState({ key, data: null, error: err instanceof Error ? err.message : "Unable to load earnings" })
    );
    return () => {
      cancelled = true;
    };
  }, [key, startDate, endDate]);

  async function save(change: () => Promise<unknown>) {
    setSaving(true);
    setSaveError(null);
    try {
      await change();
      setVersion((v) => v + 1);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Unable to save this change");
    } finally {
      setSaving(false);
    }
  }

  function cancelCharge(r: Earning) {
    const { chargeId } = r;
    if (!chargeId) return;
    if (!window.confirm(`Cancel the ${usd(r.chargeUsd)} LMS charge for ${r.name} (${r.title})? The student stays in the course.`)) return;
    void save(() => cancelStaffCharge(chargeId));
  }

  function setReceived(rows: Earning[], received: boolean) {
    const ids = rows.flatMap((r) => r.chargeId ?? []);
    if (ids.length > 0) void save(() => setStaffChargesReceived(ids, received));
  }

  const data = state?.data ?? null;
  const loading = state?.key !== key;
  const busy = saving || loading;
  const owedRows = data?.registrations.filter((r) => r.source === "STAFF" && !r.receivedAt) ?? [];

  function receiveAll() {
    if (!data) return;
    const { usd: dollars, lkr, count } = data.staffOwed;
    if (!window.confirm(`Mark ${usd(dollars)} (${money(lkr)}) for ${count} ${count === 1 ? "student" : "students"} as received from the institute?`)) return;
    setReceived(owedRows, true);
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={BarChartIcon}
        title="LMS Earnings"
        description="The LMS charge on each registration paid online, and on each student added to a course by staff. Only super admins can see this page; admins and managers see the institute's fee without the charge."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
        <Input label="From" type="date" value={startDate} max={endDate || undefined} onChange={(e) => setStartDate(e.target.value)} />
        <Input label="Until" type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} />
      </div>

      {state?.error && !loading && <LoadError message={state.error} />}
      {saveError && <LoadError message={saveError} />}
      {!data && loading && <p className="text-sm text-slate-500">Loading earnings…</p>}

      {data && (
        <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {[{ label: "Total earned", total: data.total }, ...KINDS.map((k) => ({ label: k.plural, total: data.byKind[k.kind] }))].map(
              ({ label, total }) => (
                <div key={label} className={`${PANEL} p-4`}>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{usd(total.usd)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {money(total.lkr)} · {total.count} {total.count === 1 ? "registration" : "registrations"}
                  </p>
                </div>
              )
            )}
          </div>

          {data.addedByStaff.count > 0 && (
            <div className={`${PANEL} p-4 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-700 dark:text-slate-200`}>
              <div className="space-y-1">
                <p>
                  {data.addedByStaff.count} {data.addedByStaff.count === 1 ? "student was" : "students were"} added by staff, so the institute pays you
                  their LMS charge.
                </p>
                <p>
                  Still owed: <span className="font-bold">{usd(data.staffOwed.usd)} ({money(data.staffOwed.lkr)})</span> · Received:{" "}
                  <span className="font-bold">{usd(data.staffReceived.usd)} ({money(data.staffReceived.lkr)})</span>
                </p>
              </div>
              {owedRows.length > 1 && (
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={receiveAll}>
                  Mark all as received
                </Button>
              )}
            </div>
          )}

          <div className={`${PANEL} overflow-x-auto`}>
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Candidate</th>
                  <th className="px-4 py-3 font-semibold">Registered for</th>
                  <th className="px-4 py-3 font-semibold text-right">Institute fee</th>
                  <th className="px-4 py-3 font-semibold text-right">LMS charge</th>
                  <th className="px-4 py-3 font-semibold text-right">Candidate paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                {data.registrations.map((r) => (
                  <tr key={`${r.kind}-${r.reference}`}>
                    <td className="px-4 py-3 whitespace-nowrap">{day(r.paidAt)}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold block">{r.name}</span>
                      <span className="text-slate-500 dark:text-slate-400">{r.email}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold block">{r.title}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {KIND_LABEL[r.kind]}
                        {r.durationWeeks ? ` · ${r.durationWeeks} weeks` : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">{money(r.instituteAmount, r.currencyCode)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="font-bold text-primary block">{usd(r.chargeUsd)}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {money(r.chargeAmount, r.currencyCode)} at {r.rate}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {r.totalPaid !== null ? (
                        money(r.totalPaid, r.currencyCode)
                      ) : (
                        <>
                          <span className="font-semibold block">Added by {r.addedBy ?? "staff"}</span>
                          {!r.stillEnrolled && <span className="text-amber-700 dark:text-amber-400 block">No longer in the course</span>}
                          <span className={`block ${r.receivedAt ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>
                            {r.receivedAt ? `Received ${day(r.receivedAt)}` : "Not received yet"}
                          </span>
                          <span className="inline-flex gap-3">
                            <button type="button" onClick={() => setReceived([r], !r.receivedAt)} disabled={busy} className={`${LINK} text-primary`}>
                              {r.receivedAt ? "Undo" : "Mark as received"}
                            </button>
                            {!r.receivedAt && (
                              <button type="button" onClick={() => cancelCharge(r)} disabled={busy} className={`${LINK} text-rose-600 dark:text-rose-400`}>
                                Cancel charge
                              </button>
                            )}
                          </span>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.registrations.length === 0 && (
              <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {startDate || endDate
                  ? "No LMS charges in these dates."
                  : "No LMS charges yet. They appear here as soon as a candidate pays online or staff add a student to a course."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
