"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminPageHeader, LoadError, PANEL } from "@/components/admin/AdminPageHeader";
import { ResetPasswordModal } from "@/components/admin/ResetPasswordModal";
import { Button } from "@/components/ui/Button";
import { LockIcon, PlusIcon } from "@/components/ui/Icons";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { createStaffAccount, getStaffAccounts, resetStaffPassword, updateStaffAccount } from "@/services/superAdmin.service";
import type { StaffAccount, StaffAccountInput, StaffAccountList } from "@/types/lmsCharge.types";

const ROLE_LABEL = { SUPER_ADMIN: "Super admin", ADMIN: "Admin", MANAGER: "Manager" };

export default function StaffAccountsPage() {
  const [data, setData] = useState<StaffAccountList | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The account being edited, "new", or null when the form is closed */
  const [editing, setEditing] = useState<StaffAccount | "new" | null>(null);
  const [resetting, setResetting] = useState<StaffAccount | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(
    () =>
      getStaffAccounts().then(
        (list) => {
          setData(list);
          setError(null);
        },
        (err: unknown) => setError(err instanceof Error ? err.message : "Unable to load staff accounts")
      ),
    []
  );
  useEffect(() => {
    load();
  }, [load]);

  const areas = (account: StaffAccount) =>
    account.role === "MANAGER"
      ? data?.permissions.filter((p) => account.staffPermissions.includes(p.key)).map((p) => p.label).join(", ")
      : account.role === "ADMIN"
        ? "Everything except LMS earnings, charges and staff accounts"
        : "Everything";

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={LockIcon}
        title="Staff Accounts"
        description="Create accounts for the institute's admins and managers, and choose which areas each manager can use. Neither can see the LMS earnings."
      >
        <Button onClick={() => setEditing("new")} disabled={!data} leftIcon={<PlusIcon className="w-4 h-4" />}>
          New account
        </Button>
      </AdminPageHeader>

      {message && (
        <p role="status" className="text-sm font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl p-4">
          {message}
        </p>
      )}
      {error && <LoadError message={error} />}
      {!data && !error && <p className="text-sm text-slate-500">Loading accounts…</p>}

      {data && (
        <div className={`${PANEL} divide-y divide-slate-100 dark:divide-slate-800`}>
          {data.accounts.map((account) => (
            <div key={account.userId} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4">
              <div className="min-w-0 flex-1 text-xs">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {account.fullName}
                  <span className="ml-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">{ROLE_LABEL[account.role]}</span>
                  {account.status !== "ACTIVE" && <span className="ml-2 text-xs font-semibold text-rose-600 dark:text-rose-400">Switched off</span>}
                  {account.mustChangePassword && <span className="ml-2 text-xs font-semibold text-amber-700 dark:text-amber-400">Waiting for first sign-in</span>}
                </p>
                <p className="text-slate-500 dark:text-slate-400">{account.email}</p>
                <p className="text-slate-600 dark:text-slate-300 mt-1">{areas(account)}</p>
              </div>
              {account.role !== "SUPER_ADMIN" && (
                <div className="flex gap-2">
                  {account.status === "ACTIVE" && (
                    <Button variant="outline" size="sm" onClick={() => setResetting(account)} aria-label={`Reset password for ${account.fullName}`}>
                      Reset password
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => setEditing(account)} aria-label={`Edit ${account.fullName}`}>
                    Edit
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {resetting && (
        <ResetPasswordModal
          person={resetting}
          onReset={() => resetStaffPassword(resetting.userId)}
          onClose={() => setResetting(null)}
          onDone={(text) => {
            setResetting(null);
            setMessage(text);
            load();
          }}
        />
      )}

      {editing && data && (
        <AccountForm
          key={editing === "new" ? "new" : editing.userId}
          account={editing === "new" ? null : editing}
          permissions={data.permissions}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setMessage(text);
            load();
          }}
        />
      )}
    </div>
  );
}

interface AccountFormProps {
  account: StaffAccount | null;
  permissions: StaffAccountList["permissions"];
  onClose: () => void;
  onSaved: (message: string) => void;
}

function AccountForm({ account, permissions, onClose, onSaved }: AccountFormProps) {
  const [fullName, setFullName] = useState(account?.fullName ?? "");
  const [email, setEmail] = useState(account?.email ?? "");
  const [role, setRole] = useState<"ADMIN" | "MANAGER">(account?.role === "ADMIN" ? "ADMIN" : "MANAGER");
  const [chosen, setChosen] = useState<string[]>(account?.staffPermissions ?? []);
  const [active, setActive] = useState(account ? account.status === "ACTIVE" : true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (role === "MANAGER" && chosen.length === 0) {
      setError("Choose at least one area this manager can use");
      return;
    }
    setSaving(true);
    setError(null);
    const input: StaffAccountInput = { fullName, role, permissions: chosen };
    try {
      if (account) {
        await updateStaffAccount(account.userId, { ...input, status: active ? "ACTIVE" : "INACTIVE" });
        onSaved("Changes saved.");
      } else {
        const created = await createStaffAccount({ ...input, email });
        onSaved(
          created.emailSent
            ? `Account created. Their username and one-time password were emailed to ${created.email}.`
            : `Account created, but the email to ${created.email} could not be sent. Use Reset password to send it again.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the account");
      setSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={saving ? () => {} : onClose} title={account ? "Edit staff account" : "New staff account"} maxWidth="lg">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Full name" required maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} />
        {!account && <Input label="Email" type="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} />}
        {!account && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            We email them their username and a one-time password. They confirm a code sent to this address, then choose their own password.
          </p>
        )}

        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300">Account type</legend>
          {(
            [
              ["MANAGER", "Manager", "Only the areas you choose below"],
              ["ADMIN", "Admin", "Everything except LMS earnings, charges and staff accounts"],
            ] as const
          ).map(([value, label, help]) => (
            <label key={value} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input type="radio" name="role" className="mt-0.5 accent-emerald-600" checked={role === value} onChange={() => setRole(value)} />
              <span>
                <span className="font-semibold">{label}</span>
                <span className="block text-slate-500 dark:text-slate-400">{help}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {role === "MANAGER" && (
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300">Areas</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {permissions.map((p) => (
                <label key={p.key} className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-emerald-600"
                    checked={chosen.includes(p.key)}
                    onChange={(e) => setChosen(e.target.checked ? [...chosen, p.key] : chosen.filter((k) => k !== p.key))}
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {account && (
          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-emerald-600" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Can sign in
          </label>
        )}

        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            {account ? "Save changes" : "Create account"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
