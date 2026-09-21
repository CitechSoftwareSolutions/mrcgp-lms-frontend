"use client";

import React from "react";
import { CreditCard } from "lucide-react";
import { StudentInstallmentItem, StudentSlip } from "../../lib/student-payments-api";
import { describeDue, getInstallmentUrgency, isPayable } from "../../utils/studentPayments";
import { formatMoney } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { URGENCY_STYLES, UrgencyBadge } from "./UrgencyBadge";
import { AwaitingApprovalPill, RejectedSlipNote, ViewSlipLink } from "./SlipStatus";

interface InstallmentRowProps {
  installment: StudentInstallmentItem;
  courseName: string;
  /** When the installment was settled, if known */
  paidOn: string | null;
  /** The most recent bank slip uploaded for this installment, if any */
  slip: StudentSlip | null;
  now: Date;
  symbol: string;
  onPay: (installment: StudentInstallmentItem) => void;
  onViewSlip: (slip: StudentSlip) => void;
}

export function InstallmentRow({
  installment,
  courseName,
  paidOn,
  slip,
  now,
  symbol,
  onPay,
  onViewSlip,
}: InstallmentRowProps) {
  const { formatDate } = useSystemDateFormat();
  const urgency = getInstallmentUrgency(installment, now);
  const style = URGENCY_STYLES[urgency];
  const payable = isPayable(installment);
  const awaitingApproval = payable && slip?.status === "PENDING";
  const rejected = payable && slip?.status === "REJECTED";

  return (
    <li className={`relative flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border p-3.5 pl-5 transition-colors ${style.row}`}>
      <span aria-hidden="true" className={`absolute left-0 top-2.5 bottom-2.5 w-1 rounded-full ${style.bar}`} />

      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-9 h-9 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 grid place-items-center text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
          #{installment.installmentNo}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
            Installment {installment.installmentNo}
            {installment.planName ? (
              <span className="font-normal text-slate-500 dark:text-slate-400"> · {installment.planName}</span>
            ) : null}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Due <span className="font-semibold text-slate-800 dark:text-slate-200">{formatDate(installment.dueDate)}</span>
            {paidOn ? <span className="text-slate-500 dark:text-slate-400"> · Paid on {formatDate(paidOn)}</span> : null}
          </p>
          {rejected && slip && <RejectedSlipNote slip={slip} />}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-2">
        <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
          {formatMoney(installment.amountDue, symbol)}
        </span>
        <UrgencyBadge urgency={urgency} label={describeDue(installment, now)} />
        {awaitingApproval && slip ? (
          <span className="flex flex-col items-end gap-1">
            <AwaitingApprovalPill />
            <ViewSlipLink slip={slip} onView={onViewSlip} />
          </span>
        ) : (
          payable && (
            <button
              type="button"
              onClick={() => onPay(installment)}
              aria-label={`Pay installment ${installment.installmentNo} of ${courseName}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-semibold px-3.5 py-2 shadow-xs transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
              Pay now
            </button>
          )
        )}
      </div>
    </li>
  );
}
