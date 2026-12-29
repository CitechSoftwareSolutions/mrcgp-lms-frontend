"use client";

import React, { useEffect, useState } from "react";
import { AdminPageHeader, LoadError, PANEL } from "@/components/admin/AdminPageHeader";
import { Button } from "@/components/ui/Button";
import { CreditCardIcon, PlusIcon, Trash2Icon } from "@/components/ui/Icons";
import { Input } from "@/components/ui/Input";
import { getLmsCharge, getMarketRate, saveLmsCharge } from "@/services/superAdmin.service";
import type { LmsChargeSettings, MarketRate } from "@/types/lmsCharge.types";

interface TierForm {
  id: number;
  /** Ignored on the last row, which covers every longer course */
  maxWeeks: string;
  chargeUsd: string;
}

interface Form {
  isEnabled: boolean;
  autoRate: boolean;
  /** Typed by the super admin; not used while the rate is automatic */
  rate: string;
  eventUsd: string;
  tiers: TierForm[];
}

let nextId = 1;
const tier = (maxWeeks: string, chargeUsd: string): TierForm => ({ id: nextId++, maxWeeks, chargeUsd });

function toForm(settings: LmsChargeSettings | null): Form {
  return {
    isEnabled: settings?.isEnabled ?? true,
    autoRate: settings?.autoRate ?? true,
    rate: settings?.usdToLkrRate ? String(settings.usdToLkrRate) : "",
    eventUsd: String(settings?.eventChargeUsd ?? 2),
    tiers: settings
      ? settings.courseTiers.map((t) => tier(t.maxWeeks === null ? "" : String(t.maxWeeks), String(t.chargeUsd)))
      : [tier("1", "2"), tier("13", "10"), tier("26", "15"), tier("", "23")],
  };
}

