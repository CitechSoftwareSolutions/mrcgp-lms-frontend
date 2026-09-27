
import React, { useState } from "react";
import {
  Course,
  UpdateCourseInput,
  CourseStatus,
  DeliveryMode,
  CoursePaymentType,
} from "../../types/course.types";
import { Modal } from "../ui/Modal";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { formatCurrencyDecimal } from "../../utils/currency";
import {
  parseCourseOverviewMetadata,
  serializeCourseOverviewMetadata,
} from "./CourseProgramOverview";
import { updateCourseModule } from "../../services/course.service";

interface EditCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  onSubmit: (courseId: number, data: UpdateCourseInput) => Promise<void>;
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
  onSubmit: (courseId: number, data: UpdateCourseInput) => Promise<void>;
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
  const [durationWeeks, setDurationWeeks] = useState<number | "">(course.durationWeeks || "");
  const [status, setStatus] = useState<CourseStatus>(course.status || "DRAFT");
  const [currencyCode, setCurrencyCode] = useState(course.currencyCode || "GBP");

  // Delivery options state
  const hasIndividualOpt = course.deliveryOptions?.some((o) => o.mode === "INDIVIDUAL") ?? false;
  const hasGroupOpt = course.deliveryOptions?.some((o) => o.mode === "GROUP") ?? false;
  const initialModeInd = hasIndividualOpt || (!hasIndividualOpt && !hasGroupOpt);
  const initialModeGrp = hasGroupOpt || (!hasIndividualOpt && !hasGroupOpt);

  const indOpt = course.deliveryOptions?.find((o) => o.mode === "INDIVIDUAL");
  const grpOpt = course.deliveryOptions?.find((o) => o.mode === "GROUP");

  const [modeIndividual, setModeIndividual] = useState(initialModeInd);
  const [modeGroup, setModeGroup] = useState(initialModeGrp);
  const [individualPrice, setIndividualPrice] = useState<string>(
    indOpt?.price !== undefined
      ? formatCurrencyDecimal(indOpt.price)
      : course.price !== undefined
      ? formatCurrencyDecimal(course.price)
      : "00.00"
  );
  const [groupPrice, setGroupPrice] = useState<string>(
    grpOpt?.price !== undefined
      ? formatCurrencyDecimal(grpOpt.price)
      : course.price !== undefined
      ? formatCurrencyDecimal(course.price)
      : "00.00"
  );

  // Payment options
  const hasFull = course.paymentOptions?.some((p) => p.paymentType === "FULL_PAYMENT") ?? true;
  const hasTwo = course.paymentOptions?.some((p) => p.paymentType === "TWO_INSTALLMENTS") ?? true;
  const hasMonthly = course.paymentOptions?.some((p) => p.paymentType === "MONTHLY") ?? false;

  const [payFull, setPayFull] = useState(hasFull);
  const [payTwoInstallments, setPayTwoInstallments] = useState(hasTwo);
  const [payMonthly, setPayMonthly] = useState(hasMonthly);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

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

    if (!modeIndividual && !modeGroup) {
      errs.deliveryMode = "At least one delivery mode must be selected.";
    }

    if (modeIndividual && (individualPrice === "" || Number(individualPrice) < 0)) {
      errs.individualPrice = "Valid individual price is required.";
    }

    if (modeGroup && (groupPrice === "" || Number(groupPrice) < 0)) {
      errs.groupPrice = "Valid group price is required.";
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
      const deliveryOptions: Array<{ mode: DeliveryMode; price: number }> = [];
      if (modeIndividual) {
        deliveryOptions.push({ mode: "INDIVIDUAL", price: Number(individualPrice) });
      }
      if (modeGroup) {
        deliveryOptions.push({ mode: "GROUP", price: Number(groupPrice) });
      }

      const paymentOptions: CoursePaymentType[] = [];
      if (payFull) paymentOptions.push("FULL_PAYMENT");
      if (payTwoInstallments) paymentOptions.push("TWO_INSTALLMENTS");
      if (payMonthly) paymentOptions.push("MONTHLY");

      const fallbackPrice = modeGroup ? Number(groupPrice) : Number(individualPrice);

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

      await onSubmit(course.courseId, {
        courseName: courseName.trim(),
        description: finalDescription,
        durationWeeks: Number(durationWeeks),
        price: fallbackPrice,
        currencyCode,
        status,
        deliveryOptions,
        paymentOptions,
      });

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

      {/* Curriculum Topics for Single Unified Course */}
      {singleModule && (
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

      {/* Delivery Modes & Pricing */}
      <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl flex flex-col gap-2.5">
        <span className="text-xs font-semibold text-slate-900 dark:text-white">
          Delivery Modes & Pricing
        </span>
        {errors.deliveryMode && (
          <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errors.deliveryMode}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            className={`p-3 rounded-lg border transition-all ${
              modeIndividual
                ? "border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 opacity-70"
            }`}
          >
            <label className="flex items-center gap-2 cursor-pointer mb-2">
              <input
                type="checkbox"
                checked={modeIndividual}
                onChange={(e) => setModeIndividual(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Individual Mode</span>
            </label>
            {modeIndividual && (
              <Input
                label={`Individual Price (${currencyCode})`}
                type="text"
                inputMode="decimal"
                placeholder="650.00"
                value={individualPrice}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "" || /^\d*\.?\d*$/.test(val)) {
                    setIndividualPrice(val);
                  }
                }}
                onBlur={() => {
                  if (individualPrice !== "") {
                    setIndividualPrice(formatCurrencyDecimal(individualPrice));
                  }
                }}
                error={errors.individualPrice}
              />
            )}
          </div>

          <div
            className={`p-3 rounded-lg border transition-all ${
              modeGroup
                ? "border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 opacity-70"
            }`}
          >
            <label className="flex items-center gap-2 cursor-pointer mb-2">
              <input
                type="checkbox"
                checked={modeGroup}
                onChange={(e) => setModeGroup(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Group / Batch Mode</span>
            </label>
            {modeGroup && (
              <Input
                label={`Group Price (${currencyCode})`}
                type="text"
                inputMode="decimal"
                placeholder="450.00"
                value={groupPrice}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "" || /^\d*\.?\d*$/.test(val)) {
                    setGroupPrice(val);
                  }
                }}
                onBlur={() => {
                  if (groupPrice !== "") {
                    setGroupPrice(formatCurrencyDecimal(groupPrice));
                  }
                }}
                error={errors.groupPrice}
              />
            )}
          </div>
        </div>
      </div>

      {/* Payment Options */}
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
      message={`Are you sure you want to save changes to "${courseName.trim() || course.courseName}"?`}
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
