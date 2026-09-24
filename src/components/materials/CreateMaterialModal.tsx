import React, { useState, useEffect } from "react";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import {
  CreateMaterialInput,
  CreateMaterialBulkInput,
  BulkMaterialQueueItem,
  MaterialCategory,
  MaterialType,
  MaterialVisibility,
  MATERIAL_CATEGORIES,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_CATEGORY_DESCRIPTIONS,
} from "../../types/material.types";
import {
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LinkIcon,
  DownloadIcon,
  LockIcon,
  CheckCircleIcon,
  Trash2Icon,
  PlusIcon,
} from "../ui/Icons";
import { getMaterialCategoryIcon } from "./materialDisplay";
import { getCourses } from "../../services/course.service";
import { getBatches } from "../../services/batch.service";
import { createMaterial } from "../../services/material.service";
import { apiRequest } from "../../services/api";
import { Course } from "../../types/course.types";
import { Batch } from "../../types/batch.types";

interface CreateMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitSuccess?: () => void;
  onSubmit?: (data: CreateMaterialInput) => Promise<void>;
  onBulkSubmit?: (data: CreateMaterialBulkInput) => Promise<void>;
}

const MAX_FILE_SIZE_MB = 50;

/** Allowed delivery formats for Bulk Material Upload */
const BULK_ALLOWED_TYPES: { type: MaterialType; label: string; accept?: string }[] = [
  { type: "PDF", label: "PDF File", accept: ".pdf" },
  { type: "DOCUMENT", label: "Office Document", accept: ".doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.rtf,.zip" },
  { type: "LINK", label: "External Link" },
];

const FILE_ACCEPT_TYPES = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.rtf,.zip";

