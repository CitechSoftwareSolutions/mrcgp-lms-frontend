"use client";

import React, { useState, useEffect, useCallback } from "react";
import { CourseManagementHeader } from "@/components/courses/CourseManagementHeader";
import { CourseToolbar } from "@/components/courses/CourseToolbar";
import { CourseTable } from "@/components/courses/CourseTable";
import { CourseCardsMobile } from "@/components/courses/CourseCardsMobile";
import { CreateCourseModal } from "@/components/courses/CreateCourseModal";
import { EditCourseModal } from "@/components/courses/EditCourseModal";
import { CourseDetailDrawer } from "@/components/courses/CourseDetailDrawer";
import { DeleteCourseModal } from "@/components/courses/DeleteCourseModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { AlertCircleIcon, RefreshCwIcon } from "@/components/ui/Icons";
import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} from "@/services/course.service";
import { ApiError } from "@/services/api";
import {
  Course,
  CourseFilters,
  CreateCourseInput,
  UpdateCourseInput,
} from "@/types/course.types";

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCountsLoading, setIsCountsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters State
  const [filters, setFilters] = useState<CourseFilters>({
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  // Modal / Drawer States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [detailDrawerCourse, setDetailDrawerCourse] = useState<Course | null>(null);
  const [deleteModalCourse, setDeleteModalCourse] = useState<Course | null>(null);

  // Toast Alerts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (type: "success" | "error" | "info" | "warning", message: string, title?: string) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch Unfiltered Courses from API for complete summary counts
  const loadAllCourses = useCallback(async () => {
    setIsCountsLoading(true);
    try {
      const data = await getCourses({});
      setAllCourses(data);
    } catch {
      // Retain previous counts on transient error
    } finally {
      setIsCountsLoading(false);
    }
  }, []);

  // Fetch Filtered Courses from API for table display
  const loadCourses = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const data = await getCourses(filters);
      setCourses(data);
    } catch (err: unknown) {
      setCourses([]);
      if (err instanceof ApiError && err.statusCode === 401) {
        setFetchError("Authentication is required to load course data.");
      } else if (err instanceof Error) {
        setFetchError(err.message);
      } else {
        setFetchError("Unable to communicate with the Course API. Please verify backend availability.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let ignore = false;
    async function fetchCounts() {
      try {
        const data = await getCourses({});
        if (!ignore) {
          setAllCourses(data);
        }
      } catch {
        // Retain previous counts
      } finally {
        if (!ignore) {
          setIsCountsLoading(false);
        }
      }
    }
    fetchCounts();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    async function fetchList() {
      setIsLoading(true);
      setFetchError(null);
      try {
        const data = await getCourses(filters);
        if (!ignore) {
          setCourses(data);
        }
      } catch (err: unknown) {
        if (!ignore) {
          setCourses([]);
          if (err instanceof ApiError && err.statusCode === 401) {
            setFetchError("Authentication is required to load course data.");
          } else if (err instanceof Error) {
            setFetchError(err.message);
          } else {
            setFetchError("Unable to communicate with the Course API. Please verify backend availability.");
          }
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }
    fetchList();
    return () => {
      ignore = true;
    };
  }, [filters]);

  // Handlers
  const handleCreateCourse = async (input: CreateCourseInput) => {
    const created = await createCourse(input);
    addToast("success", `"${created.courseName}" was created successfully.`, "Course Created");
    await Promise.all([loadCourses(), loadAllCourses()]);
  };

  const handleUpdateCourse = async (courseId: number, input: UpdateCourseInput) => {
    const updated = await updateCourse(courseId, input);
    addToast("success", `"${updated.courseName}" has been updated.`, "Course Updated");
    // If details drawer is open for this course, update it
    if (detailDrawerCourse?.courseId === courseId) {
      setDetailDrawerCourse(updated);
    }
    await Promise.all([loadCourses(), loadAllCourses()]);
  };

  const handleDeleteCourse = async (courseId: number) => {
    const target = courses.find((c) => c.courseId === courseId) || allCourses.find((c) => c.courseId === courseId);
    await deleteCourse(courseId);
    addToast(
      "success",
      `"${target?.courseName || `Course #${courseId}`}" was deleted successfully.`,
      "Course Deleted"
    );
    if (detailDrawerCourse?.courseId === courseId) {
      setDetailDrawerCourse(null);
    }
    await Promise.all([loadCourses(), loadAllCourses()]);
  };

  const isFiltering = Boolean(
    (filters.search && filters.search.trim().length > 0) ||
      filters.status ||
      (filters.sortBy && filters.sortBy !== "createdAt") ||
      (filters.sortOrder && filters.sortOrder !== "desc")
  );

  // Summary counts represent the COMPLETE course collection and do not change with search/filters
  const counts = isCountsLoading && allCourses.length === 0
    ? null
    : {
        total: allCourses.length,
        active: allCourses.filter((c) => c.status === "ACTIVE").length,
        inactive: allCourses.filter((c) => c.status === "INACTIVE").length,
        draft: allCourses.filter((c) => c.status === "DRAFT").length,
      };

  return (
    <>
      <div className="space-y-6">
        {/* Course Management Header */}
        <CourseManagementHeader
          onCreateClick={() => setIsCreateModalOpen(true)}
          counts={counts}
        />

        {/* Toolbar: Search, Status, Sort */}
        <CourseToolbar
          filters={filters}
          onFilterChange={setFilters}
          onResetFilters={() => setFilters({ sortBy: "createdAt", sortOrder: "desc" })}
        />

        {/* API Error Notification */}
        {fetchError !== null && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-900">
            <div className="flex items-center gap-2.5">
              <AlertCircleIcon className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <span className="font-semibold block text-sm">We couldn’t load courses.</span>
                <span className="text-rose-700">{fetchError}</span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadCourses}
              leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
              className="shrink-0 bg-white"
            >
              Retry
            </Button>
          </div>
        )}

        {/* Desktop Table View */}
        {fetchError === null && (
          <div className="hidden md:block">
            <CourseTable
              courses={courses}
              isLoading={isLoading}
              onViewDetails={(c) => setDetailDrawerCourse(c)}
              onEditClick={(c) => setEditingCourse(c)}
              onDeleteClick={(c) => setDeleteModalCourse(c)}
              onCreateClick={() => setIsCreateModalOpen(true)}
              isFiltering={isFiltering}
            />
          </div>
        )}

        {/* Mobile Cards View */}
        {fetchError === null && (
          <CourseCardsMobile
            courses={courses}
            onViewDetails={(c) => setDetailDrawerCourse(c)}
            onEditClick={(c) => setEditingCourse(c)}
            onDeleteClick={(c) => setDeleteModalCourse(c)}
          />
        )}
      </div>

      {/* Modals & Drawers */}
      <CreateCourseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateCourse}
      />

      <EditCourseModal
        isOpen={Boolean(editingCourse)}
        onClose={() => setEditingCourse(null)}
        course={editingCourse}
        onSubmit={handleUpdateCourse}
      />

      <CourseDetailDrawer
        isOpen={Boolean(detailDrawerCourse)}
        onClose={() => setDetailDrawerCourse(null)}
        course={detailDrawerCourse}
        onEditClick={(c) => {
          setDetailDrawerCourse(null);
          setEditingCourse(c);
        }}
        onDeleteClick={(c) => {
          setDetailDrawerCourse(null);
          setDeleteModalCourse(c);
        }}
        onCourseUpdated={loadCourses}
      />

      <DeleteCourseModal
        isOpen={Boolean(deleteModalCourse)}
        onClose={() => setDeleteModalCourse(null)}
        course={deleteModalCourse}
        onDelete={handleDeleteCourse}
      />

      {/* Toast Feedback */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
