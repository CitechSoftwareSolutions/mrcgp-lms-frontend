import React from "react";
import { Batch } from "../../types/batch.types";
import { BatchStatusBadge, AccessStatusBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import {
  UserPlusIcon,
  EyeIcon,
  Trash2Icon,
  CalendarIcon,
  BookOpenIcon,
  LayersIcon,
  UsersIcon,
} from "../ui/Icons";

interface BatchTableProps {
  batches: Batch[];
  isLoading: boolean;
  onViewDetails: (batch: Batch) => void;
  onAssignStudent: (batch: Batch) => void;
  onDeleteClick: (batch: Batch) => void;
  onCreateClick: () => void;
  isFiltering: boolean;
}

export function BatchTable({
  batches,
  isLoading,
  onViewDetails,
  onAssignStudent,
  onDeleteClick,
  onCreateClick,
  isFiltering,
}: BatchTableProps) {
  function formatDate(dateString: string | null | undefined) {
    if (!dateString) return "TBD";
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "TBD";
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-6 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3 border-b border-slate-100 last:border-0">
              <div className="w-1/3 space-y-2">
                <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                <div className="h-3 bg-slate-100 rounded w-1/2"></div>
              </div>
              <div className="w-1/4 h-4 bg-slate-100 rounded"></div>
              <div className="w-1/6 h-4 bg-slate-100 rounded"></div>
              <div className="w-16 h-6 bg-slate-100 rounded-full"></div>
              <div className="w-24 h-8 bg-slate-100 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (batches.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-12 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
          <LayersIcon className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">
          {isFiltering ? "No matching batches found" : "No batches available"}
        </h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4 leading-relaxed">
          {isFiltering
            ? "We couldn't find any batches matching your current filter criteria. Try clearing search filters."
            : "No batches have been configured yet. Create your first batch to organize students and materials."}
        </p>
        {!isFiltering && (
          <Button variant="primary" size="sm" onClick={onCreateClick}>
            Create First Batch
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 select-none">
              <th className="py-3.5 px-4 font-semibold">Batch & Course</th>
              <th className="py-3.5 px-4 font-semibold">Timeline</th>
              <th className="py-3.5 px-4 font-semibold">Capacity</th>
              <th className="py-3.5 px-4 font-semibold">Access</th>
              <th className="py-3.5 px-4 font-semibold">Status</th>
              <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
            {batches.map((batch) => {
              return (
                <tr
                  key={batch.batchId}
                  className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                  onClick={() => onViewDetails(batch)}
                >
                  {/* Batch Name & Course */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold text-slate-900 group-hover:text-emerald-800 transition-colors text-sm">
                        {batch.batchName}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1.5 line-clamp-1">
                        <BookOpenIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {batch.course?.courseName || `Course #${batch.courseId}`}
                      </span>
                    </div>
                  </td>

                  {/* Timeline (Start & End Dates) */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-slate-600 text-xs">
                      <CalendarIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        {formatDate(batch.startDate)} &mdash; {formatDate(batch.endDate)}
                      </span>
                    </div>
                  </td>

                  {/* Real Capacity */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-slate-700 text-xs font-medium">
                      <UsersIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{batch.capacity} Students</span>
                    </div>
                  </td>

                  {/* Access Status */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <AccessStatusBadge status={batch.accessStatus} />
                  </td>

                  {/* Status Badge */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <BatchStatusBadge status={batch.status} />
                  </td>

                  {/* Contextual Actions */}
                  <td
                    className="py-3.5 px-4 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1">
                      {/* Assign Student Quick Action */}
                      <button
                        type="button"
                        onClick={() => onAssignStudent(batch)}
                        title="Assign student to batch"
                        aria-label={`Assign student to ${batch.batchName}`}
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                      >
                        <UserPlusIcon className="w-4 h-4" />
                      </button>

                      {/* View Details Drawer */}
                      <button
                        type="button"
                        onClick={() => onViewDetails(batch)}
                        title="View batch details"
                        aria-label={`View details for ${batch.batchName}`}
                        className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </button>

                      {/* Delete Batch Action */}
                      <button
                        type="button"
                        onClick={() => onDeleteClick(batch)}
                        title="Delete batch"
                        aria-label={`Delete ${batch.batchName}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2Icon className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
