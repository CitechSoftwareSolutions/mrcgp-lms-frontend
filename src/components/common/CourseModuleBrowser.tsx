"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CourseCoverImage } from "@/components/courses/CourseCoverImage";
import { ChevronRightIcon } from "@/components/ui/Icons";
import { getCourseCoverUrl } from "@/utils/course";

/**
 * Course → module → content browsing, shared by pages that list a course's
 * content module by module (recordings for now). The course and module live
 * in the address (?course=&module=), so Back steps out one level at a time
 * and a refresh keeps the place.
 */

export interface BrowserModule {
  id: number;
  name: string;
  /** How many items the module holds */
  count: number;
  /** Shown greyed out with an "Inactive" note */
  inactive?: boolean;
  /** Extra note after the count, e.g. "2 hidden" */
  note?: string;
}

export interface BrowserCourse {
  id: number;
  name: string;
  coverImageKey: string | null;
  count: number;
  modules: BrowserModule[];
}

export interface CourseModuleNav {
  course: number | "";
  module: number | "";
}

function readNav(): CourseModuleNav {
  const params = new URLSearchParams(window.location.search);
  const id = (key: string) => {
    const value = Number(params.get(key));
    return Number.isInteger(value) && value > 0 ? value : "";
  };
  return { course: id("course"), module: id("module") };
}

