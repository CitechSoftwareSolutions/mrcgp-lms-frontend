"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface UISelectOption {
  value: string | number;
  label: string;
  sublabel?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface UISelectProps {
  id?: string;
  name?: string;
  label?: string;
  value?: string | number;
  onChange?: (e: { target: { value: string; name?: string } }) => void;
  options?: UISelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  wrapperClassName?: string;
  children?: React.ReactNode;
}

function extractTextFromChildren(childrenNode: any): string {
  if (childrenNode === null || childrenNode === undefined) return "";
  if (typeof childrenNode === "string" || typeof childrenNode === "number") {
    return String(childrenNode);
  }
  if (Array.isArray(childrenNode)) {
    return childrenNode.map(extractTextFromChildren).join("");
  }
  if (React.isValidElement(childrenNode)) {
    return extractTextFromChildren((childrenNode.props as any)?.children);
  }
  return String(childrenNode);
}

export const UISelect: React.FC<UISelectProps> = ({
  id,
  name,
  label,
  value = "",
  onChange,
  options,
  placeholder = "-- Select an option --",
  icon,
  error,
  helperText,
  required,
  disabled = false,
  className = "",
  wrapperClassName = "",
  children,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Parse options cleanly from either `options` prop or `children` <option> elements
  const parsedOptions = useMemo<UISelectOption[]>(() => {
    if (options && options.length > 0) {
      return options;
    }

    const extracted: UISelectOption[] = [];
    if (children) {
      React.Children.forEach(children, (child) => {
        if (React.isValidElement(child)) {
          const props = child.props as any;
          extracted.push({
            value: props.value ?? "",
            label: extractTextFromChildren(props.children),
            disabled: !!props.disabled,
          });
        }
      });
    }
    return extracted;
  }, [options, children]);

  const selectedOption = useMemo(() => {
    return parsedOptions.find((opt) => String(opt.value) === String(value));
  }, [parsedOptions, value]);

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen]);

  const handleSelect = (optValue: string | number) => {
    if (disabled) return;
    setIsOpen(false);
    if (onChange) {
      onChange({
        target: {
          value: String(optValue),
          name: name || id,
        },
      });
    }
  };

  return (
    <div className={`w-full relative ${wrapperClassName}`} ref={containerRef}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {label} {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
      )}

      {/* Hidden input for standard form serialization */}
      <input type="hidden" name={name} value={value} />

      {/* Trigger Button */}
      <button
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full relative bg-white dark:bg-slate-800 border rounded-xl text-xs text-left transition-all duration-150 flex items-center justify-between shadow-2xs font-medium cursor-pointer ${
          icon ? "pl-9" : "pl-3.5"
        } pr-10 py-2.5 ${
          isOpen
            ? "border-emerald-600 ring-2 ring-emerald-500/20 shadow-sm"
            : error
            ? "border-rose-300 hover:border-rose-400"
            : "border-slate-200/90 dark:border-slate-700 hover:border-emerald-600/60"
        } ${disabled ? "bg-slate-50 text-slate-400 cursor-not-allowed" : "text-slate-800 dark:text-slate-200"} ${className}`}
      >
        {/* Left Icon */}
        {icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none flex items-center justify-center">
            {icon}
          </div>
        )}

        {/* Selected Label Display */}
        <div className="truncate pr-2">
          {selectedOption && selectedOption.value !== "" ? (
            <span className="font-semibold text-slate-900 dark:text-white">{selectedOption.label}</span>
          ) : (
            <span className="text-slate-400 font-normal">{placeholder}</span>
          )}
        </div>

        {/* Custom Chevron with comfortable right padding */}
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none flex items-center justify-center">
          <ChevronDown
            className={`w-4 h-4 stroke-[2.2] transition-transform duration-200 ${
              isOpen ? "rotate-180 text-emerald-600" : "text-slate-400"
            }`}
          />
        </div>
      </button>

      {/* Floating Dropdown Menu (Styled in Green System Theme with High Z-Index) */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-[100] bg-white dark:bg-slate-900 border border-emerald-100/90 dark:border-emerald-950/60 rounded-2xl shadow-xl shadow-emerald-950/10 max-h-60 overflow-y-auto p-1.5 animate-in fade-in zoom-in-95 duration-150">
          {parsedOptions.length === 0 ? (
            <div className="py-3 px-4 text-center text-xs text-slate-400 font-medium">
              No options available
            </div>
          ) : (
            <div className="space-y-0.5">
              {parsedOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                const isPlaceholder = opt.value === "";

                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-100 flex items-center justify-between cursor-pointer ${
                      opt.disabled
                        ? "text-slate-300 bg-transparent cursor-not-allowed"
                        : isSelected
                        ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-bold shadow-2xs"
                        : isPlaceholder
                        ? "text-slate-400 hover:bg-slate-50 italic"
                        : "text-slate-700 dark:text-slate-300 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 hover:text-emerald-600"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                      <div className="truncate">
                        <span className="block truncate">{opt.label}</span>
                        {opt.sublabel && (
                          <span className="text-[10px] text-slate-400 font-normal block -mt-0.5">
                            {opt.sublabel}
                          </span>
                        )}
                      </div>
                    </div>

                    {isSelected && !isPlaceholder && (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {error && <p className="text-[11px] font-medium text-rose-500 mt-1">{error}</p>}
      {helperText && !error && (
        <p className="text-[11px] text-slate-400 mt-1">{helperText}</p>
      )}
    </div>
  );
};
