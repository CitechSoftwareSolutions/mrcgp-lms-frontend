"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Lock, ShieldCheck, ArrowRight, CreditCard } from "lucide-react";
import { fetchPaymentAccessStatusApi, StudentPaymentAccessStatus } from "@/lib/student-payments-api";

interface PaymentOverdueBannerProps {
  className?: string;
  /** Optional pre-fetched access status to avoid duplicate network calls */
  initialStatus?: StudentPaymentAccessStatus | null;
}

export const PaymentOverdueBanner: React.FC<PaymentOverdueBannerProps> = ({
  className = "",
  initialStatus = null,
}) => {
  const [status, setStatus] = useState<StudentPaymentAccessStatus | null>(initialStatus);
  const [loading, setLoading] = useState<boolean>(!initialStatus);

  useEffect(() => {
    if (initialStatus) {
      setStatus(initialStatus);
      setLoading(false);
      return;
    }

    let isMounted = true;
    fetchPaymentAccessStatusApi()
      .then((res) => {
        if (isMounted) {
          setStatus(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        // Silently fail if not logged in or endpoint error to not break the page
        console.debug("Payment status banner check:", err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [initialStatus]);

  if (loading || !status || !status.hasOverdue) {
    return null;
  }

  const primaryOverdue = status.overdueInstallments[0];
  const formattedAmount = Number(status.overdueAmount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const dueDateFormatted = primaryOverdue?.dueDate
    ? new Date(primaryOverdue.dueDate).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Passed Deadline";

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-rose-500/10 p-4 sm:p-5 shadow-sm backdrop-blur-sm ${className}`}
      role="alert"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 dark:bg-amber-400/20 dark:text-amber-400">
            <AlertTriangle className="h-6 w-6 animate-pulse" />
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                <Lock className="h-3 w-3" />
                Payment Overdue
              </span>
              {primaryOverdue?.courseName && (
                <span className="text-xs font-medium text-muted-foreground">
                  {primaryOverdue.courseName}
                </span>
              )}
            </div>

            <h3 className="text-sm sm:text-base font-semibold text-foreground">
              Installment payment overdue: <span className="text-amber-600 dark:text-amber-400 font-bold">LKR {formattedAmount}</span> (Due: {dueDateFormatted})
            </h3>

            <p className="text-xs sm:text-sm text-muted-foreground max-w-3xl leading-relaxed">
              Future lecture recordings and subsequent learning materials are temporarily locked.{" "}
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5 inline" />
                All materials from your previously paid periods remain 100% accessible to you.
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:self-end md:self-center shrink-0">
          <Link
            href="/student/payments"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:from-amber-700 hover:to-amber-800 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
          >
            <CreditCard className="h-4 w-4" />
            <span>Settle Balance / Pay Now</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
