import React, { useEffect, useId, useRef, useState } from "react";
import { fetchStudents, StudentRecord } from "../../lib/student-api";
import { SearchIcon, XIcon } from "../ui/Icons";

const RESULT_LIMIT = 20;
const SEARCH_DELAY_MS = 250;

interface StudentPickerProps {
  /** Only students who are not yet in this batch are offered */
  batchId: number;
  value: StudentRecord | null;
  onChange: (student: StudentRecord | null) => void;
  disabled?: boolean;
}

/**
 * Type-ahead student picker: as the admin types part of a student ID, name, email or phone, the
 * students who are NOT already in the batch are listed underneath. The list sits in the page flow
 * (not floating) so the modal's scroll area never clips it.
 */
export function StudentPicker({ batchId, value, onChange, disabled = false }: StudentPickerProps) {
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestRef = useRef(0);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<StudentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Stop a pending search and ignore any response still in flight once the picker goes away
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      requestRef.current += 1;
    };
  }, []);

  // Keep the keyboard-highlighted option visible inside the scrolling list
  useEffect(() => {
    if (open) document.getElementById(`${listId}-opt-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, listId]);

  async function search(term: string) {
    const requestId = ++requestRef.current;
    setLoading(true);
    setLoadError(null);
    try {
      const { students, pagination } = await fetchStudents({
        search: term.trim() || undefined,
        excludeBatchId: batchId,
        limit: RESULT_LIMIT,
      });
      if (requestId !== requestRef.current) return; // a newer search has replaced this one
      setResults(students);
      setTotal(pagination.total);
      setActiveIndex(0);
      setLoaded(true);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setLoadError(err instanceof Error ? err.message : "Could not load students.");
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }

  function scheduleSearch(term: string) {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void search(term), SEARCH_DELAY_MS);
  }

  function handleFocus() {
    setOpen(true);
    if (!loaded && !loading) void search(query);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const term = e.target.value;
    setQuery(term);
    setOpen(true);
    setLoading(true); // shows the list as refreshing while the typing settles
    scheduleSearch(term);
  }

  function select(student: StudentRecord) {
    onChange(student);
    setOpen(false);
    setQuery("");
    setLoaded(false); // the next visit reloads, so it never offers someone assigned in the meantime
  }

  function clear() {
    onChange(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActiveIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open) {
      e.preventDefault(); // Enter picks the highlighted student; it never submits the form from here
      const highlighted = results[activeIndex];
      if (highlighted && !loading) select(highlighted);
    } else if (e.key === "Escape" && open) {
      e.stopPropagation(); // closes the list only, not the whole dialog
      setOpen(false);
    }
  }

  function handleBlur(e: React.FocusEvent<HTMLDivElement>) {
    if (!containerRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
  }

  const labelEl = (
    <span className="text-xs font-semibold text-slate-700 tracking-tight">
      Student ID<span className="text-rose-500 ml-0.5">*</span>
    </span>
  );

  if (value) {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {labelEl}
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50/60 px-3 py-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{value.user.fullName}</p>
            <p className="text-xs text-slate-600 truncate">
              <span className="font-mono font-semibold">{value.studentCode}</span> · {value.user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={clear}
            disabled={disabled}
            aria-label="Choose a different student"
            className="shrink-0 p-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const trimmedQuery = query.trim();

  return (
    <div ref={containerRef} onBlur={handleBlur} className="w-full flex flex-col gap-1.5">
      <label htmlFor={`${listId}-input`} className="text-xs font-semibold text-slate-700 tracking-tight">
        Student ID or Name<span className="text-rose-500 ml-0.5">*</span>
      </label>
      <div className="relative flex items-center">
        <div className="absolute left-3 pointer-events-none text-slate-400 flex items-center">
          <SearchIcon className="w-4 h-4" />
        </div>
        <input
          id={`${listId}-input`}
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results.length > 0 ? `${listId}-opt-${activeIndex}` : undefined}
          autoComplete="off"
          disabled={disabled}
          placeholder="Type an ID, name or email, e.g. STU-2026-00"
          value={query}
          onChange={handleChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          className="w-full text-sm bg-white text-slate-900 border border-slate-300 hover:border-slate-400 rounded-lg h-9.5 pl-9 pr-3 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
        />
      </div>

      {open && (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
          {loadError ? (
            <div className="p-3 text-xs text-rose-700 flex items-center justify-between gap-3">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void search(query)}
                className="font-semibold underline underline-offset-2 cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          ) : results.length > 0 ? (
            <>
              <ul
                id={listId}
                role="listbox"
                aria-label="Students not yet in this batch"
                className={`max-h-52 overflow-y-auto divide-y divide-slate-100 transition-opacity ${loading ? "opacity-60" : ""}`}
              >
                {results.map((student, index) => (
                  <li
                    key={student.studentId}
                    id={`${listId}-opt-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    // mouse-down (not click) so the input keeps focus and the list is still there to be picked from
                    onMouseDown={(e) => {
                      e.preventDefault();
                      select(student);
                    }}
                    onMouseMove={() => setActiveIndex(index)}
                    className={`px-3 py-2 cursor-pointer ${index === activeIndex ? "bg-emerald-50" : "bg-white"}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900 shrink-0">{student.studentCode}</span>
                      <span className="text-sm text-slate-700 truncate">{student.user.fullName}</span>
                      {student.user.status !== "ACTIVE" && (
                        <span className="ml-auto shrink-0 text-[10px] font-semibold uppercase rounded border border-amber-200 bg-amber-50 text-amber-700 px-1.5 py-0.5">
                          {student.user.status}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">{student.user.email}</p>
                  </li>
                ))}
              </ul>
              {total > results.length && (
                <p className="px-3 py-1.5 text-[11px] text-slate-500 bg-slate-50 border-t border-slate-100">
                  Showing {results.length} of {total}. Keep typing to narrow the list.
                </p>
              )}
            </>
          ) : loading || !loaded ? (
            <p className="p-3 text-xs text-slate-500">Searching…</p>
          ) : (
            <p className="p-3 text-xs text-slate-500">
              {trimmedQuery
                ? `No student matching "${trimmedQuery}" is available. They may already be in this batch.`
                : "Every registered student is already in this batch."}
            </p>
          )}
        </div>
      )}

      <p className="text-xs text-slate-500">Search by student ID, name, email or phone.</p>
    </div>
  );
}
