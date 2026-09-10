"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  X,
  RotateCcw,
} from "lucide-react";

export interface UIDatePickerProps {
  id?: string;
  name?: string;
  label?: string;
  value?: string;
  onChange?: (e: { target: { value: string; name?: string } }) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  className?: string;
  wrapperClassName?: string;
  onClear?: () => void;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseISODate(dateStr?: string): Date | null {
  if (!dateStr || dateStr.length < 10) return null;
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    if (!isNaN(y) && !isNaN(m) && !isNaN(d) && y > 1900 && m >= 0 && m <= 11 && d >= 1 && d <= 31) {
      return new Date(y, m, d);
    }
  }
  return null;
}

function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Automatically format numeric keystrokes into YYYY-MM-DD
 */
function applyDateMask(rawInput: string, prevVal: string): string {
  const isDeleting = rawInput.length < prevVal.length;

  // Extract only numbers (max 8 digits for YYYYMMDD)
  const digits = rawInput.replace(/\D/g, "").slice(0, 8);

  if (!digits) return "";

  if (isDeleting) {
    // Keep clean format during backspacing
    if (digits.length <= 4) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  }

  // Forward typing auto-dash formatting
  if (digits.length <= 4) {
    return digits.length === 4 ? `${digits}-` : digits;
  }
  if (digits.length <= 6) {
    const month = digits.slice(4);
    return month.length === 2 ? `${digits.slice(0, 4)}-${month}-` : `${digits.slice(0, 4)}-${month}`;
  }
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
}

