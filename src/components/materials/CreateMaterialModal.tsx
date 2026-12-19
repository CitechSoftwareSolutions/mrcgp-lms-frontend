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
  MATERIAL_TYPE_LABELS,
  MATERIAL_TYPE_DESCRIPTIONS,
  MATERIAL_TYPE_ACCEPT,
  CATEGORY_ALLOWED_TYPES,
  isFileBackedType,
  formatAudience,
  StudentTeam,
} from "../../types/material.types";
import { MaterialAudiencePicker } from "./MaterialAudiencePicker";
import { getCourseTeams } from "../../utils/course";
import {
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LinkIcon,
  DownloadIcon,
  LockIcon,
  Trash2Icon,
  PlusIcon,
} from "../ui/Icons";
import { getMaterialTypeIcon } from "./materialDisplay";
import { UISelect } from "../common/UISelect";
import { UIDatePicker } from "../common/UIDatePicker";
import { getCourses } from "../../services/course.service";
import { getBatches } from "../../services/batch.service";
import { createMaterialsBulk } from "../../services/material.service";
import { apiRequest } from "../../services/api";
import { Course, ModuleContentType, moduleHolds } from "../../types/course.types";
import { Batch } from "../../types/batch.types";

interface CreateMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateMaterialInput) => Promise<void>;
  onBulkSubmit?: (data: CreateMaterialBulkInput) => Promise<void>;
  /** Start on this course and module (the one the admin is looking at). */
  initialCourseId?: number;
  initialModuleId?: number;
}

// The hosting platform refuses request bodies over 4.5 MB
const MAX_FILE_SIZE_MB = 4;