function inRupees(usd: string, rate: string): string {
  const amount = Number(usd) * Number(rate);
  if (!usd || !rate || !Number.isFinite(amount)) return "";
  return `LKR ${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const STALE_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });

export default function LmsChargePage() {
  const [form, setForm] = useState<Form | null>(null);
  const [saved, setSaved] = useState<LmsChargeSettings | null>(null);
  const [market, setMarket] = useState<MarketRate | null>(null);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [openedAt] = useState(() => Date.now());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const show = (settings: LmsChargeSettings | null) => {
    setForm(toForm(settings));
    setSaved(settings);
  };

  useEffect(() => {
    getLmsCharge().then(show, (err: unknown) => setLoadError(err instanceof Error ? err.message : "Unable to load the LMS charge"));
    getMarketRate().then(setMarket, (err: unknown) => setMarketError(err instanceof Error ? err.message : "Today's rate could not be loaded"));
  }, []);

  if (loadError) return <LoadError message={loadError} />;
  if (!form) return <p className="text-sm text-slate-500">Loading…</p>;

  const set = (change: Partial<Form>) => {
    setForm({ ...form, ...change });
    setMessage(null);
  };
  const setTier = (id: number, change: Partial<TierForm>) =>
    set({ tiers: form.tiers.map((t) => (t.id === id ? { ...t, ...change } : t)) });
  const last = form.tiers.length - 1;
  const charging = Boolean(saved?.isEnabled && saved.usdToLkrRate);
  // What the rupee amounts on this page are worked out with
  const rate = form.autoRate ? String(market?.rate ?? saved?.usdToLkrRate ?? "") : form.rate;
  const stale =
    saved?.autoRate && saved.usdToLkrRate && saved.rateUpdatedAt && openedAt - new Date(saved.rateUpdatedAt).getTime() > STALE_AFTER_MS
      ? saved.rateUpdatedAt
      : null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      show(
        await saveLmsCharge({
          isEnabled: form.isEnabled,
          autoRate: form.autoRate,
          usdToLkrRate: form.autoRate ? null : Number(form.rate),
          eventChargeUsd: Number(form.eventUsd),
          courseTiers: form.tiers.map((t, i) => ({ maxWeeks: i === last ? null : Number(t.maxWeeks), chargeUsd: Number(t.chargeUsd) })),
        })
      );
      setMessage({ ok: true, text: "Saved. New registrations use these charges from now on." });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Could not save" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5 max-w-3xl">
      <AdminPageHeader
        icon={CreditCardIcon}
        title="LMS Charge"
        description="Added on top of the institute's fee for every online registration. Candidates see it as a separate line, converted to rupees."
      />

      {!saved?.usdToLkrRate && (
        <p className="text-sm text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl p-4">
          Nothing is being charged yet. Save this page to start.
        </p>
      )}
      {stale && (
        <p role="alert" className="text-sm text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl p-4">
          The rate has not updated since {when(stale)}. Save this page to use today&apos;s rate, or type your own.
        </p>
      )}

      <section className={`${PANEL} p-5 space-y-4`}>
        <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
          <input type="checkbox" className="w-4 h-4 accent-emerald-600" checked={form.isEnabled} onChange={(e) => set({ isEnabled: e.target.checked })} />
          Add the LMS charge to online registrations
        </label>
        <fieldset className="space-y-3">
          <legend className="text-sm font-bold text-slate-900 dark:text-white mb-2">US dollar to rupee rate</legend>
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input type="radio" name="rate-mode" className="w-4 h-4 mt-0.5 accent-emerald-600" checked={form.autoRate} onChange={() => set({ autoRate: true })} />
            <span>
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">Update automatically every day</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {market ? `Today's market rate: LKR ${market.rate.toFixed(2)} per dollar.` : marketError ?? "Loading today's rate…"} Your bank&apos;s own rate can
                be a little different.
              </span>
              {charging && saved?.autoRate && saved.rateUpdatedAt && (
                <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Charging at LKR {saved.usdToLkrRate?.toFixed(2)}, updated {when(saved.rateUpdatedAt)}.
                </span>
              )}
            </span>
          </label>
          <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
            <input
              type="radio"
              name="rate-mode"
              className="w-4 h-4 accent-emerald-600"
              checked={!form.autoRate}
              onChange={() => set({ autoRate: false, rate: form.rate || String(market?.rate ?? "") })}
            />
            Use my own rate
          </label>
          {!form.autoRate && (
            <div className="max-w-xs pl-6">
              <Input
                label="One US dollar in rupees (LKR)"
                type="number"
                required
                min="50"
                max="5000"
                step="0.0001"
                value={form.rate}
                onChange={(e) => set({ rate: e.target.value })}
                helperText="Stays the same until you change it."
              />
            </div>
          )}
        </fieldset>
      </section>

      <section className={`${PANEL} p-5 space-y-4`}>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Mock exams and workshops</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">One-day events, charged per booking.</p>
        </div>
        <div className="flex items-end gap-3">
          <div className="w-40">
            <Input label="Charge (US$)" type="number" required min="0" max="1000" step="0.01" value={form.eventUsd} onChange={(e) => set({ eventUsd: e.target.value })} />
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 pb-3">{inRupees(form.eventUsd, rate)}</span>
        </div>
      </section>

      <section className={`${PANEL} p-5 space-y-4`}>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Courses</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            By course length. 13 weeks is 3 months, 26 weeks is 6 months. A course uses the first row it fits in.
          </p>
        </div>
        <div className="space-y-3">
          {form.tiers.map((t, i) => (
            <div key={t.id} className="flex flex-wrap items-end gap-3">
              <div className="w-40">
                {i === last ? (
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 pb-2.5">Any longer course</p>
                ) : (
                  <Input id={`weeks-${t.id}`} label="Up to (weeks)" type="number" required min="1" step="1" value={t.maxWeeks} onChange={(e) => setTier(t.id, { maxWeeks: e.target.value })} />
                )}
              </div>
              <div className="w-40">
                <Input id={`usd-${t.id}`} label="Charge (US$)" type="number" required min="0" max="1000" step="0.01" value={t.chargeUsd} onChange={(e) => setTier(t.id, { chargeUsd: e.target.value })} />
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 pb-3 w-28">{inRupees(t.chargeUsd, rate)}</span>
              {i !== last && (
                <button
                  type="button"
                  aria-label={`Remove the row for ${t.maxWeeks || "new"} weeks`}
                  onClick={() => set({ tiers: form.tiers.filter((x) => x.id !== t.id) })}
                  className="p-2 mb-0.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <Trash2Icon className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        {form.tiers.length < 12 && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<PlusIcon className="w-4 h-4" />}
            onClick={() => set({ tiers: [...form.tiers.slice(0, last), tier("", ""), form.tiers[last]] })}
          >
            Add a course length
          </Button>
        )}
      </section>

      {message && (
        <p role={message.ok ? "status" : "alert"} className={`text-sm font-medium ${message.ok ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
          {message.text}
        </p>
      )}
      <Button type="submit" isLoading={saving}>
        Save
      </Button>
    </form>
  );
}
