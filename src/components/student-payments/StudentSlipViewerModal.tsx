"use client";

import React from "react";
import { StudentSlip } from "../../lib/student-payments-api";
import { useSystemDateFormat } from "../../lib/date-utils";
import { SlipViewer } from "../common/SlipViewer";
import { Modal } from "../ui/Modal";
import { UrgencyBadge } from "./UrgencyBadge";

const STATUS: Record<StudentSlip["status"], { label: string; urgency: "paid" | "soon" | "overdue" }> = {
  PENDING: { label: "Awaiting approval", urgency: "soon" },
  APPROVED: { label: "Approved", urgency: "paid" },
  REJECTED: { label: "Rejected", urgency: "overdue" },
};

/** A student looking at a slip they uploaded, with where it stands */
export function StudentSlipViewerModal({ slip, onClose }: { slip: StudentSlip; onClose: () => void }) {
  const { formatDateTime } = useSystemDateFormat();
  const status = STATUS[slip.status];

  return (
    <Modal isOpen onClose={onClose} title="Your bank slip" subtitle={slip.courseName ?? undefined} maxWidth="xl">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>Uploaded {formatDateTime(slip.uploadedAt)}</span>
          <UrgencyBadge urgency={status.urgency} label={status.label} />
        </div>

        <SlipViewer slipId={slip.slipId} mimeType={slip.mimeType} fileName={slip.fileName} className="h-[50vh]" />

        {slip.studentNote && (
          <p className="text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Your note: </span>
            {slip.studentNote}
          </p>
        )}
        {slip.status === "REJECTED" && slip.reviewNote && (
          <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <span className="font-semibold">Why it was rejected: </span>
            {slip.reviewNote}
          </p>
        )}
      </div>
    </Modal>
  );
}
