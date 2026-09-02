import React, { useState } from "react";
import { Batch, AssignStudentInput, AccessStatus, EnrollmentStatus } from "../../types/batch.types";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { UserPlusIcon, AlertCircleIcon, UsersIcon } from "../ui/Icons";
import { ApiError } from "../../services/api";

interface AssignStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  batch: Batch | null;
  onAssign: (batchId: number, data: AssignStudentInput) => Promise<void>;
}

export function AssignStudentModal({
  isOpen,
  onClose,
  batch,
  onAssign,
}: AssignStudentModalProps) {
  const [studentId, setStudentId] = useState<number | "">("");
  const [accessStatus, setAccessStatus] = useState<AccessStatus>("OPEN");
  const [status, setStatus] = useState<EnrollmentStatus>("ACTIVE");

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!batch) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId || Number(studentId) <= 0) {
      setError("Please enter a valid positive Student ID.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onAssign(batch!.batchId, {
        studentId: Number(studentId),
        accessStatus,
        status,
      });

      // Reset
      setStudentId("");
      setAccessStatus("OPEN");
      setStatus("ACTIVE");
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.statusCode === 401) {
          setError("Authentication is required to assign students.");
        } else if (err.statusCode === 409) {
          if (err.message.toLowerCase().includes("already assigned")) {
            setError("This student is already assigned to this batch.");
          } else {
            setError("This batch has reached its capacity.");
          }
        } else if (err.statusCode === 404) {
          setError("Student not found in the system.");
        } else {
          setError(err.message);
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to assign student to batch.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Student to Batch"
      subtitle={`Enrolling student into ${batch.batchName}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Batch Capacity Notice */}
        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs flex items-start gap-2.5 text-slate-800">
          <UsersIcon className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
          <div>
            <span className="font-semibold block">Batch Capacity: {batch.capacity} Students</span>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              Ensure student account exists before enrolling.
            </span>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-start gap-2">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Numeric Student ID Input */}
        <Input
          label="Student ID"
          type="number"
          min={1}
          required
          placeholder="e.g. 1"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value ? Number(e.target.value) : "")}
          helperText="Enter the registered student's primary database ID."
        />

        {/* Enrollment Access & Status */}
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Access Status"
            value={accessStatus}
            onChange={(e) => setAccessStatus(e.target.value as AccessStatus)}
          >
            <option value="OPEN">Open (Full Access)</option>
            <option value="CLOSED">Closed (Locked)</option>
          </Select>

          <Select
            label="Enrollment Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as EnrollmentStatus)}
          >
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="COMPLETED">Completed</option>
          </Select>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 mt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            leftIcon={<UserPlusIcon className="w-4 h-4" />}
          >
            Assign Student
          </Button>
        </div>
      </form>
    </Modal>
  );
}
