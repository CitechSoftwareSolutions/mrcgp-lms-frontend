import React from "react";
import { Batch } from "../../types/batch.types";
import { BatchStatusBadge, AccessStatusBadge, BatchTypeBadge } from "../ui/Badge";
import { formatBatchTimeline } from "../../utils/date";
import {
  UserPlus,
  Eye,
  Trash2,
  Calendar,
  BookOpen,
  Layers,
  Users,
} from "lucide-react";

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
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="p-8 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Loading batch records...</p>
        </div>
      </div>
    );
  }

  if (batches.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
          <Layers className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-white">
          {isFiltering ? "No matching batches found" : "No batches available"}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 mb-4 leading-relaxed">
          {isFiltering
            ? "We couldn't find any batches matching your current filter criteria. Try clearing search filters."
            : "No batches have been configured yet. Create your first batch to organize students and materials."}
        </p>
        {!isFiltering && (
          <button
            type="button"
            onClick={onCreateClick}
            className="px-4 py-2 bg-primary hover:opacity-90 text-on-primary rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            Create First Batch
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors">
      <div className="overflow-x-auto w-full">
        <table className="w-full min-w-[880px] text-left text-xs border-collapse">
          <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="py-3 px-3.5 w-24 whitespace-nowrap">Batch ID</th>
              <th className="py-3 px-3.5 min-w-[200px]">Batch & Course</th>
              <th className="py-3 px-3.5 min-w-[120px] whitespace-nowrap">Type</th>
              <th className="py-3 px-3.5 min-w-[160px] whitespace-nowrap">Timeline</th>
              <th className="py-3 px-3.5 min-w-[110px] whitespace-nowrap">Capacity</th>
              <th className="py-3 px-3.5 w-24 whitespace-nowrap">Access</th>
              <th className="py-3 px-3.5 w-24 whitespace-nowrap">Status</th>
              <th className="py-3 px-4 w-28 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {batches.map((batch) => {
              return (
                <tr
                  key={batch.batchId}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer"
                  onClick={() => onViewDetails(batch)}
                >
                  {/* Batch ID */}
                  <td className="py-3 px-3.5 font-mono font-bold text-primary whitespace-nowrap">
                    #{batch.batchId}
                  </td>

                  {/* Batch Name & Course */}
                  <td className="py-3 px-3.5">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors block truncate max-w-[220px]">
                        {batch.batchName}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 mt-0.5 truncate max-w-[220px]">
                        <BookOpen className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                        <span className="truncate">{batch.course?.courseName || `Course #${batch.courseId}`}</span>
                      </span>
                    </div>
                  </td>

                  {/* Batch Type */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <BatchTypeBadge batchType={batch.batchType} />
                  </td>

                  {/* Timeline */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span>{formatBatchTimeline(batch.startDate, batch.endDate)}</span>
                    </div>
                  </td>

                  {/* Real Capacity */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                      <Users className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span>{batch.capacity} Students</span>
                    </div>
                  </td>

                  {/* Access Status */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <AccessStatusBadge status={batch.accessStatus} />
                  </td>

                  {/* Status Badge */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <BatchStatusBadge status={batch.status} />
                  </td>

                  {/* Contextual Actions */}
                  <td
                    className="py-3 px-4 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1">
                      {/* Assign Student Quick Action */}
                      <button
                        type="button"
                        onClick={() => onAssignStudent(batch)}
                        title="Assign student to batch"
                        aria-label={`Assign student to ${batch.batchName}`}
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                      </button>

                      {/* View Details Drawer */}
                      <button
                        type="button"
                        onClick={() => onViewDetails(batch)}
                        title="View batch details"
                        aria-label={`View details for ${batch.batchName}`}
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Delete Batch Action */}
                      <button
                        type="button"
                        onClick={() => onDeleteClick(batch)}
                        title="Delete batch"
                        aria-label={`Delete ${batch.batchName}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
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
