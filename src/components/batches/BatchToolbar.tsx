import React, { useState } from "react";
import { BatchFilters, CourseSummary, BatchStatus, AccessStatus, BatchType } from "../../types/batch.types";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { SearchIcon, FilterIcon, XIcon } from "../ui/Icons";

interface BatchToolbarProps {
  filters: BatchFilters;
  onFilterChange: (newFilters: BatchFilters) => void;
  onResetFilters: () => void;
  courses: CourseSummary[];
}

export function BatchToolbar({
  filters,
  onFilterChange,
  onResetFilters,
  courses,
}: BatchToolbarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.courseId ||
      filters.batchType ||
      filters.status ||
      filters.accessStatus ||
      filters.minCapacity ||
      filters.maxCapacity ||
      filters.startDateFrom ||
      filters.startDateTo
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col gap-3.5">
      {/* Primary Toolbar Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input */}
        <div className="lg:col-span-4">
          <Input
            placeholder="Search batch by name or course..."
            value={filters.search || ""}
            onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
            leftIcon={<SearchIcon className="w-4 h-4" />}
            rightIcon={
              filters.search ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, search: "" })}
                  className="hover:text-slate-600 focus:outline-none"
                  aria-label="Clear search"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              ) : undefined
            }
          />
        </div>

        {/* Course Filter */}
        <div className="lg:col-span-3">
          <Select
            value={filters.courseId || ""}
            onChange={(e) => onFilterChange({ ...filters, courseId: e.target.value || undefined })}
          >
            <option value="">All MRCGP Courses</option>
            {courses.map((course) => (
              <option key={course.courseId} value={course.courseId}>
                {course.courseName}
              </option>
            ))}
          </Select>
        </div>

        {/* Status Filter */}
        <div className="lg:col-span-2">
          <Select
            value={filters.status || ""}
            onChange={(e) =>
              onFilterChange({ ...filters, status: (e.target.value as BatchStatus) || "" })
            }
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="COMPLETED">Completed</option>
          </Select>
        </div>

        {/* Access Status Filter */}
        <div className="lg:col-span-2">
          <Select
            value={filters.accessStatus || ""}
            onChange={(e) =>
              onFilterChange({ ...filters, accessStatus: (e.target.value as AccessStatus) || "" })
            }
          >
            <option value="">All Access</option>
            <option value="OPEN">Open (Enrolling)</option>
            <option value="CLOSED">Closed</option>
          </Select>
        </div>

        {/* Filter Toggle & Clear */}
        <div className="lg:col-span-1 flex items-center justify-end gap-1.5">
          <Button
            variant={showAdvanced ? "subtle" : "outline"}
            size="md"
            onClick={() => setShowAdvanced(!showAdvanced)}
            aria-label="Toggle advanced capacity and date filters"
            className="w-full flex items-center justify-center p-2"
          >
            <FilterIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Advanced Filter Drawer Section */}
      {showAdvanced && (
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50/70 p-3 rounded-lg">
          <div>
            <Select
              label="Batch Type"
              value={filters.batchType || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, batchType: (e.target.value as BatchType) || "" })
              }
            >
              <option value="">All Batch Types</option>
              <option value="CORE_THEORY">Core Theory</option>
              <option value="RAPID_REVISION">Rapid Revision</option>
            </Select>
          </div>

          <div>
            <Input
              type="number"
              min={1}
              label="Min Capacity"
              placeholder="e.g. 10"
              value={filters.minCapacity || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, minCapacity: e.target.value ? Number(e.target.value) : "" })
              }
            />
          </div>

          <div>
            <Input
              type="number"
              min={1}
              label="Max Capacity"
              placeholder="e.g. 50"
              value={filters.maxCapacity || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, maxCapacity: e.target.value ? Number(e.target.value) : "" })
              }
            />
          </div>

          <div>
            <Input
              type="date"
              label="Start Date From"
              min="1970-01-01"
              max="2099-12-31"
              value={filters.startDateFrom || ""}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  onFilterChange({ ...filters, startDateFrom: undefined });
                  return;
                }
                const parts = val.split("-");
                if (parts[0] && parts[0].length > 4) {
                  parts[0] = parts[0].slice(0, 4);
                }
                onFilterChange({ ...filters, startDateFrom: parts.join("-") });
              }}
            />
          </div>

          <div>
            <Select
              label="Sort Results By"
              value={`${filters.sortBy || "createdAt"}-${filters.sortOrder || "desc"}`}
              onChange={(e) => {
                const parts = e.target.value.split("-");
                const sortBy = parts[0] as BatchFilters["sortBy"];
                const sortOrder = parts[1] as "asc" | "desc";
                onFilterChange({ ...filters, sortBy, sortOrder });
              }}
            >
              <option value="createdAt-desc">Newest Created First</option>
              <option value="createdAt-asc">Oldest Created First</option>
              <option value="batchName-asc">Batch Name (A - Z)</option>
              <option value="batchName-desc">Batch Name (Z - A)</option>
              <option value="startDate-asc">Earliest Start Date</option>
              <option value="capacity-desc">Highest Capacity</option>
            </Select>
          </div>
        </div>
      )}

      {/* Active Filter Pills Bar */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-500 font-medium">Applied Filters:</span>
          {filters.search && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-slate-100 text-slate-700 border border-slate-200">
              Query: &quot;{filters.search}&quot;
              <button
                onClick={() => onFilterChange({ ...filters, search: "" })}
                className="text-slate-400 hover:text-slate-600"
              >
                <XIcon className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.courseId && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-emerald-50 text-emerald-800 border border-emerald-200">
              Course: {courses.find((c) => c.courseId === Number(filters.courseId))?.courseName || filters.courseId}
              <button
                onClick={() => onFilterChange({ ...filters, courseId: undefined })}
                className="text-emerald-500 hover:text-emerald-700"
              >
                <XIcon className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.batchType && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-purple-50 text-purple-800 border border-purple-200">
              Type: {filters.batchType === "CORE_THEORY" ? "Core Theory" : "Rapid Revision"}
              <button
                onClick={() => onFilterChange({ ...filters, batchType: "" })}
                className="text-purple-500 hover:text-purple-700"
              >
                <XIcon className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.status && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-slate-100 text-slate-700 border border-slate-200">
              Status: {filters.status}
              <button
                onClick={() => onFilterChange({ ...filters, status: "" })}
                className="text-slate-400 hover:text-slate-600"
              >
                <XIcon className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.accessStatus && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-slate-100 text-slate-700 border border-slate-200">
              Access: {filters.accessStatus}
              <button
                onClick={() => onFilterChange({ ...filters, accessStatus: "" })}
                className="text-slate-400 hover:text-slate-600"
              >
                <XIcon className="w-3 h-3" />
              </button>
            </span>
          )}
          <button
            onClick={onResetFilters}
            className="text-xs text-rose-600 hover:text-rose-800 font-medium ml-auto cursor-pointer underline underline-offset-2"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}
