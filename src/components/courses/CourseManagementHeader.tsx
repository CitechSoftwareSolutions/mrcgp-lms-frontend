import React from "react";
import { Button } from "../ui/Button";
import { PlusIcon, BookOpenIcon } from "../ui/Icons";

export interface CourseCounts {
  total: number;
  active: number;
  inactive: number;
  draft: number;
}

interface CourseManagementHeaderProps {
  onCreateClick: () => void;
  counts?: CourseCounts | null;
}

export function CourseManagementHeader({
  onCreateClick,
  counts,
}: CourseManagementHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
            <BookOpenIcon className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Course Management</h1>
        </div>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
          Configure academic curricula, manage exam qualification thresholds, and track cohort metrics.
        </p>

        {counts && (
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              Total: {counts.total}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Active: {counts.active}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              Inactive: {counts.inactive}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              Draft: {counts.draft}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
        <Button
          variant="primary"
          onClick={onCreateClick}
          leftIcon={<PlusIcon className="w-4 h-4" />}
          className="shadow-xs cursor-pointer"
        >
          Create Course
        </Button>
      </div>
    </div>
  );
}
