"use client";

import React, { useEffect, useState } from "react";
import { AdminPageHeader, LoadError } from "@/components/admin/AdminPageHeader";
import { OverdueCardsMobile, OverdueInstallmentsTable } from "@/components/payments/OverdueInstallmentsTable";
import { OverdueToolbar, type OverdueSortKey } from "@/components/payments/OverdueToolbar";
import { PaymentPaginationBar } from "@/components/payments/PaymentPaginationBar";
import { ExtendDeadlineModal, type ExtendTarget } from "@/components/students/ExtendDeadlineModal";
import { AlertCircleIcon } from "@/components/ui/Icons";
import { getOverdueInstallments } from "@/services/payment.service";
import type { OverdueInstallmentRow, OverdueListResult } from "@/types/payment.types";
import { DEFAULT_CURRENCY_SYMBOL } from "@/utils/paymentAnalytics";

/** Students with a payment past its due date, with what an admin can do about each one */
export default function OverdueStudentsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<OverdueSortKey>("dueDate-asc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState<{ key: string; data: OverdueListResult | null; error: string | null } | null>(null);
  const [target, setTarget] = useState<ExtendTarget | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const key = [search, sort, page, limit, reload].join("|");
  useEffect(() => {
    let cancelled = false;
    const [sortBy, sortOrder] = sort.split("-") as ["dueDate" | "amountDue", "asc" | "desc"];
    getOverdueInstallments({ search: search || undefined, sortBy, sortOrder, page, limit }).then(
      (data) => {
        if (cancelled) return;
        // Extending the last row of the last page leaves that page empty
        if (data.installments.length === 0 && page > 1) setPage(page - 1);
        else setState({ key, data, error: null });
      },
      (err: unknown) =>
        !cancelled && setState({ key, data: null, error: err instanceof Error ? err.message : "Unable to load overdue payments" })
    );
    return () => {
      cancelled = true;
    };
  }, [key, search, sort, page, limit]);

  const loading = state?.key !== key;
  const data = state?.data ?? null;
  const extend = (row: OverdueInstallmentRow) => {
    setMessage(null);
    setTarget({
      kind: "installment",
      installment: {
        installmentId: row.installmentId,
        installmentNo: row.installmentNo,
        courseName: row.courseName ?? "Course",
        amountDue: row.amountDue,
        dueDate: row.dueDate,
      },
    });
  };
  const list = {
    rows: data?.installments ?? [],
    isLoading: !data && loading,
    isFiltering: Boolean(search),
    error: null,
    symbol: DEFAULT_CURRENCY_SYMBOL,
    onExtend: extend,
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={AlertCircleIcon}
        title="Overdue students"
        description="Students with an installment past its due date. Give them more time here, or open the student to see their full payment schedule."
      />
      {message && (
        <p role="status" className="text-sm font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl p-4">
          {message}
        </p>
      )}
      <OverdueToolbar
        summary={data?.summary ?? null}
        isLoading={!data && loading}
        symbol={DEFAULT_CURRENCY_SYMBOL}
        search={searchInput}
        onSearchChange={setSearchInput}
        sort={sort}
        onSortChange={(value) => {
          setSort(value);
          setPage(1);
        }}
      />
      {state?.error && !loading ? (
        <LoadError message={state.error} />
      ) : (
        <div className={`transition-opacity ${data && loading ? "opacity-50" : ""}`}>
          <OverdueInstallmentsTable {...list} />
          <OverdueCardsMobile {...list} />
        </div>
      )}
      {(data?.pagination.total ?? 0) > 0 && (
        <PaymentPaginationBar
          page={page}
          limit={limit}
          total={data?.pagination.total ?? 0}
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
          noun="overdue installments"
        />
      )}
      <ExtendDeadlineModal
        target={target}
        onClose={() => setTarget(null)}
        onDone={(text) => {
          setTarget(null);
          setMessage(text);
          setReload((n) => n + 1);
        }}
      />
    </div>
  );
}
