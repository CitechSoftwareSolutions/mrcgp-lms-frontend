"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { groupModules } from "@/utils/subModules";

export interface ModuleSelectItem {
  moduleId: number;
  moduleName: string;
  parentModuleId?: number | null;
}

interface ModuleSelectProps {
  label?: string;
  required?: boolean;
  value: number | string | "";
  onChange: (moduleId: number | "") => void;
  modules: ModuleSelectItem[];
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  helperText?: string;
}

/**
 * One module dropdown that lists main modules. Clicking a main module selects
 * it; if it has sub-modules they open underneath it, in the same list, to
 * pick one instead.
 */
export function ModuleSelect({
  label,
  required,
  value,
  onChange,
  modules,
  placeholder = "Choose a module",
  disabled = false,
  error,
  helperText,
}: ModuleSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const groups = useMemo(
    () => groupModules(modules, (m) => m.moduleId, (m) => m.parentModuleId),
    [modules]
  );
  const selectedId = value === "" ? NaN : Number(value);
  const selectedGroup = groups.find(
    (g) => g.main.moduleId === selectedId || g.subs.some((s) => s.moduleId === selectedId)
  );
  const selectedSub = selectedGroup?.subs.find((s) => s.moduleId === selectedId);
  const selectedLabel = selectedGroup
    ? selectedSub
      ? `${selectedGroup.main.moduleName} › ${selectedSub.moduleName}`
      : selectedGroup.main.moduleName
    : "";

  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [isOpen]);

  const toggleOpen = () => {
    if (disabled) return;
    // Opening shows the chosen module's sub-modules
    if (!isOpen) setExpanded(selectedGroup && selectedGroup.subs.length > 0 ? selectedGroup.main.moduleId : null);
    setIsOpen(!isOpen);
  };

  const chooseMain = (moduleId: number, hasSubs: boolean) => {
    onChange(moduleId);
    if (hasSubs) {
      // Keep the list open, showing (or folding away) its sub-modules
      setExpanded((prev) => (prev === moduleId ? null : moduleId));
    } else {
      setIsOpen(false);
    }
  };

  const chooseSub = (moduleId: number) => {
    onChange(moduleId);
    setIsOpen(false);
  };

  const rowClass = (isSelected: boolean) =>
    `w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all duration-100 flex items-center justify-between gap-2 cursor-pointer ${
      isSelected
        ? "bg-primary/10 dark:bg-primary/20 text-primary font-bold shadow-2xs"
        : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-primary dark:hover:text-primary"
    }`;

  return (
    <div
      className="w-full relative"
      ref={containerRef}
      onKeyDown={(e) => {
        if (e.key === "Escape") setIsOpen(false);
      }}
    >
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          {label} {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full relative bg-white dark:bg-slate-800 border rounded-xl text-xs text-left transition-all duration-150 flex items-center shadow-2xs font-medium cursor-pointer pl-3.5 pr-10 py-2.5 ${
          isOpen
            ? "border-primary ring-2 ring-primary/20 shadow-sm"
            : error
            ? "border-rose-300 hover:border-rose-400"
            : "border-slate-200/90 dark:border-slate-700 hover:border-primary/60"
        } ${disabled ? "bg-slate-50 dark:bg-slate-900 text-slate-400 cursor-not-allowed" : "text-slate-800 dark:text-slate-200"}`}
      >
        <span className="truncate pr-2">
          {selectedLabel ? (
            <span className="font-semibold text-slate-900 dark:text-white">{selectedLabel}</span>
          ) : (
            <span className="text-slate-400 font-normal">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={`absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 stroke-[2.2] transition-transform duration-200 pointer-events-none ${
            isOpen ? "rotate-180 text-primary" : "text-slate-400"
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 z-[100] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl shadow-slate-900/10 dark:shadow-black/40 max-h-72 overflow-y-auto p-1.5 space-y-0.5"
        >
          {groups.length === 0 ? (
            <div className="py-4 px-4 text-center text-xs text-slate-400 font-medium">No modules available</div>
          ) : (
            groups.map(({ main, subs }) => {
              const hasSubs = subs.length > 0;
              const isExpanded = expanded === main.moduleId;
              const isSelected = main.moduleId === selectedId;
              return (
                <div key={main.moduleId}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => chooseMain(main.moduleId, hasSubs)}
                    className={rowClass(isSelected)}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {hasSubs && (
                        <ChevronRight
                          className={`w-3.5 h-3.5 shrink-0 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                        />
                      )}
                      <span className="truncate">{main.moduleName}</span>
                      {hasSubs && !isExpanded && (
                        <span className="text-[10px] font-normal text-slate-400 shrink-0">
                          {subs.length} sub-module{subs.length === 1 ? "" : "s"}
                        </span>
                      )}
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                  </button>

                  {hasSubs && isExpanded && (
                    <div className="ml-5 pl-2 mt-0.5 border-l-2 border-slate-100 dark:border-slate-800 space-y-0.5">
                      {subs.map((sub) => {
                        const subSelected = sub.moduleId === selectedId;
                        return (
                          <button
                            key={sub.moduleId}
                            type="button"
                            role="option"
                            aria-selected={subSelected}
                            onClick={() => chooseSub(sub.moduleId)}
                            className={rowClass(subSelected)}
                          >
                            <span className="truncate">{sub.moduleName}</span>
                            {subSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {error && <p className="text-[11px] font-medium text-rose-500 mt-1">{error}</p>}
      {helperText && !error && <p className="text-[11px] text-slate-400 mt-1">{helperText}</p>}
    </div>
  );
}
