import React from "react";
import type { LmsCharge } from "@/types/lmsCharge.types";

const money = (amount: number, currencyCode: string) =>
  `${currencyCode} ${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface FeeBreakdownProps {
  fee: number;
  charge?: LmsCharge | null;
  currencyCode: string;
}

/** What a candidate pays: the fee, the LMS charge converted to rupees, and the total */
export function FeeBreakdown({ fee, charge, currencyCode }: FeeBreakdownProps) {
  if (!charge) {
    return (
      <div className="flex justify-between gap-3 pt-1.5 border-t border-slate-200 dark:border-slate-700">
        <span className="text-slate-700 dark:text-slate-200 font-semibold">Fee</span>
        <span className="font-bold text-primary">{fee === 0 ? "Free" : money(fee, currencyCode)}</span>
      </div>
    );
  }
  return (
    <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
      <div className="flex justify-between gap-3">
        <span className="text-slate-500 dark:text-slate-400">Fee</span>
        <span className="font-semibold text-slate-800 dark:text-slate-100">{money(fee, currencyCode)}</span>
      </div>
      <div className="flex justify-between gap-3">
        <span className="text-slate-500 dark:text-slate-400">
          LMS charge
          <span className="block text-[11px]">
            US${charge.usd.toFixed(2)} at {money(charge.rate, currencyCode)} per dollar
          </span>
        </span>
        <span className="font-semibold text-slate-800 dark:text-slate-100">{money(charge.amount, currencyCode)}</span>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        The LMS charge covers the technical costs of running the online learning system.
      </p>
      <div className="flex justify-between gap-3 pt-1.5 border-t border-slate-200 dark:border-slate-700">
        <span className="text-slate-700 dark:text-slate-200 font-semibold">Total to pay</span>
        <span className="font-bold text-primary">{money(fee + charge.amount, currencyCode)}</span>
      </div>
    </div>
  );
}
