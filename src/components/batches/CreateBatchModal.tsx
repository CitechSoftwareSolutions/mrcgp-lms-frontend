import React, { useState } from "react";
import { CreateBatchInput, CourseSummary, AccessStatus, BatchStatus } from "../../types/batch.types";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";

interface CreateBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateBatchInput) => Promise<void>;
  courses: CourseSummary[];
}

export function CreateBatchModal({
  isOpen,
  onClose,
  onSubmit,
  courses,
}: CreateBatchModalProps) {
  const [courseId, setCourseId] = useState<number | "">("");
  const [batchName, setBatchName] = useState("");
  const [capacity, setCapacity] = useState<number | "">(30);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [accessStatus, setAccessStatus] = useState<AccessStatus>("OPEN");
  const [status, setStatus] = useState<BatchStatus>("ACTIVE");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validate() {
    const errs: Record<string, string> = {};

    if (!courseId) {
      errs.courseId = "Please select a training course.";
    }

    if (!batchName.trim()) {
      errs.batchName = "Batch name is required.";
    } else if (batchName.trim().length < 3) {
      errs.batchName = "Batch name must be at least 3 characters.";
    }

    if (!capacity || Number(capacity) < 1) {
      errs.capacity = "Intake capacity must be at least 1 student.";
    }

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (end < start) {
        errs.endDate = "End date cannot be earlier than start date.";
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        courseId: Number(courseId),
        batchName: batchName.trim(),
        capacity: Number(capacity),
        startDate: startDate ? new Date(startDate).toISOString() : null,
        endDate: endDate ? new Date(endDate).toISOString() : null,
        accessStatus,
        status,
      });

      // Reset form
      setCourseId("");
      setBatchName("");
      setCapacity(30);
      setStartDate("");
      setEndDate("");
      setAccessStatus("OPEN");
      setStatus("ACTIVE");
      setErrors({});
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create batch. Please check inputs.";
      setErrors({ form: message });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Batch"
      subtitle="Configure a new student batch for an MRCGP program"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {errors.form && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs">
            {errors.form}
          </div>
        )}

        {/* Course Dropdown */}
        <Select
          label="Training Course"
          required
          value={courseId}
          onChange={(e) => setCourseId(Number(e.target.value))}
          error={errors.courseId}
        >
          <option value="" disabled>
            Select parent course...
          </option>
          {courses.map((course) => (
            <option key={course.courseId} value={course.courseId}>
              {course.courseName}
            </option>
          ))}
        </Select>

        {/* Batch Name */}
        <Input
          label="Batch Name"
          required
          placeholder="e.g. AKT Batch Alpha — Autumn 2026"
          value={batchName}
          onChange={(e) => setBatchName(e.target.value)}
          error={errors.batchName}
          helperText="A clear, distinctive name recognized by instructors and candidates."
        />

        {/* Capacity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            type="number"
            min={1}
            label="Intake Capacity (Max Students)"
            required
            placeholder="30"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value ? Number(e.target.value) : "")}
            error={errors.capacity}
          />

          <Select
            label="Enrollment Access Status"
            value={accessStatus}
            onChange={(e) => setAccessStatus(e.target.value as AccessStatus)}
            helperText="Open allows admissions; Closed halts new assignments."
          >
            <option value="OPEN">Open (Accepting Enrollments)</option>
            <option value="CLOSED">Closed (Registration Locked)</option>
          </Select>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            type="date"
            label="Start Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />

          <Input
            type="date"
            label="End Date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            error={errors.endDate}
          />
        </div>

        {/* Lifecycle Status */}
        <Select
          label="Batch Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as BatchStatus)}
        >
          <option value="ACTIVE">Active (In Session / Scheduled)</option>
          <option value="INACTIVE">Inactive (Draft / Suspended)</option>
          <option value="COMPLETED">Completed (Archived)</option>
        </Select>

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 mt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Create Batch
          </Button>
        </div>
      </form>
    </Modal>
  );
}
