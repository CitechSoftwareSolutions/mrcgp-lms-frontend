import React from "react";
import Link from "next/link";
import { Course } from "../../types/course.types";
import { CourseStatusBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { formatCurrency } from "../../utils/currency";
import {
  ClockIcon,
  EditIcon,
  Trash2Icon,
  SettingsIcon,
  BarChartIcon,
} from "../ui/Icons";

interface CourseCardsMobileProps {
  courses: Course[];
  onViewDetails: (course: Course) => void;
  onEditClick: (course: Course) => void;
  onDeleteClick: (course: Course) => void;
}

export function CourseCardsMobile({
  courses,
  onViewDetails,
  onEditClick,
  onDeleteClick,
}: CourseCardsMobileProps) {
  return (
    <div className="grid grid-cols-1 gap-3 md:hidden">
      {courses.map((course) => {
        const formattedPrice = formatCurrency(course.price, course.currencyCode);
        const groupOpt = course.deliveryOptions?.find((o) => o.mode === "GROUP");
        const indOpt = course.deliveryOptions?.find((o) => o.mode === "INDIVIDUAL");

        return (
          <div
            key={course.courseId}
            onClick={() => onViewDetails(course)}
            className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col gap-3 hover:border-emerald-300 transition-colors cursor-pointer"
          >
            {/* Header: Title & Badge */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug truncate">
                    {course.courseName}
                  </h3>
                </div>
                <span className="text-xs text-slate-400">
                  Course ID: #{course.courseId}
                </span>
              </div>
              <CourseStatusBadge status={course.status} />
            </div>

            {/* Description Snippet */}
            {course.description && (
              <p className="text-xs text-slate-600 line-clamp-2">
                {course.description}
              </p>
            )}

            {/* Timeline and Tuition */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 text-[11px] block">Academic Weeks</span>
                <span className="text-slate-700 font-medium flex items-center gap-1 mt-0.5">
                  <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                  {course.durationWeeks} {course.durationWeeks === 1 ? "week" : "weeks"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Tuition Price</span>
                <span className="text-emerald-700 font-semibold mt-0.5 block">
                  {groupOpt ? formatCurrency(groupOpt.price, course.currencyCode) : indOpt ? formatCurrency(indOpt.price, course.currencyCode) : formattedPrice}
                </span>
              </div>
            </div>

            {/* Teammate Links & Actions */}
            <div
              className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-1">
                <Link
                  href={`/admin/courses/${course.courseId}`}
                  className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                  title="Cutoff Settings"
                >
                  <SettingsIcon className="w-4 h-4" />
                </Link>
                <Link
                  href={`/admin/courses/${course.courseId}/analytics`}
                  className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                  title="Cohort Analytics"
                >
                  <BarChartIcon className="w-4 h-4" />
                </Link>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onEditClick(course)}
                  leftIcon={<EditIcon className="w-3.5 h-3.5" />}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDeleteClick(course)}
                  className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                  aria-label="Delete Course"
                >
                  <Trash2Icon className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
