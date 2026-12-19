"use client";

import React from "react";

/**
 * Building blocks for the admin forms (material upload, recording form):
 * numbered sections, an on/off setting, and the plain field style.
 */

export const FIELD_CLASS =
  "w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 shadow-2xs focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary";

/** One numbered part of the form. */
export function FormSection({
  step,
  title,
  hint,
  children,
}: {
  step: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
      <header className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200/70 dark:border-slate-800">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary text-on-primary text-[10px] font-bold shrink-0">
          {step}
        </span>
        <div className="min-w-0">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white m-0 leading-tight">{title}</h4>
          {hint && <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0 leading-tight mt-0.5">{hint}</p>}
        </div>
      </header>
      <div className="p-4 space-y-4">{children}</div>
    </section>
  );
}

/** An on/off setting with a short explanation. */
export function ToggleRow({
  checked,
  onToggle,
  icon,
  title,
  hint,
}: {
  checked: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
        checked
          ? "bg-primary/10 border-primary/30 dark:bg-primary/20 dark:border-primary/40"
          : "bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
      }`}
    >
      <span className="flex items-center gap-3 min-w-0">
        <span
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
            checked ? "bg-primary text-on-primary" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
          }`}
        >
          {icon}
        </span>
        <span className="min-w-0">
          <span className="text-xs font-bold text-slate-900 dark:text-white block leading-snug">{title}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">{hint}</span>
        </span>
      </span>
      <span
        className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-200 shrink-0 ${
          checked ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
        }`}
      >
        <span
          className={`block w-4.5 h-4.5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ${
            checked ? "translate-x-4.5" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}
