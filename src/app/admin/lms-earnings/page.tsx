"use client";

import React, { useEffect, useState } from "react";
import { AdminPageHeader, LoadError, PANEL } from "@/components/admin/AdminPageHeader";
import { BarChartIcon } from "@/components/ui/Icons";
import { Input } from "@/components/ui/Input";
import { getLmsEarnings } from "@/services/superAdmin.service";
import type { EarningKind, LmsEarnings } from "@/types/lmsCharge.types";

const KINDS: { kind: EarningKind; label: string; plural: string }[] = [
  { kind: "COURSE", label: "Course", plural: "Courses" },
  { kind: "WORKSHOP", label: "Workshop", plural: "Workshops" },
  { kind: "MOCK_EXAM", label: "Mock exam", plural: "Mock exams" },
];
const KIND_LABEL = Object.fromEntries(KINDS.map((k) => [k.kind, k.label])) as Record<EarningKind, string>;

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const money = (n: number, currency = "LKR") =>
  `${currency} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric" });

export default function LmsEarningsPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [state, setState] = useState<{ key: string; data: LmsEarnings | null; error: string | null } | null>(null);
  const key = `${startDate}|${endDate}`;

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

  const data = state?.data ?? null;
  const loading = state?.key !== key;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={BarChartIcon}
        title="LMS Earnings"
        description="The LMS charge collected on each paid registration. Only super admins can see this page; admins and managers see the institute's fee without the charge."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
        <Input label="Paid from" type="date" value={startDate} max={endDate || undefined} onChange={(e) => setStartDate(e.target.value)} />
        <Input label="Paid until" type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} />
      </div>

      {state?.error && !loading && <LoadError message={state.error} />}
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

          <div className={`${PANEL} overflow-x-auto`}>
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-semibold">Paid</th>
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
                    <td className="px-4 py-3 text-right whitespace-nowrap">{money(r.totalPaid, r.currencyCode)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.registrations.length === 0 && (
              <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {startDate || endDate
                  ? "No paid registrations with an LMS charge in these dates."
                  : "No paid registrations with an LMS charge yet. They appear here as soon as a candidate pays online."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
