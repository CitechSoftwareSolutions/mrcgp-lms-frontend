
import React, { useState } from "react";
import {
  Course,
  CourseCoverChange,
  UpdateCourseInput,
  CourseStatus,
  CoursePaymentType,
} from "../../types/course.types";
import { Modal } from "../ui/Modal";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { getCourseCoverUrl } from "../../utils/course";
import { CoursePricingEditor } from "./CoursePricingEditor";
import { CourseCoverPicker } from "./CourseCoverPicker";
import {
  CoursePricingState,
  pricingStateFromCourse,
  validatePricing,
  buildDeliveryOptions,
  buildPhysicalVenue,
  legacyPrice,
} from "./coursePricing";
import {
  parseCourseOverviewMetadata,
  serializeCourseOverviewMetadata,
} from "./CourseProgramOverview";
import { createCourseModule, updateCourseModule } from "../../services/course.service";

interface EditCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  onSubmit: (courseId: number, data: UpdateCourseInput, cover: CourseCoverChange) => Promise<void>;
}

const CURRENCIES = [
  { code: "GBP", label: "GBP — British Pound (£)" },
  { code: "USD", label: "USD — US Dollar ($)" },
  { code: "EUR", label: "EUR — Euro (€)" },
  { code: "LKR", label: "LKR — Sri Lankan Rupee (Rs)" },
];

