import React from "react";
import { OverdueSummary } from "../../types/payment.types";
import { formatMoney } from "../../utils/paymentAnalytics";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { SearchIcon, XIcon } from "../ui/Icons";

export type OverdueSortKey = "dueDate-asc" | "dueDate-desc" | "amountDue-desc" | "amountDue-asc";

interface OverdueToolbarProps {
  summary: OverdueSummary | null;
  isLoading: boolean;
  symbol: string;
  search: string;
  onSearchChange: (value: string) => void;
  sort: OverdueSortKey;
  onSortChange: (sort: OverdueSortKey) => void;
}

function SummaryStat({ label, value, isLoading }: { label: string; value: string; isLoading: boolean }) {
  return (
    <div className="flex-1 min-w-[140px]">
      <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</div>
      {isLoading ? (
        <div className="h-5 w-20 mt-1 bg-slate-100 rounded animate-pulse" />
      ) : (
        <div className="text-lg font-bold text-rose-700 tabular-nums mt-0.5">{value}</div>
      )}
    </div>
  );
}

export function OverdueToolbar({
  summary,
  isLoading,
  symbol,
  search,
  onSearchChange,
  sort,
  onSortChange,
}: OverdueToolbarProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-4 pb-3.5 border-b border-slate-100">
        <SummaryStat
          label="Overdue amount"
          value={formatMoney(summary?.totalOverdueAmount ?? 0, symbol)}
          isLoading={isLoading}
        />
        <SummaryStat
          label="Overdue installments"
          value={(summary?.totalOverdueInstallments ?? 0).toLocaleString("en-US")}
          isLoading={isLoading}
        />
        <SummaryStat
          label="Students affected"
          value={(summary?.studentsAffected ?? 0).toLocaleString("en-US")}
          isLoading={isLoading}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-8">
          <Input
            placeholder="Search by student name or student code..."
            aria-label="Search overdue installments"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            rightIcon={
              search ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="hover:text-slate-600 focus:outline-none cursor-pointer"
                  aria-label="Clear search"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              ) : undefined
            }
          />
        </div>

        <div className="lg:col-span-4">
          <Select
            aria-label="Sort overdue installments"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as OverdueSortKey)}
            options={[
              { value: "dueDate-asc", label: "Most overdue first" },
              { value: "dueDate-desc", label: "Least overdue first" },
              { value: "amountDue-desc", label: "Amount: high to low" },
              { value: "amountDue-asc", label: "Amount: low to high" },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
