import React from "react";
import { Batch } from "../../types/batch.types";
import { BatchStatusBadge, AccessStatusBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { UserPlusIcon, EyeIcon, Trash2Icon, CalendarIcon, BookOpenIcon, UsersIcon } from "../ui/Icons";

interface BatchCardsMobileProps {
  batches: Batch[];
  onViewDetails: (batch: Batch) => void;
  onAssignStudent: (batch: Batch) => void;
  onDeleteClick: (batch: Batch) => void;
}

export function BatchCardsMobile({
  batches,
  onViewDetails,
  onAssignStudent,
  onDeleteClick,
}: BatchCardsMobileProps) {
  function formatDate(dateString: string | null | undefined) {
    if (!dateString) return "TBD";
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      });
    } catch {
      return "TBD";
    }
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:hidden">
      {batches.map((batch) => {
        return (
          <div
            key={batch.batchId}
            onClick={() => onViewDetails(batch)}
            className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col gap-3 hover:border-emerald-300 transition-colors"
          >
            {/* Header: Title & Badges */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <h3 className="text-sm font-semibold text-slate-900 leading-snug">{batch.batchName}</h3>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <BookOpenIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {batch.course?.courseName || `Course #${batch.courseId}`}
                </span>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <BatchStatusBadge status={batch.status} />
                <AccessStatusBadge status={batch.accessStatus} />
              </div>
            </div>

            {/* Timeline and Capacity */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 text-[11px] block">Timeline</span>
                <span className="text-slate-700 font-medium flex items-center gap-1 mt-0.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                  {formatDate(batch.startDate)} - {formatDate(batch.endDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Capacity</span>
                <span className="text-slate-700 font-medium flex items-center gap-1 mt-0.5">
                  <UsersIcon className="w-3.5 h-3.5 text-slate-400" />
                  {batch.capacity} Students
                </span>
              </div>
            </div>

            {/* Mobile Actions */}
            <div
              className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                variant="subtle"
                size="sm"
                onClick={() => onAssignStudent(batch)}
                leftIcon={<UserPlusIcon className="w-3.5 h-3.5" />}
              >
                Assign
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onViewDetails(batch)}
                leftIcon={<EyeIcon className="w-3.5 h-3.5" />}
              >
                Details
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDeleteClick(batch)}
                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
              >
                <Trash2Icon className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
