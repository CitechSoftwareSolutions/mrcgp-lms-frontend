"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "../../../components/layout/AdminLayout";
import { BatchManagementHeader } from "../../../components/batches/BatchManagementHeader";
import { BatchToolbar } from "../../../components/batches/BatchToolbar";
import { BatchTable } from "../../../components/batches/BatchTable";
import { BatchCardsMobile } from "../../../components/batches/BatchCardsMobile";
import { CreateBatchModal } from "../../../components/batches/CreateBatchModal";
import { BatchDetailDrawer } from "../../../components/batches/BatchDetailDrawer";
import { AssignStudentModal } from "../../../components/batches/AssignStudentModal";
import { DeleteBatchModal } from "../../../components/batches/DeleteBatchModal";
import { ToastContainer, ToastMessage } from "../../../components/ui/Toast";
import { Button } from "../../../components/ui/Button";
import { AlertCircleIcon, RefreshCwIcon } from "../../../components/ui/Icons";
import {
  getBatches,
  getCourses,
  createBatch,
  assignStudentToBatch,
  deleteBatch,
} from "../../../services/batch.service";
import { ApiError } from "../../../services/api";
import {
  Batch,
  BatchFilters,
  CourseSummary,
  CreateBatchInput,
  AssignStudentInput,
} from "../../../types/batch.types";

export default function BatchManagementPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters State
  const [filters, setFilters] = useState<BatchFilters>({
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  // Modal / Drawer States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [detailDrawerBatch, setDetailDrawerBatch] = useState<Batch | null>(null);
  const [assignModalBatch, setAssignModalBatch] = useState<Batch | null>(null);
  const [deleteModalBatch, setDeleteModalBatch] = useState<Batch | null>(null);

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

  // Fetch Courses once
  useEffect(() => {
    let isMounted = true;
    async function loadAuxData() {
      try {
        const cList = await getCourses();
        if (isMounted) {
          setCourses(cList);
        }
      } catch {
        // Handled silently for auxiliary filter dropdown
      }
    }
    loadAuxData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Batches from API
  const loadBatches = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const data = await getBatches(filters);
      setBatches(data);
    } catch (err: unknown) {
      setBatches([]);
      if (err instanceof ApiError && err.statusCode === 401) {
        setFetchError("Authentication is required to load batch data.");
      } else if (err instanceof Error) {
        setFetchError(err.message);
      } else {
        setFetchError("Unable to communicate with the Batch API. Please verify backend availability.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let ignore = false;
    async function fetchList() {
      setIsLoading(true);
      setFetchError(null);
      try {
        const data = await getBatches(filters);
        if (!ignore) {
          setBatches(data);
        }
      } catch (err: unknown) {
        if (!ignore) {
          setBatches([]);
          if (err instanceof ApiError && err.statusCode === 401) {
            setFetchError("Authentication is required to load batch data.");
          } else if (err instanceof Error) {
            setFetchError(err.message);
          } else {
            setFetchError("Unable to communicate with the Batch API. Please verify backend availability.");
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
  async function handleCreateBatch(input: CreateBatchInput) {
    const newBatch = await createBatch(input);
    addToast("success", `Batch "${newBatch.batchName}" created successfully!`, "Batch Created");
    loadBatches();
  }

  async function handleAssignStudent(batchId: number, input: AssignStudentInput) {
    await assignStudentToBatch(batchId, input);
    addToast("success", `Student #${input.studentId} has been enrolled in the batch.`, "Student Assigned");
    loadBatches();
  }

  async function handleDeleteBatch(batchId: number) {
    await deleteBatch(batchId);
    addToast("success", "Training batch deleted successfully.", "Batch Deleted");
    loadBatches();
  }

  const isFiltering = Boolean(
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
    <AdminLayout>
      <div className="flex flex-col gap-6">
        {/* Header with Title, Batch Count, and Create Action */}
        <BatchManagementHeader
          onCreateClick={() => setIsCreateModalOpen(true)}
          totalBatches={fetchError === null && !isLoading ? batches.length : null}
        />

        {/* Filter and Search Toolbar */}
        <BatchToolbar
          filters={filters}
          onFilterChange={setFilters}
          onResetFilters={() => setFilters({ sortBy: "createdAt", sortOrder: "desc" })}
          courses={courses}
        />

        {/* API Error Notification */}
        {fetchError !== null && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-900">
            <div className="flex items-center gap-2.5">
              <AlertCircleIcon className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <span className="font-semibold block text-sm">Batch API Status</span>
                <span className="text-rose-700">{fetchError}</span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadBatches}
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
            <BatchTable
              batches={batches}
              isLoading={isLoading}
              onViewDetails={(b) => setDetailDrawerBatch(b)}
              onAssignStudent={(b) => setAssignModalBatch(b)}
              onDeleteClick={(b) => setDeleteModalBatch(b)}
              onCreateClick={() => setIsCreateModalOpen(true)}
              isFiltering={isFiltering}
            />
          </div>
        )}

        {/* Mobile Cards View */}
        {fetchError === null && (
          <BatchCardsMobile
            batches={batches}
            onViewDetails={(b) => setDetailDrawerBatch(b)}
            onAssignStudent={(b) => setAssignModalBatch(b)}
            onDeleteClick={(b) => setDeleteModalBatch(b)}
          />
        )}
      </div>

      {/* Modals & Drawers */}
      <CreateBatchModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateBatch}
        courses={courses}
      />

      <BatchDetailDrawer
        isOpen={Boolean(detailDrawerBatch)}
        onClose={() => setDetailDrawerBatch(null)}
        batch={detailDrawerBatch}
        onAssignClick={(b) => setAssignModalBatch(b)}
        onDeleteClick={(b) => setDeleteModalBatch(b)}
      />

      <AssignStudentModal
        isOpen={Boolean(assignModalBatch)}
        onClose={() => setAssignModalBatch(null)}
        batch={assignModalBatch}
        onAssign={handleAssignStudent}
      />

      <DeleteBatchModal
        isOpen={Boolean(deleteModalBatch)}
        onClose={() => setDeleteModalBatch(null)}
        batch={deleteModalBatch}
        onDelete={handleDeleteBatch}
      />

      {/* Toast Feedback */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </AdminLayout>
  );
}
