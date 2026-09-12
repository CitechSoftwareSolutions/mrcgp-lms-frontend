import React from "react";
import { CourseFilters, CourseStatus } from "../../types/course.types";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { SearchIcon, XIcon } from "../ui/Icons";

interface CourseToolbarProps {
  filters: CourseFilters;
  onFilterChange: (newFilters: CourseFilters) => void;
  onResetFilters: () => void;
}

export function CourseToolbar({
  filters,
  onFilterChange,
  onResetFilters,
}: CourseToolbarProps) {
  const hasActiveFilters = Boolean(
    (filters.search && filters.search.trim().length > 0) ||
      filters.status ||
      (filters.sortBy && filters.sortBy !== "createdAt") ||
      (filters.sortOrder && filters.sortOrder !== "desc")
  );

  const sortValue = `${filters.sortBy || "createdAt"}:${filters.sortOrder || "desc"}`;

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [field, order] = e.target.value.split(":");
    onFilterChange({
      ...filters,
      sortBy: field as "createdAt" | "courseName" | "price" | "durationWeeks",
      sortOrder: order as "asc" | "desc",
    });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col gap-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input */}
        <div className="lg:col-span-6">
          <Input
            placeholder="Search courses by title or description..."
            value={filters.search || ""}
            onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
            leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            rightIcon={
              filters.search ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, search: "" })}
                  className="hover:text-slate-600 focus:outline-none cursor-pointer"
                  aria-label="Clear search"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              ) : undefined
            }
          />
        </div>

        {/* Status Filter */}
        <div className="lg:col-span-3">
          <Select
            value={filters.status || ""}
            onChange={(e) =>
              onFilterChange({ ...filters, status: (e.target.value as CourseStatus) || "" })
            }
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="DRAFT">Draft</option>
          </Select>
        </div>

        {/* Sort Select */}
        <div className="lg:col-span-3 flex items-center gap-2">
          <div className="flex-1">
            <Select
              value={sortValue}
              onChange={handleSortChange}
            >
              <option value="createdAt:desc">Sort: Newest First</option>
              <option value="createdAt:asc">Sort: Oldest First</option>
              <option value="courseName:asc">Name (A to Z)</option>
              <option value="courseName:desc">Name (Z to A)</option>
              <option value="price:asc">Price (Low to High)</option>
              <option value="price:desc">Price (High to Low)</option>
              <option value="durationWeeks:desc">Duration (Longest)</option>
              <option value="durationWeeks:asc">Duration (Shortest)</option>
            </Select>
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              title="Reset all filters"
              className="text-slate-500 hover:text-slate-700 shrink-0"
            >
              <XIcon className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