export const UIDatePicker: React.FC<UIDatePickerProps> = ({
  id,
  name,
  label,
  value = "",
  onChange,
  placeholder = "YYYY-MM-DD",
  error,
  helperText,
  required,
  disabled = false,
  min,
  max,
  className = "",
  wrapperClassName = "",
  onClear,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const parsedValue = useMemo(() => parseISODate(value), [value]);

  // Calendar view navigation state (Month & Year)
  const [viewDate, setViewDate] = useState<Date>(() => {
    return parsedValue || new Date();
  });

  // Keep viewDate in sync when value changes externally or is typed
  useEffect(() => {
    if (parsedValue) {
      setViewDate(parsedValue);
    }
  }, [value, parsedValue]);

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

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const handlePrevMonth = () => {
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const handleSelectDate = (date: Date) => {
    if (disabled) return;
    const formatted = formatISODate(date);
    setIsOpen(false);
    if (onChange) {
      onChange({
        target: {
          value: formatted,
          name: name || id,
        },
      });
    }
    inputRef.current?.focus();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const formattedVal = applyDateMask(rawVal, value);

    if (onChange) {
      onChange({
        target: {
          value: formattedVal,
          name: name || id,
        },
      });
    }

    const parsed = parseISODate(formattedVal);
    if (parsed) {
      setViewDate(parsed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
    } else if (
      // Allow navigation and control keys
      e.key === "Backspace" ||
      e.key === "Delete" ||
      e.key === "Tab" ||
      e.key === "ArrowLeft" ||
      e.key === "ArrowRight" ||
      e.key === "Home" ||
      e.key === "End" ||
      e.ctrlKey ||
      e.metaKey
    ) {
      return;
    } else if (!/^[0-9]$/.test(e.key) && e.key !== "-") {
      // Block any non-numeric letters or special symbols
      e.preventDefault();
    }
  };

  const handleClear = () => {
    if (disabled) return;
    if (onChange) {
      onChange({
        target: {
          value: "",
          name: name || id,
        },
      });
    }
    if (onClear) onClear();
    inputRef.current?.focus();
  };

  const handleSelectToday = () => {
    handleSelectDate(new Date());
  };

  // Generate calendar grid days
  const calendarGrid = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    const days: Array<{
      date: Date;
      isCurrentMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
      isDisabled: boolean;
    }> = [];

    const todayStr = formatISODate(new Date());
    const selectedStr = parsedValue ? formatISODate(parsedValue) : "";

    // Prev month padding days
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - 1, daysInPrevMonth - i);
      const dStr = formatISODate(d);
      const isDis = (!!min && dStr < min) || (!!max && dStr > max);
      days.push({
        date: d,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedStr,
        isDisabled: isDis,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(currentYear, currentMonth, day);
      const dStr = formatISODate(d);
      const isDis = (!!min && dStr < min) || (!!max && dStr > max);
      days.push({
        date: d,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedStr,
        isDisabled: isDis,
      });
    }

    // Next month padding days to complete grid
    const totalSlots = days.length <= 35 ? 35 : 42;
    const remaining = totalSlots - days.length;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(currentYear, currentMonth + 1, day);
      const dStr = formatISODate(d);
      const isDis = (!!min && dStr < min) || (!!max && dStr > max);
      days.push({
        date: d,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedStr,
        isDisabled: isDis,
      });
    }

    return days;
  }, [currentYear, currentMonth, parsedValue, min, max]);

  return (
    <div className={`w-full relative ${wrapperClassName}`} ref={containerRef}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {label} {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
      )}

      {/* Input container allowing numbers-only typing with auto YYYY-MM-DD mask */}
      <div className="relative w-full">
        {/* Clickable Calendar Icon on Left */}
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          onClick={() => {
            setIsOpen(!isOpen);
            inputRef.current?.focus();
          }}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#006c49] transition-colors cursor-pointer flex items-center justify-center p-0.5"
          title="Open Calendar"
        >
          <CalendarIcon className={`w-3.5 h-3.5 ${isOpen ? "text-[#006c49]" : "text-slate-400"}`} />
        </button>

        {/* Real keyboard-typeable text input with auto mask */}
        <input
          ref={inputRef}
          type="text"
          id={id}
          name={name}
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          maxLength={10}
          disabled={disabled}
          required={required}
          className={`w-full bg-white dark:bg-slate-800 border rounded-xl text-xs text-slate-800 dark:text-slate-200 font-medium pl-9 pr-8 py-2.5 shadow-2xs transition-all duration-150 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed ${
            isOpen
              ? "border-emerald-600 ring-2 ring-emerald-500/20 shadow-sm"
              : error
              ? "border-rose-300 hover:border-rose-400"
              : "border-slate-200/90 dark:border-slate-700 hover:border-emerald-600/60"
          } ${className}`}
        />

        {/* Clear Date Button */}
        {value && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors cursor-pointer"
            title="Clear date"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Custom Emerald Themed Floating Calendar Widget */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 z-[100] bg-white dark:bg-slate-900 border border-emerald-100/90 dark:border-emerald-950/60 rounded-2xl shadow-xl shadow-emerald-950/10 p-3.5 w-72 animate-in fade-in zoom-in-95 duration-150 select-none">
          {/* Calendar Header: Month, Year, Controls */}
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1">
              <span className="text-emerald-600 font-extrabold">{MONTH_NAMES[currentMonth]}</span>
              <span className="text-slate-600 dark:text-slate-400">{currentYear}</span>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-colors cursor-pointer"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-colors cursor-pointer"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels Header */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {DAYS_SHORT.map((day) => (
              <span key={day} className="text-[10px] font-bold text-slate-400 uppercase">
                {day}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarGrid.map((item, idx) => {
              const dayNumber = item.date.getDate();

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={item.isDisabled}
                  onClick={() => handleSelectDate(item.date)}
                  className={`h-7 w-7 mx-auto rounded-lg text-xs font-semibold flex items-center justify-center transition-all duration-100 cursor-pointer ${
                    item.isDisabled
                      ? "text-slate-200 cursor-not-allowed bg-transparent"
                      : item.isSelected
                      ? "bg-emerald-600 text-white font-bold shadow-xs shadow-emerald-600/30 scale-105"
                      : item.isToday
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 font-bold border border-emerald-300 dark:border-emerald-800"
                      : item.isCurrentMonth
                      ? "text-slate-700 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-600"
                      : "text-slate-300 hover:bg-slate-50 hover:text-slate-500"
                  }`}
                >
                  {dayNumber}
                </button>
              );
            })}
          </div>

          {/* Bottom Actions */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={handleSelectToday}
              className="font-bold text-emerald-600 hover:underline cursor-pointer flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Today
            </button>
            {value && (
              <button
                type="button"
                onClick={handleClear}
                className="font-semibold text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {error && <p className="text-[11px] font-medium text-rose-500 mt-1">{error}</p>}
      {helperText && !error && (
        <p className="text-[11px] text-slate-400 mt-1">{helperText}</p>
      )}
    </div>
  );
};
