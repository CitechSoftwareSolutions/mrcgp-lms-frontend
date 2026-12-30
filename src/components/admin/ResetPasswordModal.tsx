"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

interface ResetPasswordModalProps {
  person: { fullName: string; email: string };
  /** Their login is switched off: offer to switch it on with the reset */
  loginOff?: boolean;
  onReset: (enableLogin: boolean) => Promise<unknown>;
  onClose: () => void;
  onDone: (message: string) => void;
}

/** Confirms, then emails someone a one-time password. Staff never see the password */
export function ResetPasswordModal({ person, loginOff = false, onReset, onClose, onDone }: ResetPasswordModalProps) {
  const [enableLogin, setEnableLogin] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await onReset(loginOff && enableLogin);
      onDone(`A one-time password was emailed to ${person.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset the password");
      setSending(false);
    }
  };

  return (
    <Modal isOpen onClose={sending ? () => {} : onClose} title="Reset password" subtitle={person.fullName}>
      <form onSubmit={submit} className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
        <p>
          We will email a one-time password to <strong className="break-all">{person.email}</strong>. Their current password stops working and they are
          signed out.
        </p>
        <p>When they sign in with it, they get a 6-digit code by email. They enter the code and choose their own password.</p>
        {loginOff && (
          <label className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-3 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 mt-0.5 accent-emerald-600" checked={enableLogin} onChange={(e) => setEnableLogin(e.target.checked)} />
            <span>This login is switched off. Switch it back on.</span>
          </label>
        )}
        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="ghost" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button type="submit" isLoading={sending} disabled={loginOff && !enableLogin}>
            Reset and email
          </Button>
        </div>
      </form>
    </Modal>
  );
}
