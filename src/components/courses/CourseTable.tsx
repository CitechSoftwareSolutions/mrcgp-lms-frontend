import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Course } from "../../types/course.types";
import { CourseStatusBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { formatCurrency } from "../../utils/currency";
import {
  EyeIcon,
  EditIcon,
  Trash2Icon,
  SettingsIcon,
  BarChartIcon,
  ClockIcon,
  BookOpenIcon,
  MoreVerticalIcon,
} from "../ui/Icons";

interface CourseTableProps {
  courses: Course[];
  isLoading: boolean;
  onViewDetails: (course: Course) => void;
  onEditClick: (course: Course) => void;
  onDeleteClick: (course: Course) => void;
  onCreateClick: () => void;
  isFiltering: boolean;
}

export function CourseTable({
  courses,
  isLoading,
  onViewDetails,
  onEditClick,
  onDeleteClick,
  onCreateClick,
  isFiltering,
}: CourseTableProps) {
  const [openMenuCourseId, setOpenMenuCourseId] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Close overflow menu on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuCourseId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-6 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="animate-pulse flex items-center justify-between gap-4 py-3 border-b border-slate-100 last:border-0"
            >
              <div className="w-1/3 space-y-2">
                <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                <div className="h-3 bg-slate-100 rounded w-1/2"></div>
              </div>
              <div className="w-1/6 h-4 bg-slate-100 rounded"></div>
              <div className="w-1/6 h-4 bg-slate-100 rounded"></div>
              <div className="w-16 h-6 bg-slate-100 rounded-full"></div>
              <div className="w-28 h-8 bg-slate-100 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-12 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
          <BookOpenIcon className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">
          {isFiltering ? "No courses match your current filters" : "No courses have been created yet"}
        </h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4 leading-relaxed">
          {isFiltering
            ? "We couldn't find any courses matching your search or status criteria. Try clearing filters to view all courses."
            : "Get started by creating your first MRCGP training course to configure academic curricula and manage batches."}
        </p>
        {!isFiltering && (
          <Button variant="primary" size="sm" onClick={onCreateClick}>
            + Create First Course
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
              <th className="py-3.5 px-4 font-semibold">Course & Curriculum</th>
              <th className="py-3.5 px-4 font-semibold">Academic Weeks</th>
              <th className="py-3.5 px-4 font-semibold">Tuition Price</th>
              <th className="py-3.5 px-4 font-semibold">Status</th>
              <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
            {courses.map((course) => {
              const formattedPrice = formatCurrency(course.price, course.currencyCode);
              const groupOpt = course.deliveryOptions?.find((o) => o.mode === "GROUP");
              const indOpt = course.deliveryOptions?.find((o) => o.mode === "INDIVIDUAL");

              const isMenuOpen = openMenuCourseId === course.courseId;

              return (
                <tr
                  key={course.courseId}
                  className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                  onClick={() => onViewDetails(course)}
                >
                  {/* Course Title & ID */}
                  <td className="py-3.5 px-4 max-w-xs sm:max-w-sm">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100 transition-colors shrink-0 mt-0.5">
                        <BookOpenIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors block truncate">
                          {course.courseName}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] text-slate-400 font-medium">
                            Course ID: #{course.courseId}
                          </span>
                        </div>
                        {course.description && (
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {course.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Duration */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                      <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                      <span>{course.durationWeeks} {course.durationWeeks === 1 ? "week" : "weeks"}</span>
                    </div>
                  </td>

                  {/* Price */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {groupOpt && indOpt ? (
                      <div className="flex flex-col">
                        <span className="font-semibold text-emerald-700">
                          {formatCurrency(groupOpt.price, course.currencyCode)}{" "}
                          <span className="text-[10px] text-slate-500 font-normal">(Group)</span>
                        </span>
                        <span className="text-[11px] text-slate-600">
                          {formatCurrency(indOpt.price, course.currencyCode)}{" "}
                          <span className="text-[10px] text-slate-400">(Ind.)</span>
                        </span>
                      </div>
                    ) : groupOpt ? (
                      <span className="font-semibold text-emerald-700">
                        {formatCurrency(groupOpt.price, course.currencyCode)}
                      </span>
                    ) : indOpt ? (
                      <span className="font-semibold text-emerald-700">
                        {formatCurrency(indOpt.price, course.currencyCode)}{" "}
                        <span className="text-[10px] text-slate-500 font-normal">(Ind.)</span>
                      </span>
                    ) : (
                      <span className="font-semibold text-emerald-700">
                        {formattedPrice}
                      </span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <CourseStatusBadge status={course.status} />
                  </td>

                  {/* Actions */}
                  <td
                    className="py-3.5 px-4 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      {/* View Details */}
                      <button
                        type="button"
                        onClick={() => onViewDetails(course)}
                        title="View Details"
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                        aria-label="View Course Details"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </button>

                      {/* Edit Course */}
                      <button
                        type="button"
                        onClick={() => onEditClick(course)}
                        title="Edit Course"
                        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        aria-label="Edit Course"
                      >
                        <EditIcon className="w-4 h-4" />
                      </button>

                      {/* Teammate: Cutoff Settings */}
                      <Link
                        href={`/admin/courses/${course.courseId}`}
                        title="Cutoff Settings"
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer inline-flex items-center justify-center"
                        aria-label="Cutoff Settings"
                      >
                        <SettingsIcon className="w-4 h-4" />
                      </Link>

                      {/* Teammate: Cohort Analytics */}
                      <Link
                        href={`/admin/courses/${course.courseId}/analytics`}
                        title="Cohort Analytics"
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer inline-flex items-center justify-center"
                        aria-label="Cohort Analytics"
                      >
                        <BarChartIcon className="w-4 h-4" />
                      </Link>

                      {/* More Menu (Dropdown for Delete & Actions) */}
                      <div className="relative inline-block text-left" ref={isMenuOpen ? menuRef : undefined}>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuCourseId(isMenuOpen ? null : course.courseId)
                          }
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          aria-label="Course Options"
                        >
                          <MoreVerticalIcon className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 mt-1 w-44 rounded-lg bg-white shadow-lg border border-slate-200 py-1 z-30 text-left">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuCourseId(null);
                                onViewDetails(course);
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                            >
                              <EyeIcon className="w-3.5 h-3.5 text-slate-400" />
                              View Details
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuCourseId(null);
                                onEditClick(course);
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                            >
                              <EditIcon className="w-3.5 h-3.5 text-slate-400" />
                              Edit Course
                            </button>
                            <Link
                              href={`/admin/courses/${course.courseId}`}
                              className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                            >
                              <SettingsIcon className="w-3.5 h-3.5 text-slate-400" />
                              Cutoff Settings
                            </Link>
                            <Link
                              href={`/admin/courses/${course.courseId}/analytics`}
                              className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                            >
                              <BarChartIcon className="w-3.5 h-3.5 text-slate-400" />
                              Cohort Analytics
                            </Link>
                            <div className="border-t border-slate-100 my-1"></div>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuCourseId(null);
                                onDeleteClick(course);
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                            >
                              <Trash2Icon className="w-3.5 h-3.5" />
                              Delete Course
                            </button>
                          </div>
                        )}
                      </div>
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
