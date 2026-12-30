"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { liveClassUrlError } from "@/utils/liveClassUrl";

interface LiveClassLinkPanelProps {
  /** The saved link, or null when the batch has none */
  url: string | null;
  onSave: (url: string) => Promise<void>;
  onToast: (type: "success" | "error", message: string, title?: string) => void;
}

/** The online class (Zoom) link of a batch, which its students see in their LMS */
export function LiveClassLinkPanel({ url, onSave, onToast }: LiveClassLinkPanelProps) {
  const [draft, setDraft] = useState(url ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const trimmed = draft.trim();
  const changed = trimmed !== (url ?? "");

  async function save() {
    const problem = liveClassUrlError(trimmed);
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      await onSave(trimmed);
      onToast(
        "success",
        trimmed ? "Students in this batch can now see the link in their LMS." : "The link is removed from the students' LMS.",
        "Live class link"
      );
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Something went wrong", "Could not save the link");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
      <h2 className="text-sm font-bold text-slate-900 dark:text-white m-0">Live class link (Zoom)</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4 leading-relaxed">
        Students in this batch see a &ldquo;Join live class&rdquo; button on their dashboard and in this course. It is
        hidden from students whose payment is overdue.
      </p>
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <div className="flex-1">
          <Input
            aria-label="Live class link"
            placeholder="https://zoom.us/j/123456789"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            error={error ?? undefined}
            maxLength={1000}
          />
        </div>
        <Button type="button" variant="primary" onClick={save} isLoading={saving} disabled={!changed || saving}>
          Save link
        </Button>
      </div>
    </div>
  );
}