export function CreateMaterialModal({
  isOpen,
  onClose,
  onSubmitSuccess,
}: CreateMaterialModalProps) {
  // Shared / Common Fields
  const [category, setCategory] = useState<MaterialCategory | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<number | "">("");
  const [moduleId, setModuleId] = useState<number | "">("");
  const [batchId, setBatchId] = useState<number | "">("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<MaterialVisibility>("VISIBLE");
  const [allowDownload, setAllowDownload] = useState(true);
  const [deadlineAt, setDeadlineAt] = useState("");

  // Material Items Queue
  const [items, setItems] = useState<BulkMaterialQueueItem[]>([]);

  // Domain Options State
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [modules, setModules] = useState<{ moduleId: number; moduleName: string }[]>([]);

  // Execution & Progress State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [partialFailureMessage, setPartialFailureMessage] = useState<string | null>(null);

  // Load available Courses and Batches when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function loadOptions() {
      const [courseList, batchList] = await Promise.all([
        getCourses().catch(() => []),
        getBatches().catch(() => []),
      ]);
      if (isMounted) {
        setCourses(courseList);
        setBatches(batchList);
      }
    }

    loadOptions();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Two-way dependent filtering:
  // 1. Available batches filtered by selected course
  const availableBatches = selectedCourseId
    ? batches.filter((b) => Number(b.courseId) === Number(selectedCourseId))
    : batches;

  // 2. Available courses filtered by selected batch
  const selectedBatch = batches.find((b) => Number(b.batchId) === Number(batchId));
  const availableCourses = selectedBatch && selectedBatch.courseId
    ? courses.filter((c) => Number(c.courseId) === Number(selectedBatch.courseId))
    : courses;

  // Auto-select batch if there is only 1 available batch for the selected course
  useEffect(() => {
    if (selectedCourseId) {
      const filtered = batches.filter((b) => Number(b.courseId) === Number(selectedCourseId));
      if (filtered.length === 1 && (!batchId || !filtered.some((b) => Number(b.batchId) === Number(batchId)))) {
        setBatchId(filtered[0].batchId);
      }
    }
  }, [selectedCourseId, batches, batchId]);

  // Handler when user selects a Course: auto-filters available batches & resets module
  const handleCourseChange = (newCourseId: number | "") => {
    setSelectedCourseId(newCourseId);
    setModuleId("");

    if (newCourseId && batchId) {
      const isBatchValid = batches.some(
        (b) => Number(b.batchId) === Number(batchId) && Number(b.courseId) === Number(newCourseId)
      );
      if (!isBatchValid) {
        setBatchId("");
      }
    }
  };

  // Handler when user selects a Batch: auto-filters/sets parent course
  const handleBatchChange = (newBatchId: number | "") => {
    setBatchId(newBatchId);
    if (newBatchId) {
      const match = batches.find((b) => Number(b.batchId) === Number(newBatchId));
      if (match && match.courseId && Number(match.courseId) !== Number(selectedCourseId)) {
        setSelectedCourseId(match.courseId);
        setModuleId("");
      }
    }
  };

  // Fetch modules when course changes. Single Unified Course auto-binds module ID!
  const isSingleModule = modules.length === 1;

  useEffect(() => {
    if (!selectedCourseId) {
      setModules([]);
      setModuleId("");
      return;
    }
    let isMounted = true;
    async function loadModules() {
      try {
        const res = await apiRequest<{ data: Array<{ moduleId: number; moduleName: string }> }>(
          `/api/courses/${selectedCourseId}/modules`
        );
        if (isMounted && res.data && res.data.length > 0) {
          setModules(res.data);
          if (res.data.length === 1) {
            setModuleId(res.data[0].moduleId);
          } else {
            setModuleId("");
          }
        } else if (isMounted) {
          setModules([]);
          setModuleId("");
        }
      } catch {
        if (isMounted) {
          setModules([]);
          setModuleId("");
        }
      }
    }
    loadModules();
    return () => {
      isMounted = false;
    };
  }, [selectedCourseId]);

  // Reset modal state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setCategory(null);
      setSelectedCourseId("");
      setBatchId("");
      setModuleId("");
      setDescription("");
      setVisibility("VISIBLE");
      setAllowDownload(true);
      setDeadlineAt("");
      setItems([]);
      setGlobalError(null);
      setPartialFailureMessage(null);
      setUploadProgress(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Handle selecting multiple files from file picker or drag-and-drop
  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setGlobalError(null);
    setPartialFailureMessage(null);

    const newItems: BulkMaterialQueueItem[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];

      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        setGlobalError(
          `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)}MB. Maximum allowed file size is ${MAX_FILE_SIZE_MB}MB.`
        );
        return;
      }

      // Extract clean title from filename
      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ").trim();
      const autoTitle = cleanName ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1) : "Material Document";

      // Detect PDF vs DOCUMENT
      const isPdf = file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";
      const materialType: MaterialType = isPdf ? "PDF" : "DOCUMENT";

      newItems.push({
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}-${i}`,
        title: autoTitle,
        materialType,
        file,
        status: "PENDING",
      });
    }

    setItems((prev) => [...prev, ...newItems]);
  };

  // Add a new LINK item card manually
  const handleAddLinkItem = () => {
    setGlobalError(null);
    setPartialFailureMessage(null);
    setItems((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        title: "",
        materialType: "LINK",
        fileUrl: "",
        status: "PENDING",
      },
    ]);
  };

  // Remove individual item card from queue
  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Update specific item properties
  const handleUpdateItem = (id: string, updates: Partial<BulkMaterialQueueItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates, error: undefined } : item))
    );
  };

  // Process Batch Upload sequentially using POST /api/materials (1 request per material)
  const handleStartUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);
    setPartialFailureMessage(null);

    // Common Field Validations
    if (!category) {
      setGlobalError("Please choose a material category.");
      return;
    }
    if (!selectedCourseId) {
      setGlobalError("Please select a Course.");
      return;
    }
    if (!moduleId || Number(moduleId) <= 0) {
      setGlobalError("A valid Module is required.");
      return;
    }
    if (!batchId || Number(batchId) <= 0) {
      setGlobalError("A valid Batch is required.");
      return;
    }

    // Filter target items (pending or failed)
    const targetItems = items.filter((item) => item.status === "PENDING" || item.status === "FAILED");

    if (items.length === 0) {
      setGlobalError("Please add at least one material to upload.");
      return;
    }

    if (targetItems.length === 0) {
      // All items are already successful
      onClose();
      if (onSubmitSuccess) onSubmitSuccess();
      return;
    }

    setIsSubmitting(true);
    let successCount = 0;
    let failureCount = 0;

    const totalToUpload = targetItems.length;
    setUploadProgress({ current: 0, total: totalToUpload });

    for (let index = 0; index < targetItems.length; index++) {
      const target = targetItems[index];
      setUploadProgress({ current: index + 1, total: totalToUpload });

      // Validate individual item before submitting
      if (!target.title.trim()) {
        setItems((prev) =>
          prev.map((i) => (i.id === target.id ? { ...i, status: "FAILED", error: "Title is required." } : i))
        );
        failureCount++;
        continue;
      }

      if (target.materialType === "LINK") {
        const trimmedUrl = (target.fileUrl || "").trim();
        if (!trimmedUrl) {
          setItems((prev) =>
            prev.map((i) => (i.id === target.id ? { ...i, status: "FAILED", error: "External URL is required for LINK type." } : i))
          );
          failureCount++;
          continue;
        }
        if (!/^https?:\/\/.+/i.test(trimmedUrl)) {
          setItems((prev) =>
            prev.map((i) =>
              i.id === target.id
                ? { ...i, status: "FAILED", error: "Enter a valid HTTP or HTTPS URL (e.g. https://bnf.nice.org.uk)." }
                : i
            )
          );
          failureCount++;
          continue;
        }
      } else {
        // PDF or DOCUMENT
        if (!target.file) {
          setItems((prev) =>
            prev.map((i) =>
              i.id === target.id ? { ...i, status: "FAILED", error: `A valid ${target.materialType} file is required.` } : i
            )
          );
          failureCount++;
          continue;
        }
      }

      // Set status to UPLOADING
      setItems((prev) =>
        prev.map((i) => (i.id === target.id ? { ...i, status: "UPLOADING", error: undefined } : i))
      );

      try {
        await createMaterial({
          moduleId: Number(moduleId),
          batchId: Number(batchId),
          category,
          materialType: target.materialType,
          title: target.title.trim(),
          description: description.trim() || undefined,
          file: target.file,
          fileUrl: target.fileUrl?.trim(),
          allowDownload,
          visibility,
          status: visibility === "VISIBLE" ? "ACTIVE" : "INACTIVE",
          deadlineAt: deadlineAt ? new Date(deadlineAt).toISOString() : undefined,
        });

        // Mark SUCCESS
        setItems((prev) =>
          prev.map((i) => (i.id === target.id ? { ...i, status: "SUCCESS", error: undefined } : i))
        );
        successCount++;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to upload material.";
        setItems((prev) =>
          prev.map((i) => (i.id === target.id ? { ...i, status: "FAILED", error: message } : i))
        );
        failureCount++;
      }
    }

    setIsSubmitting(false);
    setUploadProgress(null);

    // Calculate final counts across full queue
    const currentQueue = items; // updated state in next render, but check counts
    if (failureCount === 0) {
      // 100% success! Refresh list once and close modal.
      if (onSubmitSuccess) onSubmitSuccess();
      onClose();
    } else {
      // Partial failure — keep modal open, show clear summary, allow "Retry Failed"
      setPartialFailureMessage(
        `${successCount} material(s) uploaded successfully. ${failureCount} failed. Please review errors and click "Retry Failed".`
      );
    }
  };

  const CategoryIcon = getMaterialCategoryIcon();

  const failedItems = items.filter((i) => i.status === "FAILED");
  const pendingItems = items.filter((i) => i.status === "PENDING");
  const successItems = items.filter((i) => i.status === "SUCCESS");

  const hasFailedOnly = failedItems.length > 0 && pendingItems.length === 0;
  const targetItemCount = hasFailedOnly ? failedItems.length : pendingItems.length + failedItems.length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Lecture Materials"
      subtitle="Select category & target cohort, then add one or multiple materials at once."
      maxWidth="xl"
    >
      <form onSubmit={handleStartUpload} className="space-y-4">
        {/* Global Error Alert */}
        {globalError && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg flex items-start gap-2 text-xs text-rose-800 dark:text-rose-300">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{globalError}</span>
          </div>
        )}

        {/* Partial Failure Summary Alert */}
        {partialFailureMessage && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-lg flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertCircleIcon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{partialFailureMessage}</span>
          </div>
        )}

        {/* STEP 1 — Material Category */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary text-on-primary text-[10px] font-bold mr-1.5">
              1
            </span>
            Material Category *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {MATERIAL_CATEGORIES.map((cat) => {
              const isSelected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  disabled={isSubmitting}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-start p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary dark:text-emerald-300 shadow-2xs ring-1 ring-primary dark:bg-primary/20"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                  }`}
                >
                  <span className="flex items-center gap-1.5 w-full">
                    <CategoryIcon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? "text-primary dark:text-emerald-400" : "text-slate-400"
                      }`}
                    />
                    <span className="text-[11px] font-semibold leading-tight">
                      {MATERIAL_CATEGORY_LABELS[cat]}
                    </span>
                    {isSelected && (
                      <CheckCircleIcon className="w-3.5 h-3.5 text-primary dark:text-emerald-400 ml-auto shrink-0" />
                    )}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight truncate w-full">
                    {MATERIAL_CATEGORY_DESCRIPTIONS[cat]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* STEP 2 — Course, Module & Batch Selectors */}
        <div
          className={`grid grid-cols-1 ${
            !isSingleModule && modules.length > 1 ? "sm:grid-cols-3" : "sm:grid-cols-2"
          } gap-3`}
        >
          {/* Select Course */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Course *
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => handleCourseChange(e.target.value ? Number(e.target.value) : "")}
              disabled={isSubmitting}
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary"
              required
            >
              <option value="">-- Choose a course --</option>
              {availableCourses.map((c, idx) => (
                <option key={`course-${c.courseId ?? idx}-${idx}`} value={c.courseId}>
                  {c.courseName}
                </option>
              ))}
            </select>
          </div>

          {/* Module Box: DYNAMICALLY HIDDEN when course has only 1 module (Single Unified Course) */}
          {!isSingleModule && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Module *
              </label>
              {modules.length > 0 ? (
                <select
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                  disabled={isSubmitting}
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                >
                  <option value="">-- Choose a module --</option>
                  {modules.map((m, idx) => (
                    <option key={`mod-${m.moduleId ?? idx}-${idx}`} value={m.moduleId}>
                      {m.moduleName}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  placeholder="Enter Module ID (e.g. 1)"
                  type="number"
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                  disabled={isSubmitting}
                  required
                />
              )}
            </div>
          )}

          {/* Target Cohort / Batch */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Cohort / Batch *
            </label>
            {availableBatches.length > 0 ? (
              <select
                value={batchId}
                onChange={(e) => handleBatchChange(e.target.value ? Number(e.target.value) : "")}
                disabled={isSubmitting}
                className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary"
                required
              >
                <option value="">-- Select a batch --</option>
                {availableBatches.map((b, idx) => (
                  <option key={`batch-${b.batchId ?? idx}-${idx}`} value={b.batchId}>
                    {b.batchName} ({b.status})
                  </option>
                ))}
              </select>
            ) : (
              <Input
                placeholder="Enter Batch ID (e.g. 1)"
                type="number"
                value={batchId}
                onChange={(e) => handleBatchChange(e.target.value ? Number(e.target.value) : "")}
                disabled={isSubmitting}
                required
              />
            )}
          </div>
        </div>

        {/* STEP 3 — Multi-Material Uploader & Cards Queue */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary text-on-primary text-[10px] font-bold mr-1.5">
                3
              </span>
              Materials to Upload ({items.length})
            </label>
            <div className="flex items-center gap-2">
              <input
                type="file"
                id="material-bulk-file-input"
                accept={FILE_ACCEPT_TYPES}
                multiple
                disabled={isSubmitting}
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
                className="hidden"
              />
              <label
                htmlFor="material-bulk-file-input"
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer ${
                  isSubmitting ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                <PlusIcon className="w-3.5 h-3.5 text-primary" />
                Add Files
              </label>
              <button
                type="button"
                onClick={handleAddLinkItem}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                <LinkIcon className="w-3.5 h-3.5 text-primary" />
                Add Link
              </button>
            </div>
          </div>

          {/* Multi-File Dropzone */}
          <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center hover:border-primary hover:bg-primary/5 transition-all">
            <input
              type="file"
              id="material-bulk-dropzone-input"
              accept={FILE_ACCEPT_TYPES}
              multiple
              disabled={isSubmitting}
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = "";
              }}
              className="hidden"
            />
            <label
              htmlFor="material-bulk-dropzone-input"
              className="cursor-pointer flex flex-col items-center"
            >
              <div className="w-8 h-8 rounded-full bg-primary/10 dark:bg-primary/20 text-primary dark:text-emerald-400 flex items-center justify-center mb-1.5">
                <PlusIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-primary dark:text-emerald-400 hover:underline">
                  Click to select multiple files
                </span>{" "}
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  or drop PDFs and documents here
                </span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-0.5">
                  Supports .pdf, .docx, .xlsx, .pptx, .txt • Max per file: {MAX_FILE_SIZE_MB}MB
                </span>
              </div>
            </label>
          </div>

          {/* Queued Cards List */}
          {items.length > 0 && (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {items.map((item, index) => {
                const isUploading = item.status === "UPLOADING";
                const isSuccess = item.status === "SUCCESS";
                const isFailed = item.status === "FAILED";

                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border transition-all space-y-2 ${
                      isSuccess
                        ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50"
                        : isFailed
                        ? "bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50"
                        : isUploading
                        ? "bg-sky-50/50 dark:bg-sky-950/20 border-sky-200 dark:border-sky-900/50 ring-1 ring-sky-300"
                        : "bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {/* Item Card Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500 w-4 text-center">
                          {index + 1}
                        </span>

                        {/* Delivery Format Select (PDF / DOCUMENT / LINK) */}
                        <select
                          value={item.materialType}
                          onChange={(e) =>
                            handleUpdateItem(item.id, { materialType: e.target.value as MaterialType })
                          }
                          disabled={isSubmitting || isSuccess}
                          className="border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800 focus:outline-none"
                        >
                          {BULK_ALLOWED_TYPES.map((t) => (
                            <option key={t.type} value={t.type}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Per-Item Status Badges */}
                      <div className="flex items-center gap-2">
                        {item.status === "PENDING" && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                            Pending
                          </span>
                        )}
                        {item.status === "UPLOADING" && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-300 flex items-center gap-1 animate-pulse">
                            Uploading...
                          </span>
                        )}
                        {item.status === "SUCCESS" && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                            <CheckCircleIcon className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            Uploaded
                          </span>
                        )}
                        {item.status === "FAILED" && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-300 flex items-center gap-1">
                            <AlertCircleIcon className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                            Failed
                          </span>
                        )}

                        {/* Remove Control (disabled when uploading or success) */}
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          disabled={isSubmitting || isSuccess}
                          className="p-1 rounded-md text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2Icon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Card Content Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        placeholder="Material Title *"
                        value={item.title}
                        onChange={(e) => handleUpdateItem(item.id, { title: e.target.value })}
                        disabled={isSubmitting || isSuccess}
                        required
                        className="py-1 text-xs"
                      />

                      {item.materialType === "LINK" ? (
                        <Input
                          placeholder="External URL (https://...) *"
                          value={item.fileUrl || ""}
                          onChange={(e) => handleUpdateItem(item.id, { fileUrl: e.target.value })}
                          disabled={isSubmitting || isSuccess}
                          leftIcon={<LinkIcon className="w-3.5 h-3.5 text-slate-400" />}
                          required
                          className="py-1 text-xs"
                        />
                      ) : (
                        <div className="flex items-center justify-between px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-xs">
                          <span className="truncate text-slate-600 dark:text-slate-300 max-w-[200px]" title={item.file?.name}>
                            {item.file ? item.file.name : "No file attached"}
                          </span>
                          {item.file && (
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono ml-2 shrink-0">
                              ({(item.file.size / (1024 * 1024)).toFixed(2)} MB)
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Card-Level Error Display */}
                    {item.error && (
                      <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1 pt-0.5">
                        <AlertCircleIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.error}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* STEP 4 — Common Description & Access Settings */}
        <div className="space-y-3 pt-1">
          {/* Optional Description */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Description / Syllabus Notes <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              placeholder="Additional details for enrolled candidates..."
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Visibility Toggle */}
            <button
              type="button"
              onClick={() => setVisibility((prev) => (prev === "VISIBLE" ? "HIDDEN" : "VISIBLE"))}
              disabled={isSubmitting}
              aria-pressed={visibility === "VISIBLE"}
              className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                visibility === "VISIBLE"
                  ? "bg-primary/10 border-primary/30 dark:bg-primary/20"
                  : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
              }`}
            >
              <div className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    visibility === "VISIBLE" ? "bg-primary text-on-primary" : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                  }`}
                >
                  {visibility === "VISIBLE" ? <EyeIcon className="w-3.5 h-3.5" /> : <EyeOffIcon className="w-3.5 h-3.5" />}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block leading-snug">
                    {visibility === "VISIBLE" ? "Visible to Students" : "Hidden from Students"}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                    {visibility === "VISIBLE" ? "Enrolled candidates can access" : "Only administrators can view"}
                  </span>
                </div>
              </div>
            </button>

            {/* Download Access Toggle */}
            <button
              type="button"
              onClick={() => setAllowDownload((prev) => !prev)}
              disabled={isSubmitting}
              aria-pressed={allowDownload}
              className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                allowDownload
                  ? "bg-primary/10 border-primary/30 dark:bg-primary/20"
                  : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
              }`}
            >
              <div className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    allowDownload ? "bg-primary text-on-primary" : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                  }`}
                >
                  {allowDownload ? <DownloadIcon className="w-3.5 h-3.5" /> : <LockIcon className="w-3.5 h-3.5" />}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block leading-snug">
                    {allowDownload ? "Downloads Allowed" : "Downloads Blocked"}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                    {allowDownload ? "Candidates can save local copy" : "Viewable in browser only"}
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Real-time Upload Progress Bar */}
        {uploadProgress && (
          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Uploading {uploadProgress.current} of {uploadProgress.total}...</span>
              <span>{Math.round((uploadProgress.current / uploadProgress.total) * 100)}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300 ease-out"
                style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Sticky Action Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-slate-900 pt-3 pb-0.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 z-10">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={
              isSubmitting ||
              !category ||
              !selectedCourseId ||
              (!isSingleModule && !moduleId) ||
              !batchId ||
              items.length === 0 ||
              (targetItemCount === 0 && successItems.length > 0)
            }
            className="cursor-pointer"
          >
            {isSubmitting
              ? uploadProgress
                ? `Uploading (${uploadProgress.current}/${uploadProgress.total})...`
                : "Uploading..."
              : hasFailedOnly
              ? `Retry ${failedItems.length} Failed Material${failedItems.length > 1 ? "s" : ""}`
              : items.length === 1
              ? "Upload Material"
              : `Upload ${items.length} Materials`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
