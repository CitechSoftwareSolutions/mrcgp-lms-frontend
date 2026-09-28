import React, { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_MB = 5;

interface CourseCoverPickerProps {
  /** Newly chosen file, not yet uploaded */
  file: File | null;
  onFileChange: (file: File | null) => void;
  /** URL of the cover already saved on the course, if any */
  existingUrl?: string | null;
  /** Whether the saved cover is marked for removal */
  removeExisting?: boolean;
  onRemoveExistingChange?: (remove: boolean) => void;
}

export function CourseCoverPicker({
  file,
  onFileChange,
  existingUrl = null,
  removeExisting = false,
  onRemoveExistingChange,
}: CourseCoverPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [existingFailed, setExistingFailed] = useState(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!chosen) return;
    if (!ACCEPTED_TYPES.includes(chosen.type)) {
      setError("Please choose a JPEG, PNG or WebP image.");
      return;
    }
    if (chosen.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`The image must be ${MAX_SIZE_MB}MB or smaller.`);
      return;
    }
    setError(null);
    onFileChange(chosen);
    onRemoveExistingChange?.(false);
  }

  function handleRemove() {
    setError(null);
    if (file) {
      onFileChange(null);
    } else if (existingUrl) {
      onRemoveExistingChange?.(true);
    }
  }

  const shownUrl = previewUrl ?? (existingUrl && !removeExisting && !existingFailed ? existingUrl : null);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
        Cover Page <span className="text-slate-400 dark:text-slate-500 font-normal">(Optional)</span>
      </span>

      <div className="flex flex-col sm:flex-row gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
        <div className="w-full sm:w-48 aspect-video rounded-lg overflow-hidden border border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center shrink-0">
          {shownUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shownUrl}
              alt="Course cover preview"
              className="w-full h-full object-cover"
              onError={() => !previewUrl && setExistingFailed(true)}
            />
          ) : (
            <ImagePlus className="w-7 h-7 text-slate-300 dark:text-slate-600" />
          )}
        </div>

        <div className="flex flex-col justify-center gap-2 min-w-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
            Shown on the course card for admins and students, and on the public page for free courses. JPEG, PNG or
            WebP, up to {MAX_SIZE_MB}MB. A wide 16:9 image works best.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              {shownUrl ? "Replace Image" : "Upload Image"}
            </button>
            {shownUrl && (
              <button
                type="button"
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
            {removeExisting && !file && (
              <button
                type="button"
                onClick={() => onRemoveExistingChange?.(false)}
                className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 underline"
              >
                Undo remove
              </button>
            )}
          </div>
          {file && <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Selected: {file.name}</span>}
          {error && <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">{error}</span>}
        </div>
      </div>

      <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(",")} className="hidden" onChange={handleSelect} />
    </div>
  );
}
