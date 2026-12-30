"use client";

import React, { useEffect, useState } from "react";
import { AdminPageHeader, LoadError, PANEL } from "@/components/admin/AdminPageHeader";
import { PaymentPaginationBar } from "@/components/payments/PaymentPaginationBar";
import { Button } from "@/components/ui/Button";
import { AlertCircleIcon } from "@/components/ui/Icons";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useSystemDateFormat } from "@/lib/date-utils";
import { getUnpaidRegistrations, sendRegistrationReminder } from "@/services/registration.service";
import type { UnpaidList, UnpaidRegistration, UnpaidType } from "@/types/registration.types";

const TYPE_LABEL: Record<UnpaidType, string> = { COURSE: "Course", MOCK_EXAM: "Mock exam", WORKSHOP: "Workshop" };
const TABS: [UnpaidType | null, string][] = [
  [null, "All"],
  ["COURSE", "Courses"],
  ["MOCK_EXAM", "Mock exams"],
  ["WORKSHOP", "Workshops"],
];

const keyOf = (row: UnpaidRegistration) => `${row.type}-${row.id}`;
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const money = (row: UnpaidRegistration) =>
  `${row.currencyCode} ${row.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function paymentState(row: UnpaidRegistration): [string, string] {
  if (row.blockedReason) return [row.blockedReason, "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"];
  if (row.paymentFailed) return ["Payment failed", "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"];
  if (row.paymentStarted) return ["Did not finish paying", "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"];
  return ["Not paid", "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"];
}

/** Everyone who registered but has not paid, and the button that emails them their payment link */
export default function UnpaidRegistrationsPage() {
  const { formatDate } = useSystemDateFormat();
  const [type, setType] = useState<UnpaidType | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState<{ key: string; data: UnpaidList | null; error: string | null } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState<UnpaidRegistration[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<{ message: string; problems: string[] } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const key = [type, search, page, limit, reload].join("|");
  useEffect(() => {
    let cancelled = false;
    getUnpaidRegistrations({ type: type ?? undefined, search: search || undefined, page, limit }).then(
      (data) => {
        if (cancelled) return;
        // Confirming the last person on the last page leaves that page empty
        if (data.items.length === 0 && page > 1) setPage(page - 1);
        else {
          setState({ key, data, error: null });
          // Only people on screen can be selected
          setSelected((keys) => keys.filter((k) => data.items.some((row) => keyOf(row) === k && !row.blockedReason)));
        }
      },
      (err: unknown) =>
        !cancelled && setState({ key, data: null, error: err instanceof Error ? err.message : "Unable to load unpaid registrations" })
    );
    return () => {
      cancelled = true;
    };
  }, [key, type, search, page, limit]);

  const loading = state?.key !== key;
  const data = state?.data ?? null;
  const rows = data?.items ?? [];
  const canRemind = rows.filter((row) => !row.blockedReason);
  const chosen = canRemind.filter((row) => selected.includes(keyOf(row)));
  const total = data ? data.counts.COURSE + data.counts.MOCK_EXAM + data.counts.WORKSHOP : 0;

  const send = async (targets: UnpaidRegistration[]) => {
    let sent = 0;
    let paid = 0;
    const problems: string[] = [];
    for (const [index, row] of targets.entries()) {
      setProgress(index + 1);
      try {
        const outcome = await sendRegistrationReminder(row);
        if (outcome.alreadyPaid) paid += 1;
        else sent += 1;
      } catch (err) {
        problems.push(`${row.fullName} (${row.title}): ${err instanceof Error ? err.message : "not sent"}`);
      }
    }
    setProgress(null);
    setConfirming(null);
    setSelected([]);
    setResult({
      message: [`Reminder sent to ${people(sent)}.`, paid > 0 && `${people(paid)} had already paid, so their place is now confirmed.`].filter(Boolean).join(" "),
      problems,
    });
    setReload((n) => n + 1);
  };

  const reminded = (row: UnpaidRegistration) =>
    row.lastReminderAt ? `${row.reminderCount} sent, last ${formatDate(row.lastReminderAt)}` : "None sent";
  const checkbox = (row: UnpaidRegistration) => (
    <input
      type="checkbox"
      className="w-4 h-4 accent-emerald-600 disabled:opacity-30"
      aria-label={`Select ${row.fullName}`}
      disabled={Boolean(row.blockedReason)}
      checked={selected.includes(keyOf(row))}
      onChange={(e) => setSelected(e.target.checked ? [...selected, keyOf(row)] : selected.filter((k) => k !== keyOf(row)))}
    />
  );
  const contact = (row: UnpaidRegistration) => (
    <div className="min-w-0">
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{row.fullName}</p>
      <a href={`mailto:${row.email}`} className="block text-slate-500 dark:text-slate-400 hover:underline break-all">
        {row.email}
      </a>
      {row.phone && (
        <a href={`tel:${row.phone}`} className="block text-slate-500 dark:text-slate-400 hover:underline">
          {row.phone}
        </a>
      )}
    </div>
  );
  const item = (row: UnpaidRegistration) => (
    <>
      <p className="font-medium text-slate-800 dark:text-slate-200">{row.title}</p>
      <p className="text-slate-500 dark:text-slate-400">
        {[TYPE_LABEL[row.type], row.option, row.eventDate && formatDate(row.eventDate)].filter(Boolean).join(" · ")}
      </p>
    </>
  );
  const badge = (row: UnpaidRegistration) => {
    const [label, tone] = paymentState(row);
    return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${tone}`}>{label}</span>;
  };
  const remindButton = (row: UnpaidRegistration) =>
    !row.blockedReason && (
      <Button variant="outline" size="sm" onClick={() => setConfirming([row])} aria-label={`Send reminder to ${row.fullName}`}>
        Send reminder
      </Button>
    );

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={AlertCircleIcon}
        title="Unpaid registrations"
        description="People who registered for a course, mock exam or workshop but have not paid. Send a reminder to email them their payment link."
      />

      {result && (
        <div role="status" className="text-sm text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl p-4 space-y-1">
          <p className="font-medium">{result.message}</p>
          {result.problems.length > 0 && (
            <ul className="text-rose-700 dark:text-rose-300 list-disc pl-5">
              {result.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className={`${PANEL} p-4 flex flex-col lg:flex-row lg:items-end gap-4`}>
        <div className="flex flex-wrap gap-2 flex-1" role="group" aria-label="Show">
          {TABS.map(([value, label]) => (
            <Button
              key={label}
              size="sm"
              variant={type === value ? "primary" : "outline"}
              aria-pressed={type === value}
              onClick={() => {
                setType(value);
                setPage(1);
              }}
            >
              {label}
              {data && ` (${value ? data.counts[value] : total})`}
            </Button>
          ))}
        </div>
        <div className="w-full lg:w-72">
          <Input label="Search" type="search" placeholder="Name, email, phone or course" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        </div>
        <Button size="sm" disabled={chosen.length === 0} onClick={() => setConfirming(chosen)}>
          Send reminder to selected ({chosen.length})
        </Button>
      </div>

      {state?.error && !loading && <LoadError message={state.error} />}
      {!data && loading && <p className="text-sm text-slate-500">Loading unpaid registrations…</p>}
      {data && rows.length === 0 && (
        <p className={`${PANEL} p-10 text-center text-sm text-slate-500 dark:text-slate-400`}>
          {search || type ? "Nobody matches." : "Everyone who registered has paid."}
        </p>
      )}

      {rows.length > 0 && (
        <div className={`${PANEL} overflow-hidden text-xs text-slate-700 dark:text-slate-300 transition-opacity ${loading ? "opacity-50" : ""}`}>
          <table className="hidden lg:table w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-3 pl-4 w-8">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-emerald-600"
                    aria-label="Select everyone on this page"
                    disabled={canRemind.length === 0}
                    checked={canRemind.length > 0 && chosen.length === canRemind.length}
                    onChange={(e) => setSelected(e.target.checked ? canRemind.map(keyOf) : [])}
                  />
                </th>
                <th className="py-3 px-4">Person</th>
                <th className="py-3 px-4">Registered for</th>
                <th className="py-3 px-4 text-right">Fee</th>
                <th className="py-3 px-4">Registered on</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Reminders</th>
                <th className="py-3 px-4">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row) => (
                <tr key={keyOf(row)}>
                  <td className="py-3.5 pl-4">{checkbox(row)}</td>
                  <td className="py-3.5 px-4">{contact(row)}</td>
                  <td className="py-3.5 px-4">{item(row)}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap font-semibold tabular-nums text-slate-900 dark:text-white">{money(row)}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">{formatDate(row.registeredAt)}</td>
                  <td className="py-3.5 px-4">{badge(row)}</td>
                  <td className="py-3.5 px-4">{reminded(row)}</td>
                  <td className="py-3.5 px-4 text-right">{remindButton(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((row) => (
              <li key={keyOf(row)} className="p-4 flex gap-3">
                {checkbox(row)}
                <div className="flex-1 min-w-0 space-y-2.5">
                  {contact(row)}
                  <div>{item(row)}</div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">{money(row)}</span>
                    {badge(row)}
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">
                    Registered {formatDate(row.registeredAt)}. Reminders: {reminded(row)}
                  </p>
                  {remindButton(row)}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(data?.pagination.total ?? 0) > 0 && (
        <PaymentPaginationBar
          page={page}
          limit={limit}
          total={data?.pagination.total ?? 0}
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
          noun="unpaid registrations"
        />
      )}

      {confirming && (
        <Modal
          isOpen
          onClose={progress === null ? () => setConfirming(null) : () => {}}
          title={`Send a payment reminder to ${confirming.length === 1 ? confirming[0].fullName : people(confirming.length)}?`}
        >
          <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
            <p>Each email has what they registered for, the amount to pay and their payment link. We check with the bank first, in case they have already paid.</p>
            <ul className="max-h-48 overflow-y-auto text-xs space-y-1">
              {confirming.map((row) => (
                <li key={keyOf(row)} className="break-all">
                  {row.email} <span className="text-slate-500 dark:text-slate-400">({row.title})</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button variant="ghost" onClick={() => setConfirming(null)} disabled={progress !== null}>
                Cancel
              </Button>
              <Button onClick={() => send(confirming)} disabled={progress !== null}>
                {progress === null ? "Send" : `Sending ${progress} of ${confirming.length}…`}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
