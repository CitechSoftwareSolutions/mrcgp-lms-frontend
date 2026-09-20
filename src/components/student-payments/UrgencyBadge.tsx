import React from "react";
import { AlertCircle, Calendar, CheckCircle2, Clock3 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { InstallmentUrgency, SOON_WITHIN_DAYS, URGENT_WITHIN_DAYS } from "../../utils/studentPayments";

/**
 * Installment colour coding.
 *
 * Semantic status colours use the green / red / yellow families on purpose:
 * the theme's accent switcher rewrites every emerald-* class, which would turn
 * "paid = green" into the accent colour. Colour is never the only signal:
 * each state also has an icon and a text label.
 */
export interface UrgencyStyle {
  /** Row / card container */
  row: string;
  /** Left accent stripe */
  bar: string;
  /** Pill */
  badge: string;
  /** Emphasised text */
  text: string;
  icon: LucideIcon;
}

export const URGENCY_STYLES: Record<InstallmentUrgency, UrgencyStyle> = {
  paid: {
    row: "bg-green-50/70 border-green-200",
    bar: "bg-green-500",
    badge: "bg-green-100 text-green-800 border-green-200",
    text: "text-green-700",
    icon: CheckCircle2,
  },
  overdue: {
    row: "bg-red-50 border-red-200",
    bar: "bg-red-600",
    badge: "bg-red-100 text-red-800 border-red-200",
    text: "text-red-700",
    icon: AlertCircle,
  },
  urgent: {
    row: "bg-red-50 border-red-200",
    bar: "bg-red-500",
    badge: "bg-red-100 text-red-800 border-red-200",
    text: "text-red-700",
    icon: AlertCircle,
  },
  soon: {
    row: "bg-yellow-50 border-yellow-300",
    bar: "bg-yellow-400",
    badge: "bg-yellow-100 text-yellow-900 border-yellow-300",
    text: "text-yellow-800",
    icon: Clock3,
  },
  normal: {
    row: "bg-white border-slate-200",
    bar: "bg-slate-300",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    text: "text-slate-600",
    icon: Calendar,
  },
};

export function UrgencyBadge({ urgency, label }: { urgency: InstallmentUrgency; label: string }) {
  const style = URGENCY_STYLES[urgency];
  const Icon = style.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${style.badge}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

const LEGEND: { urgency: InstallmentUrgency; label: string }[] = [
  { urgency: "urgent", label: `Due within ${URGENT_WITHIN_DAYS} days, or overdue` },
  { urgency: "soon", label: `Due within a week` },
  { urgency: "normal", label: `Due later than ${SOON_WITHIN_DAYS} days` },
  { urgency: "paid", label: "Paid" },
];

export function UrgencyLegend() {
  return (
    <ul aria-label="Installment colour key" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
      {LEGEND.map(({ urgency, label }) => (
        <li key={urgency} className="flex items-center gap-2">
          <span aria-hidden="true" className={`w-3 h-3 rounded-sm ${URGENCY_STYLES[urgency].bar}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}