function navUrl(nav: CourseModuleNav): string {
  const params = new URLSearchParams();
  if (nav.course !== "") params.set("course", String(nav.course));
  if (nav.module !== "") params.set("module", String(nav.module));
  const query = params.toString();
  return query ? `?${query}` : window.location.pathname;
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/**
 * Where the reader is. A course with a single module opens straight on that
 * module: it has no module screen of its own.
 */
export function useCourseModuleNav(
  courses: BrowserCourse[],
  options: {
    /** With only one course, start inside it instead of showing a single course card */
    skipSingleCourse?: boolean;
  } = {}
) {
  const [nav, setNav] = useState<CourseModuleNav>({ course: "", module: "" });

  useEffect(() => {
    // The address is outside React, and is only readable in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNav(readNav());
    const onPopState = () => setNav(readNav());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const goTo = useCallback((next: CourseModuleNav) => {
    window.history.pushState(null, "", navUrl(next));
    setNav(next);
  }, []);

  const onlyCourse = options.skipSingleCourse && courses.length === 1 ? courses[0] : undefined;
  const courseKey: number | "" = nav.course === "" && onlyCourse ? onlyCourse.id : nav.course;
  const course = courses.find((c) => c.id === courseKey);
  const modules = course?.modules ?? [];
  const hasModuleStep = modules.length > 1;
  const moduleId: number | "" = nav.module === "" && modules.length === 1 ? modules[0].id : nav.module;
  const activeModule = modules.find((m) => m.id === moduleId);

  const openCourse = (c: BrowserCourse) =>
    goTo({ course: c.id, module: c.modules.length === 1 ? c.modules[0].id : "" });
  const openModule = (m: BrowserModule) => goTo({ course: courseKey, module: m.id });
  const toCourses = () => goTo({ course: "", module: "" });
  // With a single course its module list is the starting page, so go back there.
  const toModules = () =>
    hasModuleStep ? goTo({ course: onlyCourse ? "" : courseKey, module: "" }) : toCourses();

  return {
    courseId: courseKey,
    moduleId,
    course,
    module: activeModule,
    modules,
    hasModuleStep,
    /** True when the course list is skipped because there is only one course */
    singleCourse: Boolean(onlyCourse),
    isCourseList: courseKey === "",
    isModuleList: courseKey !== "" && moduleId === "",
    isItemList: courseKey !== "" && moduleId !== "",
    openCourse,
    openModule,
    toCourses,
    toModules,
  };
}

/** "All courses › Course › Module", with the steps above the current one clickable. */
export function CourseModuleTrail({
  nav,
  title,
}: {
  nav: ReturnType<typeof useCourseModuleNav>;
  /** Shown under the trail; defaults to the module or course name */
  title?: React.ReactNode;
}) {
  if (nav.isCourseList) return null;
  const linkClass = "hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer";
  const showModule = nav.hasModuleStep && nav.isItemList;
  return (
    <div className="flex flex-col gap-1.5">
      <nav className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex-wrap">
        {!nav.singleCourse && (
          <>
            <button type="button" onClick={nav.toCourses} className={linkClass}>
              All courses
            </button>
            <ChevronRightIcon className="w-3 h-3" />
          </>
        )}
        {showModule ? (
          <>
            <button type="button" onClick={nav.toModules} className={linkClass}>
              {nav.course?.name ?? "Course"}
            </button>
            <ChevronRightIcon className="w-3 h-3" />
            <span className="text-slate-800 dark:text-slate-200">{nav.module?.name ?? "Module"}</span>
          </>
        ) : (
          <span className="text-slate-800 dark:text-slate-200">{nav.course?.name ?? "Course"}</span>
        )}
      </nav>
      <h2 className="text-lg font-bold text-slate-900 dark:text-white m-0 flex items-center gap-2 flex-wrap">
        {title ?? (showModule ? nav.module?.name : nav.course?.name)}
      </h2>
    </div>
  );
}

/** One card per course, with its cover and counts. */
export function CourseCards({
  courses,
  itemWord,
  onOpen,
  emptyText = "No courses found.",
}: {
  courses: BrowserCourse[];
  /** What the course holds, singular: "recording" */
  itemWord: string;
  onOpen: (course: BrowserCourse) => void;
  emptyText?: string;
}) {
  if (courses.length === 0) {
    return <p className="text-xs text-slate-500 dark:text-slate-400">{emptyText}</p>;
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {courses.map((course) => (
        <button
          key={course.id}
          type="button"
          onClick={() => onOpen(course)}
          className="text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-primary/60 hover:shadow-sm transition-all overflow-hidden cursor-pointer"
        >
          <CourseCoverImage src={getCourseCoverUrl(course.id, course.coverImageKey)} className="w-full h-24" />
          <div className="p-4 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-sm font-bold text-slate-900 dark:text-white truncate">{course.name}</span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {plural(course.modules.length, "module")} · {plural(course.count, itemWord)}
              </span>
            </div>
            <ChevronRightIcon className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
          </div>
        </button>
      ))}
    </div>
  );
}

/**
 * One card per module, in order. An empty module says so; whether it can
 * still be opened is up to the page (admins add to it, students cannot).
 */
export function ModuleCards({
  modules,
  itemWord,
  emptyLabel,
  onOpen,
  openEmpty = false,
}: {
  modules: BrowserModule[];
  itemWord: string;
  /** e.g. "No recordings yet" */
  emptyLabel: string;
  onOpen: (module: BrowserModule) => void;
  openEmpty?: boolean;
}) {
  if (modules.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-10 text-center text-xs text-slate-500 dark:text-slate-400">
        This course has no modules yet.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {modules.map((module) => {
        const isEmpty = module.count === 0;
        const dimmed = module.inactive || (isEmpty && !openEmpty);
        const disabled = isEmpty && !openEmpty;
        return (
          <button
            key={module.id}
            type="button"
            disabled={disabled}
            onClick={() => onOpen(module)}
            className={`text-left rounded-xl border p-4 flex flex-col gap-2 transition-all ${
              dimmed
                ? "bg-slate-50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800"
                : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-primary/60 hover:shadow-sm"
            } ${disabled ? "cursor-default" : "cursor-pointer"}`}
          >
            <span className="flex items-center justify-between gap-2">
              <span className={`text-sm font-bold ${dimmed ? "text-slate-500" : "text-slate-900 dark:text-white"}`}>
                {module.name}
              </span>
              {!disabled && <ChevronRightIcon className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {isEmpty ? emptyLabel : plural(module.count, itemWord)}
              {module.note && ` · ${module.note}`}
              {module.inactive && " · Inactive"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
