"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { MANUAL_PAYMENT_METHODS, markFeePaid, type ManualPaymentMethod } from "@/services/payment.service";
import { formatCurrency } from "@/utils/currency";

export interface MarkPaidTarget {
  enrollmentId: number;
  /** Left out: everything still owed for the course */
  installmentId?: number;
  /** e.g. "Installment 2" or "Full course fee" */
  label: string;
  studentName: string;
  courseName: string;
  amount: number;
  currencyCode?: string | null;
}

interface MarkPaidModalProps {
  /** What is being marked as paid; null keeps the dialog closed */
  target: MarkPaidTarget | null;
  onClose: () => void;
  onDone: (message: string) => void;
}

/** Today in Sri Lanka, as YYYY-MM-DD */
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });

/** Rendered only while open, so each opening starts with an empty form */
export function MarkPaidModal({ target, ...rest }: MarkPaidModalProps) {
  return target ? <MarkPaidForm {...rest} target={target} /> : null;
}

function MarkPaidForm({ target, onClose, onDone }: MarkPaidModalProps & { target: MarkPaidTarget }) {
  const [method, setMethod] = useState<ManualPaymentMethod>("Cash");
  const [paidOn, setPaidOn] = useState(today);
  const [reference, setReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amount = formatCurrency(target.amount, target.currencyCode);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await markFeePaid(target.enrollmentId, {
        installmentId: target.installmentId,
        expectedAmount: target.amount,
        paymentMethod: method,
        paidOn,
        reference: reference.trim() || undefined,
      });
      onDone(`${amount} from ${target.studentName} marked as paid.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The payment could not be recorded");
      setSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={saving ? () => undefined : onClose} title="Mark as paid" subtitle={`${target.studentName} · ${target.courseName}`}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-3 text-sm">
          <span className="font-semibold text-slate-700 dark:text-slate-200">{target.label}</span>
          <span className="font-bold text-slate-900 dark:text-white">{amount}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Use this when the student has paid the institute directly. Check that you have the full amount first.
        </p>
        <Select
          label="How they paid"
          value={method}
          onChange={(e) => setMethod(e.target.value as ManualPaymentMethod)}
          options={MANUAL_PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
        />
        <Input label="Date paid" type="date" required max={today()} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
        <Input
          label="Receipt or bank reference (optional)"
          maxLength={100}
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            Mark as paid
          </Button>
        </div>
      </form>
    </Modal>
  );
}