function EditCourseModalForm({
  course,
  onClose,
  onSubmit,
}: {
  course: Course;
  onClose: () => void;
  onSubmit: (courseId: number, data: UpdateCourseInput, cover: CourseCoverChange) => Promise<void>;
}) {
  const initialMeta = parseCourseOverviewMetadata(course);
  const singleModule = course.modules && course.modules.length === 1 ? course.modules[0] : null;
  const [courseName, setCourseName] = useState(course.courseName || "");
  const [description, setDescription] = useState(initialMeta.synopsis || "");
  const [instructorName, setInstructorName] = useState(initialMeta.instructor || "Dr. Malkanthi Galhena");
  const [level, setLevel] = useState(initialMeta.level || "Exam Prep");
  const [deliveryModesText, setDeliveryModesText] = useState(
    (initialMeta.deliveryModes || []).join("\n")
  );
  const [whoCanApplyText, setWhoCanApplyText] = useState(
    (initialMeta.whoCanApply || []).join("\n")
  );
  const [curriculumTopicsText, setCurriculumTopicsText] = useState(singleModule?.curriculumText || "");
  // A single-module course can become a multi-module one: its module stays
  // as Module 1 with everything in it, and the new modules are added after it.
  const [structure, setStructure] = useState<"single" | "modular">("single");
  const [firstModuleName, setFirstModuleName] = useState(singleModule?.moduleName || "");
  const [newModules, setNewModules] = useState<string[]>(["Module 2"]);
  const isConverting = Boolean(singleModule) && structure === "modular";
  const [durationWeeks, setDurationWeeks] = useState<number | "">(course.durationWeeks || "");
  const [status, setStatus] = useState<CourseStatus>(course.status || "DRAFT");
  const [currencyCode, setCurrencyCode] = useState(course.currencyCode || "GBP");

  // Formats, delivery modes and prices (or free)
  const [pricing, setPricing] = useState<CoursePricingState>(() => pricingStateFromCourse(course));

  // Cover image
  const existingCoverUrl = getCourseCoverUrl(course.courseId, course.coverImageKey);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

  // Payment options. A free course stores none, so offer the new-course defaults
  // should it be switched back to paid.
  const hasFull = course.isFree ? true : course.paymentOptions?.some((p) => p.paymentType === "FULL_PAYMENT") ?? true;
  const hasTwo = course.isFree ? true : course.paymentOptions?.some((p) => p.paymentType === "TWO_INSTALLMENTS") ?? true;
  const hasMonthly = course.isFree ? false : course.paymentOptions?.some((p) => p.paymentType === "MONTHLY") ?? false;

  const [payFull, setPayFull] = useState(hasFull);
  const [payTwoInstallments, setPayTwoInstallments] = useState(hasTwo);
  const [payMonthly, setPayMonthly] = useState(hasMonthly);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  // Changing the venue of a physical course notifies its students when saved
  const nextVenue = buildPhysicalVenue(pricing);
  const venueWillNotify = pricing.formats.PHYSICAL.enabled && !pricing.isFree && nextVenue !== (course.physicalVenue ?? null);

  function validate(): boolean {
    const errs: Record<string, string> = {};

    if (!courseName.trim()) {
      errs.courseName = "Course name is required.";
    } else if (courseName.trim().length < 3) {
      errs.courseName = "Course name must be at least 3 characters.";
    }

    if (durationWeeks === "" || !Number.isInteger(Number(durationWeeks))) {
      errs.durationWeeks = "Academic Weeks must be a whole number.";
    } else if (Number(durationWeeks) < 1) {
      errs.durationWeeks = "Academic Weeks must be at least 1.";
    }

    Object.assign(errs, validatePricing(pricing));

    if (isConverting) {
      if (!firstModuleName.trim()) {
        errs.modules = "Give Module 1 a name.";
      } else if (newModules.length === 0 || newModules.some((name) => !name.trim())) {
        errs.modules = "Give every new module a name, or remove the empty ones.";
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleFormKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key === "Enter") {
      const target = e.target as HTMLElement;
      if (target.tagName === "TEXTAREA") return;
      e.preventDefault();
      if (validate()) {
        setConfirmSaveOpen(true);
      }
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;
    setConfirmSaveOpen(true);
  }

  async function executeSave() {
    setIsSubmitting(true);
    setConfirmSaveOpen(false);
    try {
      const deliveryOptions = buildDeliveryOptions(pricing);

      const paymentOptions: CoursePaymentType[] = [];
      if (!pricing.isFree) {
        if (payFull) paymentOptions.push("FULL_PAYMENT");
        if (payTwoInstallments) paymentOptions.push("TWO_INSTALLMENTS");
        if (payMonthly) paymentOptions.push("MONTHLY");
      }

      const fallbackPrice = legacyPrice(pricing);

      const toLines = (text: string): string[] =>
        text
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.length > 0);

      const deliveryModeLines = toLines(deliveryModesText);
      const whoCanApplyLines = toLines(whoCanApplyText);

      // The overview metadata lives in a comment tag appended to the description.
      // It must always be re-serialized on save, otherwise the instructor, level,
      // delivery modes and eligibility list are silently dropped from the course.
      const metaTag = serializeCourseOverviewMetadata({
        instructor: instructorName.trim() || "Dr. Malkanthi Galhena",
        level: level || "Exam Prep",
        deliveryModes: deliveryModeLines.length > 0 ? deliveryModeLines : initialMeta.deliveryModes,
        whoCanApply: whoCanApplyLines.length > 0 ? whoCanApplyLines : initialMeta.whoCanApply,
      });

      const finalDescription = description.trim().length > 0
        ? `${description.trim()}\n\n${metaTag}`
        : metaTag;

      if (isConverting && singleModule) {
        // Add the modules first, so the course list reloads with them. A module
        // that was added leaves the list, so trying again does not repeat it.
        try {
          if (firstModuleName.trim() !== singleModule.moduleName) {
            await updateCourseModule(course.courseId, singleModule.moduleId, { moduleName: firstModuleName.trim() });
          }
          for (const name of newModules) {
            await createCourseModule(course.courseId, { moduleName: name.trim() });
            setNewModules((prev) => prev.slice(1));
          }
        } catch (err: unknown) {
          setApiError(
            `The modules could not all be added: ${err instanceof Error ? err.message : "unknown error"}. The course details were not saved yet; try saving again.`
          );
          return;
        }
      }

      await onSubmit(
        course.courseId,
        {
          courseName: courseName.trim(),
          description: finalDescription,
          durationWeeks: Number(durationWeeks),
          price: fallbackPrice,
          currencyCode,
          status,
          isFree: pricing.isFree,
          physicalVenue: nextVenue,
          deliveryOptions,
          paymentOptions,
        },
        { file: coverFile, remove: removeCover }
      );

      if (singleModule && curriculumTopicsText !== (singleModule.curriculumText || "")) {
        try {
          await updateCourseModule(course.courseId, singleModule.moduleId, {
            curriculumText: curriculumTopicsText.trim(),
          });
        } catch {
          // Module curriculum text update error should not block overall course update
        }
      }

      onClose();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : "An error occurred while updating the course.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="flex flex-col gap-4">
      {apiError && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-300">
          {apiError}
        </div>
      )}

      {/* Course Name */}
      <Input
        label="Course Name"
        required
        placeholder="e.g. MRCGP AKT & SCA Comprehensive Mastery"
        value={courseName}
        onChange={(e) => {
          setCourseName(e.target.value);
          if (errors.courseName) setErrors((prev) => ({ ...prev, courseName: "" }));
        }}
        error={errors.courseName}
      />

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Description <span className="text-slate-400 dark:text-slate-500 font-normal">(Optional)</span>
        </label>
        <textarea
          rows={3}
          className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors"
          placeholder="Clinical syllabus scope, learning outcomes..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <CourseCoverPicker
        file={coverFile}
        onFileChange={setCoverFile}
        existingUrl={existingCoverUrl}
        removeExisting={removeCover}
        onRemoveExistingChange={setRemoveCover}
      />

      {/* Duration & Status */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          label="Academic Weeks"
          type="number"
          step="1"
          min="1"
          required
          placeholder="12"
          value={durationWeeks === "" ? "" : durationWeeks}
          onChange={(e) => {
            setDurationWeeks(e.target.value === "" ? "" : parseInt(e.target.value, 10));
            if (errors.durationWeeks) setErrors((prev) => ({ ...prev, durationWeeks: "" }));
          }}
          error={errors.durationWeeks}
        />

        <Select
          label="Currency"
          value={currencyCode}
          onChange={(e) => setCurrencyCode(e.target.value)}
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </Select>

        <Select
          label="Course Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as CourseStatus)}
        >
          <option value="DRAFT">Draft — In Preparation</option>
          <option value="ACTIVE">Active — Available for Batches</option>
          <option value="INACTIVE">Inactive — Archived</option>
        </Select>
      </div>

      {/* Instructor & Level */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Instructor"
          placeholder="Dr. Malkanthi Galhena"
          value={instructorName}
          onChange={(e) => setInstructorName(e.target.value)}
          helperText="Displayed on the course overview."
        />

        <Select
          label="Course Level"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          helperText="Tier displayed on the course details card."
        >
          <option value="Exam Prep">Exam Prep</option>
          <option value="Postgraduate Diploma">Postgraduate Diploma</option>
          <option value="Advanced Clinical Mastery">Advanced Clinical Mastery</option>
          <option value="Foundation Clinical Training">Foundation Clinical Training</option>
        </Select>
      </div>

      {/* Mode of Delivery & Who Can Apply (Course Overview content) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5 p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl">
          <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Mode of Delivery
          </label>
          <textarea
            rows={4}
            className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            placeholder={"Online access\nSelf-paced learning"}
            value={deliveryModesText}
            onChange={(e) => setDeliveryModesText(e.target.value)}
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            One delivery point per line. Shown as bullets in the Course Overview.
          </span>
        </div>

        <div className="flex flex-col gap-1.5 p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl">
          <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Who Can Apply
          </label>
          <textarea
            rows={4}
            className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            placeholder={"Postgraduate medical students\nDoctors preparing for postgraduate exams"}
            value={whoCanApplyText}
            onChange={(e) => setWhoCanApplyText(e.target.value)}
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            One eligibility criterion per line. Shown as bullets in the Course Overview.
          </span>
        </div>
      </div>

      {/* Course structure: a single-module course can be turned into a multi-module one */}
      {singleModule && (
        <div className="flex flex-col gap-2.5 p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl">
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">Course Structure &amp; Modules</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
              This course runs as a single unified course. Switch to multiple modules to split its content.
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {([
              ["single", "Single Unified Course", "Runs as a unified course — no separate module sections or badges."],
              ["modular", "Multi-Module Structure", "Multiple structured modules with separate banners, curriculum, and notes."],
            ] as const).map(([value, title, hint]) => {
              const selected = structure === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setStructure(value);
                    if (errors.modules) setErrors((prev) => ({ ...prev, modules: "" }));
                  }}
                  aria-pressed={selected}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    selected
                      ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200 ring-1 ring-emerald-600"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">{title}</span>
                    {selected && (
                      <span className="text-[10px] font-semibold bg-emerald-600 text-white px-1.5 py-0.5 rounded-full">Selected</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">{hint}</div>
                </button>
              );
            })}
          </div>

          {isConverting && (
            <div className="mt-1 pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-col gap-2.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Modules</span>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
                <input
                  type="text"
                  placeholder="Module 1 title"
                  value={firstModuleName}
                  onChange={(e) => setFirstModuleName(e.target.value)}
                  className="flex-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 -mt-1 ml-8">
                The current module. It keeps all its materials, recordings and curriculum topics.
              </span>
              {newModules.map((name, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 2}
                  </span>
                  <input
                    type="text"
                    placeholder={`Module ${idx + 2} title`}
                    value={name}
                    onChange={(e) => setNewModules((prev) => prev.map((n, i) => (i === idx ? e.target.value : n)))}
                    className="flex-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {newModules.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setNewModules((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs text-rose-500 hover:text-rose-700 px-1.5 py-1"
                      aria-label={`Remove module ${idx + 2}`}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setNewModules((prev) => [...prev, `Module ${prev.length + 2}`])}
                className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold hover:text-emerald-800 dark:hover:text-emerald-300 self-start mt-1 flex items-center gap-1"
              >
                + Add Another Module
              </button>
              {errors.modules && <span className="text-[11px] text-rose-600 dark:text-rose-400">{errors.modules}</span>}
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                New modules are added when you save. Set their type, banner and curriculum later in the course's Modules panel.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Curriculum Topics for Single Unified Course */}
      {singleModule && !isConverting && (
        <div className="flex flex-col gap-1.5 p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl">
          <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Course Curriculum Topics
          </label>
          <textarea
            rows={5}
            className="w-full text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            placeholder="Add curriculum topics (one per line)..."
            value={curriculumTopicsText}
            onChange={(e) => setCurriculumTopicsText(e.target.value)}
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Add as many curriculum points as needed (one topic per line). Each topic appears as an interactive verified checklist item in the Course Overview.
          </span>
        </div>
      )}

      {/* Formats, Delivery Modes & Pricing (or free) */}
      <CoursePricingEditor
        value={pricing}
        onChange={(next) => {
          setPricing(next);
          if (Object.keys(errors).length) setErrors({});
        }}
        currencyCode={currencyCode}
        errors={errors}
        idPrefix={`edit-course-${course.courseId}`}
        venueNote={
          venueWillNotify
            ? "Venue changed: enrolled students will be notified automatically when you save."
            : "Editing the venue automatically notifies all students enrolled in this course."
        }
      />

      {/* Payment Options (none for a free course) */}
      {!pricing.isFree && (
      <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl flex flex-col gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white">Accepted Payment Plans</span>
        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={payFull}
              onChange={(e) => setPayFull(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
            />
            Full Payment
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={payTwoInstallments}
              onChange={(e) => setPayTwoInstallments(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
            />
            Two Installments
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={payMonthly}
              onChange={(e) => setPayMonthly(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
            />
            Monthly Payments
          </label>
        </div>
      </div>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={isSubmitting}
          disabled={isSubmitting}
        >
          Save Changes
        </Button>
      </div>
    </form>

    <ConfirmationModal
      isOpen={confirmSaveOpen}
      onClose={() => setConfirmSaveOpen(false)}
      onConfirm={executeSave}
      title="Save Course Changes?"
      message={`Are you sure you want to save changes to "${courseName.trim() || course.courseName}"?${
        venueWillNotify ? " The venue has changed, so all enrolled students will be notified." : ""
      }`}
      confirmText="Yes, Save Changes"
      variant="primary"
      isLoading={isSubmitting}
    />
    </>
  );
}

export function EditCourseModal({
  isOpen,
  onClose,
  course,
  onSubmit,
}: EditCourseModalProps) {
  if (!course) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Course & Pricing"
      subtitle={`Update curriculum details, delivery options, and payment configurations for ${course.courseName} (#${course.courseId}).`}
      maxWidth="lg"
    >
      <EditCourseModalForm
        key={course.courseId}
        course={course}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </Modal>
  );
}
