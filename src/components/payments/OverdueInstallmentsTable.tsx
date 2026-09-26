"use client";

import React from "react";
import Link from "next/link";
import { OverdueInstallmentRow } from "../../types/payment.types";
import { formatMoney } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { AlertCircleIcon, ExternalLinkIcon } from "../ui/Icons";
import { StatusPill } from "./PaymentStatusBadge";

interface OverdueListProps {
  rows: OverdueInstallmentRow[];
  isLoading: boolean;
  isFiltering: boolean;
  error: string | null;
  symbol: string;
}

function DaysOverdueBadge({ days }: { days: number }) {
  return (
    <StatusPill tone={days >= 15 ? "rose" : "amber"} size="sm">
      {days} day{days === 1 ? "" : "s"} overdue
    </StatusPill>
  );
}

function EmptyState({ isFiltering, error }: { isFiltering: boolean; error: string | null }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-12 text-center">
      <div
        className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center mb-4 ${
          error ? "bg-rose-50 text-rose-500" : "bg-emerald-50 text-emerald-600"
        }`}
      >
        <AlertCircleIcon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900 mb-1">
        {error ? "Could not load overdue installments" : isFiltering ? "No overdue installments match your search" : "No overdue installments"}
      </h3>
      <p className="text-xs text-slate-500 max-w-sm mx-auto">
        {error ? error : isFiltering ? "Try a different name or student code." : "Every student is up to date with their payments."}
      </p>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
      <div className="p-6 space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3 border-b border-slate-100 last:border-0">
            <div className="w-1/4 space-y-2">
              <div className="h-4 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
            </div>
            <div className="w-1/4 h-4 bg-slate-100 rounded" />
            <div className="w-1/6 h-4 bg-slate-100 rounded" />
            <div className="w-24 h-6 bg-slate-100 rounded-full" />
            <div className="w-20 h-4 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function OverdueInstallmentsTable({ rows, isLoading, isFiltering, error, symbol }: OverdueListProps) {
  const { formatDate } = useSystemDateFormat();

  if (isLoading) {
    return (
      <div className="hidden lg:block">
        <LoadingRows />
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <div className="hidden lg:block">
        <EmptyState isFiltering={isFiltering} error={error} />
      </div>
    );
  }

  return (
    <div className="hidden lg:block bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/90 bg-slate-50/75 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Course &amp; batch</th>
              <th className="py-3 px-4">Installment</th>
              <th className="py-3 px-4">Due date</th>
              <th className="py-3 px-4">Overdue by</th>
              <th className="py-3 px-4 text-right">Amount due</th>
              <th className="py-3 px-4 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
            {rows.map((r) => (
              <tr key={r.installmentId} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-slate-900">{r.studentName || "—"}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{r.studentCode || "—"}</div>
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-medium text-slate-800">{r.courseName || "—"}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{r.batchName || "—"}</div>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">#{r.installmentNo}</td>
                <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">{formatDate(r.dueDate)}</td>
                <td className="py-3.5 px-4">
                  <DaysOverdueBadge days={r.daysOverdue} />
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="font-bold text-slate-900 tabular-nums">{formatMoney(r.amountDue, symbol)}</div>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <Link
                    href={`/admin/students/${r.studentId}`}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 hover:text-slate-900 transition-colors"
                  >
                    View student
                    <ExternalLinkIcon className="w-3.5 h-3.5" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Card layout for screens below the lg breakpoint */
export function OverdueCardsMobile({ rows, isLoading, isFiltering, error, symbol }: OverdueListProps) {
  const { formatDate } = useSystemDateFormat();

  if (isLoading) {
    return (
      <div className="lg:hidden space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200/90 p-4 animate-pulse space-y-3">
            <div className="h-4 bg-slate-200 rounded w-1/2" />
            <div className="h-3 bg-slate-100 rounded w-3/4" />
            <div className="h-3 bg-slate-100 rounded w-1/3" />
          </div>
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <div className="lg:hidden">
        <EmptyState isFiltering={isFiltering} error={error} />
      </div>
    );
  }

  return (
    <div className="lg:hidden space-y-3">
      {rows.map((r) => (
        <Link
          key={r.installmentId}
          href={`/admin/students/${r.studentId}`}
          className="block bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 space-y-2.5 hover:bg-slate-50/70 transition-colors"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 truncate">{r.studentName || "—"}</div>
              <div className="text-[11px] text-slate-500">{r.studentCode || "—"}</div>
            </div>
            <DaysOverdueBadge days={r.daysOverdue} />
          </div>
          <div className="text-xs text-slate-600">
            {r.courseName || "—"}
            {r.batchName ? ` · ${r.batchName}` : ""}
          </div>
          <div className="flex items-end justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="text-[11px] text-slate-500">
              Installment #{r.installmentNo} · Due {formatDate(r.dueDate)}
            </div>
            <div className="text-sm font-bold text-slate-900 tabular-nums shrink-0">{formatMoney(r.amountDue, symbol)}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
