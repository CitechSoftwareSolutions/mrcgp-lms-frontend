"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ChevronDown, LayoutGrid, List } from "lucide-react";

/** How a course's modules are shown: one card per module, or every module expanded in a list. */
export type ModuleViewMode = "cards" | "list";

/** The student's chosen view, remembered in this browser under `storageKey`. */
export function useModuleViewMode(storageKey: string) {
  const [mode, setMode] = useState<ModuleViewMode>("cards");

  useEffect(() => {
    // Saved preferences are only readable in the browser.
    const saved = window.localStorage.getItem(storageKey);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === "cards" || saved === "list") setMode(saved);
  }, [storageKey]);

  const choose = useCallback(
    (next: ModuleViewMode) => {
      setMode(next);
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // Private browsing can refuse storage; the choice still applies now.
      }
    },
    [storageKey]
  );

  return [mode, choose] as const;
}

/** Two icon buttons that switch between the card and list views. */
export function ModuleViewToggle({
  mode,
  onChange,
}: {
  mode: ModuleViewMode;
  onChange: (mode: ModuleViewMode) => void;
}) {
  const options: { value: ModuleViewMode; label: string; Icon: typeof LayoutGrid }[] = [
    { value: "cards", label: "Module cards", Icon: LayoutGrid },
    { value: "list", label: "List of all modules", Icon: List },
  ];
  return (
    <div
      role="group"
      aria-label="Module view"
      className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60"
    >
      {options.map(({ value, label, Icon }) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            aria-pressed={active}
            title={label}
            aria-label={label}
            className={`w-8 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              active
                ? "bg-white dark:bg-slate-900 text-primary shadow-xs border border-slate-200 dark:border-slate-700"
                : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            }`}
          >
            <Icon className="w-4 h-4" />
          </button>
        );
      })}
    </div>
  );
}

/** One module in the list view: its name as a header that folds its contents away. */
export function ModuleSection({
  title,
  countLabel,
  open,
  onToggle,
  children,
  nested = false,
}: {
  /** A sub-module inside its main module: lighter and smaller */
  nested?: boolean;
  title: string;
  /** e.g. "3 materials" or "No recordings yet" */
  countLabel: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section
      className={
        nested
          ? "bg-slate-50/70 dark:bg-slate-800/30 rounded-lg border border-slate-200/80 dark:border-slate-800 overflow-hidden"
          : "bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden"
      }
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`w-full flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer ${nested ? "px-3 py-2" : "px-4 py-3"}`}
      >
        <span className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? "" : "-rotate-90"}`} />
        </span>
        <span className={`font-bold text-slate-900 dark:text-white flex-1 min-w-0 truncate ${nested ? "text-xs" : "text-sm"}`}>{title}</span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{countLabel}</span>
      </button>
      {open && (
        <div className={`border-t border-slate-100 dark:border-slate-800 ${nested ? "px-3 py-2.5" : "px-4 py-3"}`}>{children}</div>
      )}
    </section>
  );
}

/** Which modules are folded away; every module starts open. */
export function useCollapsedModules() {
  const [collapsed, setCollapsed] = useState<Set<number>>(() => new Set());
  const toggle = useCallback((id: number) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  return { isOpen: (id: number) => !collapsed.has(id), toggle };
}
