import React, { useState, useEffect } from "react";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { CreateMaterialInput, MaterialType, MaterialVisibility } from "../../types/material.types";
import { FileTextIcon, LinkIcon, AlertCircleIcon, EyeIcon, EyeOffIcon } from "../ui/Icons";
import { getCourses } from "../../services/course.service";
import { getBatches } from "../../services/batch.service";
import { apiRequest } from "../../services/api";
import { Course } from "../../types/course.types";
import { Batch } from "../../types/batch.types";

interface CreateMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateMaterialInput) => Promise<void>;
}

export function CreateMaterialModal({
  isOpen,
  onClose,
  onSubmit,
}: CreateMaterialModalProps) {
  const [materialType, setMaterialType] = useState<MaterialType>("PDF");
  const [title, setTitle] = useState("");
  const [moduleId, setModuleId] = useState<number | "">("");
  const [batchId, setBatchId] = useState<number | "">("");
  const [selectedCourseId, setSelectedCourseId] = useState<number | "">("");
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState("");
  const [visibility, setVisibility] = useState<MaterialVisibility>("VISIBLE");
  const [deadlineAt, setDeadlineAt] = useState("");

  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [modules, setModules] = useState<{ moduleId: number; moduleName: string }[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load available Courses and Batches when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function loadOptions() {
      setIsLoadingOptions(true);
      try {
        const [courseList, batchList] = await Promise.all([
          getCourses().catch(() => []),
          getBatches().catch(() => []),
        ]);
        if (isMounted) {
          setCourses(courseList);
          setBatches(batchList);
        }
      } finally {
        if (isMounted) setIsLoadingOptions(false);
      }
    }

    loadOptions();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Two-way dependent filtering:
  // 1. Available batches filtered by course
  const availableBatches = selectedCourseId
    ? batches.filter((b) => Number(b.courseId) === Number(selectedCourseId))
    : batches;

  // 2. Available courses filtered by batch
  const selectedBatch = batches.find((b) => Number(b.batchId) === Number(batchId));
  const availableCourses = selectedBatch && selectedBatch.courseId
    ? courses.filter((c) => Number(c.courseId) === Number(selectedBatch.courseId))
    : courses;

  // Handler when user selects a Course: auto-filters available batches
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

  // Handler when user selects a Batch: auto-filters/sets suitable course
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

  // Update modules when course changes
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
          setModuleId("");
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
      setTitle("");
      setSelectedCourseId("");
      setBatchId("");
      setModuleId("");
      setFile(null);
      setFileUrl("");
      setDeadlineAt("");
      setVisibility("VISIBLE");
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Form validations
    if (!title.trim()) {
      setErrorMessage("Material title is required.");
      return;
    }
    if (!moduleId || Number(moduleId) <= 0) {
      setErrorMessage("A valid Module is required.");
      return;
    }
    if (!batchId || Number(batchId) <= 0) {
      setErrorMessage("A valid Batch is required.");
      return;
    }

    if (materialType === "LINK") {
      if (!fileUrl.trim()) {
        setErrorMessage("Please provide a valid external resource URL.");
        return;
      }
      try {
        new URL(fileUrl.trim());
      } catch {
        setErrorMessage("Please enter a valid HTTP or HTTPS URL (e.g. https://bnf.nice.org.uk).");
        return;
      }
    } else {
      // PDF or DOCUMENT
      if (!file) {
        setErrorMessage(`Please select a ${materialType === "PDF" ? "PDF" : "document"} file to upload.`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        moduleId: Number(moduleId),
        batchId: Number(batchId),
        materialType,
        title: title.trim(),
        file: file || undefined,
        fileUrl: materialType === "LINK" ? fileUrl.trim() : undefined,
        visibility,
        status: visibility === "VISIBLE" ? "ACTIVE" : "INACTIVE",
        deadlineAt: deadlineAt ? new Date(deadlineAt).toISOString() : undefined,
      });
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Failed to create material. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const allowedExtensions =
    materialType === "PDF" ? ".pdf" : ".docx,.doc,.xlsx,.xls,.pptx,.ppt,.txt,.csv,.rtf,.zip";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Lecture Material"
      subtitle="Add academic notes, guideline PDFs, documents, or external web links."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2 text-xs text-rose-800">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Material Type Selection (VIDEO strictly excluded) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Material Category &amp; Type *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { type: "SHORT_NOTE" as MaterialType, label: "Short Note", icon: FileTextIcon },
              { type: "NICE_SUMMARY" as MaterialType, label: "NICE Summary", icon: FileTextIcon },
              { type: "LECTURE_MATERIALS" as MaterialType, label: "Lecture Materials", icon: FileTextIcon },
              { type: "RECORDINGS" as MaterialType, label: "Recordings", icon: LinkIcon },
              { type: "PDF" as MaterialType, label: "PDF Document", icon: FileTextIcon },
              { type: "DOCUMENT" as MaterialType, label: "Office Document", icon: FileTextIcon },
              { type: "LINK" as MaterialType, label: "External Link", icon: LinkIcon },
            ].map(({ type, label, icon: Icon }) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setMaterialType(type);
                  setFile(null);
                  setErrorMessage(null);
                }}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                  materialType === type
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold shadow-2xs ring-1 ring-emerald-600"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                <Icon className={`w-4 h-4 mb-1 ${materialType === type ? "text-emerald-700" : "text-slate-400"}`} />
                <span className="text-[11px] font-medium leading-tight">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Title */}
        <Input
          label="Material Title *"
          placeholder="e.g. Clinical Guidelines for Cardiovascular Medicine"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        {/* Course & Module Selectors with 2-way Filtering */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Course
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => handleCourseChange(e.target.value ? Number(e.target.value) : "")}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="">-- Choose a course --</option>
              {availableCourses.map((c, idx) => (
                <option key={`course-${c.courseId ?? idx}-${idx}`} value={c.courseId}>
                  {c.courseName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Module *
            </label>
            {modules.length > 0 ? (
              <select
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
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
                required
              />
            )}
          </div>
        </div>

        {/* Batch Selection with 2-Way Filter */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Target Cohort / Batch *
          </label>
          {availableBatches.length > 0 ? (
            <select
              value={batchId}
              onChange={(e) => handleBatchChange(e.target.value ? Number(e.target.value) : "")}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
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
              required
            />
          )}
        </div>

        {/* File Upload or URL Input */}
        {materialType === "LINK" ? (
          <Input
            label="External Resource URL *"
            placeholder="https://example.com/reference-guidelines"
            value={fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
            leftIcon={<LinkIcon className="w-4 h-4 text-slate-400" />}
            required
          />
        ) : (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select {materialType === "PDF" ? "PDF File" : "Document File"} *
            </label>
            <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-emerald-500 hover:bg-emerald-50/20 transition-all">
              <input
                type="file"
                id="material-file-input"
                accept={allowedExtensions}
                onChange={(e) => {
                  const selected = e.target.files?.[0] || null;
                  setFile(selected);
                  if (selected && !title) {
                    const cleanName = selected.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
                    setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
                  }
                }}
                className="hidden"
              />
              <label
                htmlFor="material-file-input"
                className="cursor-pointer flex flex-col items-center"
              >
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-2">
                  <FileTextIcon className="w-5 h-5" />
                </div>
                {file ? (
                  <div>
                    <span className="text-xs font-semibold text-slate-900">{file.name}</span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>
                ) : (
                  <div>
                    <span className="text-xs font-semibold text-emerald-700 hover:underline">
                      Click to browse
                    </span>{" "}
                    <span className="text-xs text-slate-500">
                      or drag &amp; drop your file here
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-1">
                      Max file size: 50MB ({allowedExtensions})
                    </span>
                  </div>
                )}
              </label>
            </div>
          </div>
        )}

        {/* Consolidated Single Toggle Control: Visibility */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Material Visibility
          </label>
          <button
            type="button"
            onClick={() => setVisibility((prev) => (prev === "VISIBLE" ? "HIDDEN" : "VISIBLE"))}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              visibility === "VISIBLE"
                ? "bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-500/20"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                  visibility === "VISIBLE"
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {visibility === "VISIBLE" ? (
                  <EyeIcon className="w-5 h-5" />
                ) : (
                  <EyeOffIcon className="w-5 h-5" />
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-snug">
                  {visibility === "VISIBLE" ? "Visible to Students" : "Hidden from Students"}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  {visibility === "VISIBLE"
                    ? "Enrolled students can view and access this material"
                    : "Only administrators can view this material"}
                </span>
              </div>
            </div>

            {/* Interactive Toggle Switch */}
            <div
              className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 ease-in-out shrink-0 ${
                visibility === "VISIBLE" ? "bg-emerald-600" : "bg-slate-300"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ease-in-out ${
                  visibility === "VISIBLE" ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </div>
          </button>
        </div>

        {/* Optional Completion / Study Deadline with Auto-Invisibility info */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Optional Completion / Study Deadline
          </label>
          <input
            type="datetime-local"
            value={deadlineAt}
            onChange={(e) => setDeadlineAt(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <span className="text-[11px] text-slate-500 mt-1 block">
            If a deadline is set, the material will automatically become invisible to students once the date expires.
          </span>
        </div>

        {/* Action Buttons - Sticky at bottom */}
        <div className="sticky bottom-0 bg-white pt-3 pb-0.5 border-t border-slate-100 flex items-center justify-end gap-2.5 z-10 shadow-xs">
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
            disabled={isSubmitting}
            className="cursor-pointer"
          >
            {isSubmitting ? "Uploading..." : "Save Material"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
