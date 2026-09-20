"use client";

import React from "react";
import { BatchFinancialRow } from "../../types/payment.types";
import { formatMoney } from "../../utils/paymentAnalytics";
import { Button } from "../ui/Button";
import { AlertCircleIcon, LayersIcon } from "../ui/Icons";

interface BatchOverviewTableProps {
  rows: BatchFinancialRow[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  /** Batch currently used as the page filter ("" = none) */
  selectedBatchId: string;
  symbol: string;
  onSelectBatch: (batchId: string) => void;
  onRetry: () => void;
}

const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

/**
 * Batch-wise payment overview: for every batch, who is enrolled, what was
 * collected in the period and what is still owed. Selecting a row filters the
 * whole page to that batch.
 */
export function BatchOverviewTable({
  rows,
  isLoading,
  isRefreshing,
  error,
  selectedBatchId,
  symbol,
  onSelectBatch,
  onRetry,
}: BatchOverviewTableProps) {
  const totals = rows.reduce(
    (t, r) => ({
      students: t.students + r.enrolledStudents,
      collected: t.collected + r.collectedAmount,
      upcoming: t.upcoming + r.upcomingAmount,
      overdue: t.overdue + r.overdueAmount,
    }),
    { students: 0, collected: 0, upcoming: 0, overdue: 0 }
  );

  return (
    <section
      aria-label="Batch overview"
      className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden"
    >
      <div className="p-5 border-b border-slate-100 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 tracking-tight">Payments by batch</h2>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            Collected covers the selected period. Upcoming and overdue are as of today. Select a batch to filter
            the whole page.
          </p>
        </div>
        {selectedBatchId && (
          <Button variant="outline" size="sm" onClick={() => onSelectBatch("")}>
            Show all batches
          </Button>
        )}
      </div>

      {error ? (
        <div role="alert" className="m-5 flex items-start gap-3 rounded-xl border border-rose-200/80 bg-rose-50 p-4 text-xs text-rose-800">
          <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Could not load the batch overview</span>
            <span className="text-rose-700">{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={onRetry} className="text-rose-800 border-rose-300 hover:bg-rose-100">
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="p-5 space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
            <LayersIcon className="w-6 h-6" />
          </div>
          <p className="text-xs text-slate-500">There are no batches for this course yet.</p>
        </div>
      ) : (
        <div className={`overflow-x-auto transition-opacity duration-200 ${isRefreshing ? "opacity-50" : ""}`}>
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200/90 bg-slate-50/75 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Batch</th>
                <th className="py-3 px-4 text-right">Students</th>
                <th className="py-3 px-4 text-right">Collected</th>
                <th className="py-3 px-4 text-right">Upcoming</th>
                <th className="py-3 px-4 text-right">Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {rows.map((row) => {
                const isSelected = String(row.batchId) === selectedBatchId;
                return (
                  <tr
                    key={row.batchId}
                    tabIndex={0}
                    aria-selected={isSelected}
                    onClick={() => onSelectBatch(isSelected ? "" : String(row.batchId))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectBatch(isSelected ? "" : String(row.batchId));
                      }
                    }}
                    className={`cursor-pointer transition-colors focus:outline-none focus-visible:bg-slate-100 ${
                      isSelected ? "bg-emerald-50/70" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{row.batchName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{row.courseName || "—"}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{row.enrolledStudents.toLocaleString("en-US")}</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="font-bold text-slate-900 tabular-nums">{formatMoney(row.collectedAmount, symbol)}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{plural(row.successfulPayments, "payment")}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="font-semibold text-slate-800 tabular-nums">{formatMoney(row.upcomingAmount, symbol)}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{plural(row.upcomingCount, "installment")}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {row.overdueCount > 0 ? (
                        <>
                          <div className="font-bold text-rose-700 tabular-nums">{formatMoney(row.overdueAmount, symbol)}</div>
                          <div className="text-[11px] text-rose-600 mt-0.5">
                            {plural(row.overdueCount, "installment")} · {plural(row.studentsOverdue, "student")}
                          </div>
                        </>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50/75 text-xs font-bold text-slate-900 border-t border-slate-200/90">
              <tr>
                <td className="py-3 px-4">All batches shown</td>
                <td className="py-3 px-4 text-right tabular-nums">{totals.students.toLocaleString("en-US")}</td>
                <td className="py-3 px-4 text-right tabular-nums">{formatMoney(totals.collected, symbol)}</td>
                <td className="py-3 px-4 text-right tabular-nums">{formatMoney(totals.upcoming, symbol)}</td>
                <td className="py-3 px-4 text-right tabular-nums">{formatMoney(totals.overdue, symbol)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