export function CreateMaterialModal({
  isOpen,
  onClose,
  onSubmit,
  onBulkSubmit,
  initialCourseId,
  initialModuleId,
}: CreateMaterialModalProps) {
  // Step 1: Material Category & Delivery Type
  const [category, setCategory] = useState<MaterialCategory | null>(null);
  const [materialType, setMaterialType] = useState<MaterialType | null>(null);

  // Common metadata fields
  const [description, setDescription] = useState("");
  const [moduleId, setModuleId] = useState<number | "">("");
  const [batchId, setBatchId] = useState<number | "">("");
  const [selectedCourseId, setSelectedCourseId] = useState<number | "">("");
  const [visibility, setVisibility] = useState<MaterialVisibility>("VISIBLE");
  const [allowDownload, setAllowDownload] = useState(true);
  const [deadlineAt, setDeadlineAt] = useState("");

  // Where it goes: one batch, or several batches of the course at once
  const [targetMode, setTargetMode] = useState<"BATCH" | "COURSE">("BATCH");
  const [selectedBatchIds, setSelectedBatchIds] = useState<number[]>([]);
  // Who in those batches may see it. [] means everyone
  const [audienceTeams, setAudienceTeams] = useState<StudentTeam[]>([]);

  // Multi-material bulk queue state
  const [queuedItems, setQueuedItems] = useState<BulkMaterialQueueItem[]>([]);

  // Single-item fallback inputs (when queue is empty or for Link/Text types)
  const [singleTitle, setSingleTitle] = useState("");
  const [singleFileUrl, setSingleFileUrl] = useState("");
  const [singleTextContent, setSingleTextContent] = useState("");

  // Domain data options
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [modules, setModules] = useState<{ moduleId: number; moduleName: string }[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Opened from inside a course or module: start there. The module is applied
  // once that course's modules have loaded.
  const pendingModuleIdRef = React.useRef<number | null>(null);
  const [openedFor, setOpenedFor] = useState(false);
  if (isOpen && !openedFor) {
    setOpenedFor(true);
    if (initialCourseId) {
      setSelectedCourseId(initialCourseId);
    }
  }
  if (!isOpen && openedFor) setOpenedFor(false);
  useEffect(() => {
    pendingModuleIdRef.current = isOpen && initialModuleId ? initialModuleId : null;
  }, [isOpen, initialModuleId]);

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
    // The chosen batches and the teams only mean something within their
    // course, so neither carries over.
    setSelectedBatchIds([]);
    setAudienceTeams([]);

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
        setAudienceTeams([]);
      }
    }
  };

  const selectedCourse = courses.find((c) => Number(c.courseId) === Number(selectedCourseId));

  // Teams the selected course offers (its Online/Physical x Individual/Group prices)
  const courseTeams = getCourseTeams(selectedCourse);
  const courseBatches = selectedCourseId
    ? batches.filter((b) => Number(b.courseId) === Number(selectedCourseId))
    : [];
  const allCourseBatchesSelected =
    courseBatches.length > 0 && courseBatches.every((b) => selectedBatchIds.includes(Number(b.batchId)));

  const toggleTargetBatch = (id: number) => {
    setSelectedBatchIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // The batch(es) the upload goes to (empty means course-wide for all current & future batches)
  const targetBatchIds = targetMode === "COURSE" ? selectedBatchIds : batchId ? [Number(batchId)] : [];

  // Fetch modules when course changes
  // REQUIREMENT 1: If course has only 1 module (single unified course), auto-assign moduleId!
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
        const res = await apiRequest<{ data: Array<{ moduleId: number; moduleName: string; contentType?: ModuleContentType }> }>(
          `/api/courses/${selectedCourseId}/modules`
        );
        // Only the modules that hold materials
        const list = (res.data || []).filter((m) => moduleHolds(m, "MATERIALS"));
        if (isMounted && list.length > 0) {
          setModules(list);
          const pending = pendingModuleIdRef.current;
          pendingModuleIdRef.current = null;
          if (list.length === 1) {
            // SINGLE UNIFIED COURSE: Auto-select single module ID
            setModuleId(list[0].moduleId);
          } else if (pending && list.some((m) => m.moduleId === pending)) {
            setModuleId(pending);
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

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setCategory(null);
      setMaterialType(null);
      setDescription("");
      setSelectedCourseId("");
      setBatchId("");
      setModuleId("");
      setQueuedItems([]);
      setSingleTitle("");
      setSingleFileUrl("");
      setSingleTextContent("");
      setDeadlineAt("");
      setTargetMode("BATCH");
      setSelectedBatchIds([]);
      setAudienceTeams([]);
      setVisibility("VISIBLE");
      setAllowDownload(true);
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Picking a category resets the format choice
  const handleCategorySelect = (nextCategory: MaterialCategory) => {
    setCategory(nextCategory);
    setErrorMessage(null);

    const allowed = CATEGORY_ALLOWED_TYPES[nextCategory];
    if (materialType && !allowed.includes(materialType)) {
      setMaterialType(null);
      setQueuedItems([]);
      setSingleFileUrl("");
      setSingleTextContent("");
    }
  };

  const handleTypeSelect = (nextType: MaterialType) => {
    setMaterialType(nextType);
    setQueuedItems([]);
    setErrorMessage(null);
  };

  const allowedTypes = category ? CATEGORY_ALLOWED_TYPES[category] : [];
  const accept = materialType ? MATERIAL_TYPE_ACCEPT[materialType] : undefined;

  // Handle multi-file selection from input
  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMessage(null);

    const newItems: BulkMaterialQueueItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        setErrorMessage(
          `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)}MB. Maximum allowed file size is ${MAX_FILE_SIZE_MB}MB.`
        );
        return;
      }

      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
      const autoTitle = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

      newItems.push({
        id: `${Date.now()}-${Math.random()}-${i}`,
        file,
        title: autoTitle,
      });
    }

    setQueuedItems((prev) => [...prev, ...newItems]);
  };

  // Remove item from queue
  const handleRemoveQueuedItem = (id: string) => {
    setQueuedItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Update item title in queue
  const handleUpdateQueuedTitle = (id: string, newTitle: string) => {
    setQueuedItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, title: newTitle } : item))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!category) {
      setErrorMessage("Please choose a material category first.");
      return;
    }
    if (!materialType) {
      setErrorMessage("Please choose how this material will be delivered.");
      return;
    }
    if (!selectedCourseId) {
      setErrorMessage("Please select a Course.");
      return;
    }
    if (!moduleId || Number(moduleId) <= 0) {
      setErrorMessage("A valid Module is required.");
      return;
    }

    // Determine payload items
    let finalItems: BulkMaterialQueueItem[] = [];

    if (materialType === "LINK") {
      const trimmed = singleFileUrl.trim();
      if (!trimmed) {
        setErrorMessage("Please provide a valid external resource URL.");
        return;
      }
      if (!/^https?:\/\/.+/i.test(trimmed)) {
        setErrorMessage("Please enter a valid HTTP or HTTPS URL (e.g. https://bnf.nice.org.uk).");
        return;
      }
      if (!singleTitle.trim()) {
        setErrorMessage("Material title is required.");
        return;
      }
      finalItems = [{ id: "link-1", title: singleTitle.trim(), fileUrl: trimmed }];
    } else if (materialType === "TEXT") {
      if (!singleTextContent.trim()) {
        setErrorMessage("Please type the summary points. They are converted into a PDF for students.");
        return;
      }
      if (!singleTitle.trim()) {
        setErrorMessage("Material title is required.");
        return;
      }
      finalItems = [{ id: "text-1", title: singleTitle.trim(), textContent: singleTextContent }];
    } else {
      // File-backed types (PDF, DOCUMENT, IMAGE)
      if (queuedItems.length === 0) {
        setErrorMessage(`Please select at least one ${MATERIAL_TYPE_LABELS[materialType].toLowerCase()} to upload.`);
        return;
      }

      // Validate all items in queue
      for (const item of queuedItems) {
        if (!item.title.trim()) {
          setErrorMessage(`Title is required for file "${item.file?.name || 'uploaded file'}".`);
          return;
        }
      }
      finalItems = queuedItems;
    }

    setIsSubmitting(true);
    try {
      if (finalItems.length === 1 && !isFileBackedType(materialType)) {
        // Single non-file submit (or backwards compatible single upload)
        await onSubmit({
          moduleId: Number(moduleId),
          ...(targetBatchIds.length > 0 ? { batchId: targetBatchIds[0] } : {}),
          ...(targetMode === "COURSE" && targetBatchIds.length > 0 ? { batchIds: targetBatchIds } : {}),
          audienceTeams,
          category,
          materialType,
          title: finalItems[0].title,
          description: description.trim() || undefined,
          file: finalItems[0].file,
          fileUrl: finalItems[0].fileUrl,
          textContent: finalItems[0].textContent,
          allowDownload,
          visibility,
          status: visibility === "VISIBLE" ? "ACTIVE" : "INACTIVE",
          deadlineAt: deadlineAt ? new Date(`${deadlineAt}T23:59:59`).toISOString() : undefined,
        });
      } else {
        // Bulk or multi-file creation
        const bulkPayload: CreateMaterialBulkInput = {
          moduleId: Number(moduleId),
          ...(targetBatchIds.length > 0 ? { batchId: targetBatchIds[0] } : {}),
          ...(targetMode === "COURSE" && targetBatchIds.length > 0 ? { batchIds: targetBatchIds } : {}),
          audienceTeams,
          category,
          materialType,
          description: description.trim() || undefined,
          allowDownload,
          visibility,
          status: visibility === "VISIBLE" ? "ACTIVE" : "INACTIVE",
          deadlineAt: deadlineAt ? new Date(`${deadlineAt}T23:59:59`).toISOString() : undefined,
          items: finalItems,
        };

        if (onBulkSubmit) {
          await onBulkSubmit(bulkPayload);
        } else {
          await createMaterialsBulk(bulkPayload);
        }
      }

      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Failed to save material(s). Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Material"
      subtitle="Add notes, guidelines or files to a course module. You can upload several files at once."
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {errorMessage && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg flex items-start gap-2 text-xs text-rose-800 dark:text-rose-300">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 1. What is being uploaded */}
        <FormSection step={1} title="Material" hint="What you are uploading">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UISelect
              label="Category"
              required
              value={category ?? ""}
              placeholder="Choose a category"
              onChange={(e) => e.target.value && handleCategorySelect(e.target.value as MaterialCategory)}
              options={MATERIAL_CATEGORIES.map((cat) => ({
                value: cat,
                label: MATERIAL_CATEGORY_LABELS[cat],
                sublabel: MATERIAL_CATEGORY_DESCRIPTIONS[cat],
              }))}
            />
            <UISelect
              label="Content type"
              required
              disabled={!category}
              value={materialType ?? ""}
              placeholder={category ? "Choose a content type" : "Pick a category first"}
              onChange={(e) => e.target.value && handleTypeSelect(e.target.value as MaterialType)}
              options={allowedTypes.map((type) => {
                const Icon = getMaterialTypeIcon(type);
                return {
                  value: type,
                  label: MATERIAL_TYPE_LABELS[type],
                  sublabel: MATERIAL_TYPE_DESCRIPTIONS[type],
                  icon: <Icon className="w-4 h-4 text-slate-400" />,
                };
              })}
            />
          </div>
        </FormSection>

        {/* 2. Where it goes and who sees it */}
        <FormSection step={2} title="Where it goes" hint="Course, module and the students who can see it">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Send to <span className="text-rose-500 font-bold">*</span>
            </span>
            <div className="inline-flex self-start rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/60 p-1">
              {([
                ["BATCH", "One batch"],
                ["COURSE", "Several batches"],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setTargetMode(mode);
                    setErrorMessage(null);
                  }}
                  aria-pressed={targetMode === mode}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    targetMode === mode
                      ? "bg-white dark:bg-slate-900 text-primary dark:text-emerald-300 shadow-2xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              !isSingleModule && targetMode === "BATCH"
                ? "sm:grid-cols-3"
                : !isSingleModule || targetMode === "BATCH"
                  ? "sm:grid-cols-2"
                  : ""
            }`}
          >
            <UISelect
              label="Course"
              required
              searchable
              searchPlaceholder="Search courses..."
              value={selectedCourseId}
              placeholder="Choose a course"
              onChange={(e) => handleCourseChange(e.target.value ? Number(e.target.value) : "")}
              options={availableCourses.map((c) => ({ value: c.courseId, label: c.courseName }))}
            />

            {/* A one-module course has nothing to choose here */}
            {!isSingleModule &&
              (modules.length > 0 ? (
                <UISelect
                  label="Module"
                  required
                  disabled={!selectedCourseId}
                  value={moduleId}
                  placeholder={selectedCourseId ? "Choose a module" : "Pick a course first"}
                  onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                  options={modules.map((m) => ({ value: m.moduleId, label: m.moduleName }))}
                />
              ) : (
                <Input
                  label="Module ID *"
                  placeholder="e.g. 1"
                  type="number"
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                  required
                />
              ))}

            {targetMode === "BATCH" &&
              (availableBatches.length > 0 ? (
                <UISelect
                  label="Batch"
                  searchable
                  searchPlaceholder="Search batches..."
                  value={batchId}
                  placeholder="Choose a batch"
                  onChange={(e) => handleBatchChange(e.target.value ? Number(e.target.value) : "")}
                  options={availableBatches.map((b) => ({
                    value: b.batchId,
                    label: b.batchName,
                    sublabel: b.status,
                  }))}
                />
              ) : (
                <Input
                  label="Batch ID"
                  placeholder="e.g. 1"
                  type="number"
                  value={batchId}
                  onChange={(e) => handleBatchChange(e.target.value ? Number(e.target.value) : "")}
                />
              ))}
          </div>

          {/* Course-wide upload: pick the batches */}
          {targetMode === "COURSE" && selectedCourseId && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Batches <span className="text-rose-500 font-bold">*</span>
                </span>
                {courseBatches.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedBatchIds(allCourseBatchesSelected ? [] : courseBatches.map((b) => Number(b.batchId)))
                    }
                    className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                  >
                    {allCourseBatchesSelected ? "Clear all" : "Select all"}
                  </button>
                )}
              </div>
              {courseBatches.length === 0 ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">This course has no batches yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                  {courseBatches.map((b) => {
                    const checked = selectedBatchIds.includes(Number(b.batchId));
                    return (
                      <label
                        key={`target-batch-${b.batchId}`}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? "border-primary/60 bg-primary/5 text-slate-900 dark:text-white"
                            : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTargetBatch(Number(b.batchId))}
                          className="w-3.5 h-3.5 rounded accent-primary"
                        />
                        <span className="truncate">
                          {b.batchName} <span className="text-slate-400">({b.status})</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {selectedCourseId && (
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Who can see it <span className="text-rose-500 font-bold">*</span>
              </span>
              <MaterialAudiencePicker availableTeams={courseTeams} value={audienceTeams} onChange={setAudienceTeams} />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 m-0">
                Visible to: <strong>{formatAudience(audienceTeams)}</strong>
                {targetMode === "COURSE" && selectedBatchIds.length > 0
                  ? ` in ${selectedBatchIds.length} batch${selectedBatchIds.length === 1 ? "" : "es"}`
                  : ""}
                .
              </p>
            </div>
          )}
        </FormSection>

        {/* 3. The content itself */}
        <FormSection step={3} title="Content" hint={materialType ? MATERIAL_TYPE_DESCRIPTIONS[materialType] : "Choose a content type first"}>
          {!materialType && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
              Pick a category and content type above to add the material.
            </p>
          )}

          {materialType === "LINK" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Title *"
                placeholder="e.g. Clinical Guidelines for Cardiovascular Medicine"
                value={singleTitle}
                onChange={(e) => setSingleTitle(e.target.value)}
                required
              />
              <Input
                label="Link *"
                placeholder="https://example.com/reference-guidelines"
                value={singleFileUrl}
                onChange={(e) => setSingleFileUrl(e.target.value)}
                leftIcon={<LinkIcon className="w-4 h-4 text-slate-400" />}
                required
              />
            </div>
          )}

          {materialType === "TEXT" && (
            <>
              <Input
                label="Title *"
                placeholder="e.g. Summary of Hypertension NICE Guidelines"
                value={singleTitle}
                onChange={(e) => setSingleTitle(e.target.value)}
                required
              />
              <div>
                <label
                  htmlFor="material-text-content"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Point-wise summary <span className="text-rose-500 font-bold">*</span>
                </label>
                <textarea
                  id="material-text-content"
                  value={singleTextContent}
                  onChange={(e) => setSingleTextContent(e.target.value)}
                  rows={7}
                  placeholder={
                    "Key points:\n- First point\n- Second point\n\nMonitoring:\n1. Recheck at 4 weeks\n2. Annual bloods"
                  }
                  className={`${FIELD_CLASS} font-mono leading-relaxed resize-y`}
                  required
                />
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                  Lines starting with <code className="font-mono">-</code>, <code className="font-mono">*</code> or{" "}
                  <code className="font-mono">1.</code> become bullets. Students get this as a PDF.
                </span>
              </div>
            </>
          )}

          {materialType && isFileBackedType(materialType) && (
            <div className="space-y-3">
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-5 text-center bg-white dark:bg-slate-800/40 hover:border-primary hover:bg-primary/5 transition-all">
                <input
                  type="file"
                  id="material-multi-file-input"
                  accept={accept}
                  multiple
                  onChange={(e) => {
                    handleFilesSelected(e.target.files);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                <label htmlFor="material-multi-file-input" className="cursor-pointer flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-primary/10 dark:bg-primary/20 text-primary dark:text-emerald-400 flex items-center justify-center mb-2">
                    <PlusIcon className="w-5 h-5" />
                  </div>
                  <span className="text-xs">
                    <span className="font-semibold text-primary dark:text-emerald-400">Choose files</span>{" "}
                    <span className="text-slate-500 dark:text-slate-400">to upload one or several materials</span>
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 block mt-1">
                    Up to {MAX_FILE_SIZE_MB} MB per file ({accept})
                  </span>
                </label>
              </div>

              {queuedItems.length > 0 && (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                    <span>Files to upload ({queuedItems.length})</span>
                    <button
                      type="button"
                      onClick={() => setQueuedItems([])}
                      className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline font-normal cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>

                  {queuedItems.map((item, index) => {
                    const TypeIcon = getMaterialTypeIcon(materialType);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60"
                      >
                        <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500 w-4 text-center">
                          {index + 1}
                        </span>
                        <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                          <TypeIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                          <Input
                            placeholder="Material title"
                            value={item.title}
                            onChange={(e) => handleUpdateQueuedTitle(item.id, e.target.value)}
                            required
                            className="py-1 text-xs"
                          />
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate" title={item.file?.name}>
                            {item.file?.name} ({((item.file?.size || 0) / (1024 * 1024)).toFixed(2)} MB)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveQueuedItem(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                          title="Remove this file"
                        >
                          <Trash2Icon className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Description <span className="text-slate-400 dark:text-slate-500 font-normal">(optional)</span>
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Anything students should know about this material..."
              className={FIELD_CLASS}
            />
          </div>
        </FormSection>

        {/* 4. Access */}
        <FormSection step={4} title="Access" hint="Visibility, downloads and an optional end date">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ToggleRow
              checked={visibility === "VISIBLE"}
              onToggle={() => setVisibility((prev) => (prev === "VISIBLE" ? "HIDDEN" : "VISIBLE"))}
              icon={visibility === "VISIBLE" ? <EyeIcon className="w-4 h-4" /> : <EyeOffIcon className="w-4 h-4" />}
              title={visibility === "VISIBLE" ? "Visible to students" : "Hidden from students"}
              hint={visibility === "VISIBLE" ? "Enrolled students can open it" : "Only admins can see it"}
            />
            <ToggleRow
              checked={allowDownload}
              onToggle={() => setAllowDownload((prev) => !prev)}
              icon={allowDownload ? <DownloadIcon className="w-4 h-4" /> : <LockIcon className="w-4 h-4" />}
              title={allowDownload ? "Downloads allowed" : "Downloads blocked"}
              hint={allowDownload ? "Students can save a copy" : "PDFs and images can still be viewed on screen"}
            />
          </div>
          <div className="sm:w-1/2 sm:pr-1.5">
            <UIDatePicker
              label="Available until (optional)"
              value={deadlineAt}
              disablePast
              placeholder="No end date"
              onChange={(e) => setDeadlineAt(e.target.value)}
              onClear={() => setDeadlineAt("")}
              helperText="Students stop seeing it after this day."
            />
          </div>
        </FormSection>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-slate-900 pt-3 pb-0.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 z-10">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className="cursor-pointer">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting || !category || !materialType || !selectedCourseId || (!isSingleModule && !moduleId)}
            className="cursor-pointer"
          >
            {isSubmitting
              ? "Saving..."
              : queuedItems.length > 1
                ? `Upload ${queuedItems.length} materials`
                : "Save material"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

const FIELD_CLASS =
  "w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 shadow-2xs focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary";

/** One numbered part of the form. */
function FormSection({
  step,
  title,
  hint,
  children,
}: {
  step: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
      <header className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200/70 dark:border-slate-800">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary text-on-primary text-[10px] font-bold shrink-0">
          {step}
        </span>
        <div className="min-w-0">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white m-0 leading-tight">{title}</h4>
          {hint && <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0 leading-tight mt-0.5">{hint}</p>}
        </div>
      </header>
      <div className="p-4 space-y-4">{children}</div>
    </section>
  );
}

/** An on/off setting with a short explanation. */
function ToggleRow({
  checked,
  onToggle,
  icon,
  title,
  hint,
}: {
  checked: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
        checked
          ? "bg-primary/10 border-primary/30 dark:bg-primary/20 dark:border-primary/40"
          : "bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
      }`}
    >
      <span className="flex items-center gap-3 min-w-0">
        <span
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
            checked ? "bg-primary text-on-primary" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
          }`}
        >
          {icon}
        </span>
        <span className="min-w-0">
          <span className="text-xs font-bold text-slate-900 dark:text-white block leading-snug">{title}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">{hint}</span>
        </span>
      </span>
      <span
        className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-200 shrink-0 ${
          checked ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
        }`}
      >
        <span
          className={`block w-4.5 h-4.5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ${
            checked ? "translate-x-4.5" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}
