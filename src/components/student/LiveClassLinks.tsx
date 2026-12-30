"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Video } from "lucide-react";
import { fetchStudentLiveClassesApi, StudentLiveClass } from "@/lib/student-live-classes-api";

/**
 * "Join live class" for each of the student's batches that has an online class link,
 * or only those of one course. Shows nothing when there is no link to join.
 */
export function LiveClassLinks({ courseId }: { courseId?: number }) {
  const [classes, setClasses] = useState<StudentLiveClass[]>([]);
  const [failed, setFailed] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetchStudentLiveClassesApi()
      .then((list) => alive && setClasses(list))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  async function copy(item: StudentLiveClass) {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.batchId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Copying is a convenience; the Join button still works
    }
  }

  if (failed) {
    return (
      <p role="alert" className="text-xs text-amber-700 dark:text-amber-400 m-0">
        We couldn&rsquo;t load your live class link. Refresh the page to try again.
      </p>
    );
  }

  const shown = courseId === undefined ? classes : classes.filter((c) => c.courseId === courseId);
  if (shown.length === 0) return null;

  return (
    <section aria-label="Live online classes" className="flex flex-col gap-3">
      {shown.map((item) => (
        <div
          key={item.batchId}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/40"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-sky-600 text-white shrink-0">
              <Video className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold text-sky-700 dark:text-sky-300">Live online class</span>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white m-0 leading-snug">{item.courseName}</h2>
              <span className="block text-xs text-slate-600 dark:text-slate-400 mt-0.5">Batch: {item.batchName}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => copy(item)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors cursor-pointer"
            >
              {copiedId === item.batchId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === item.batchId ? "Copied" : "Copy link"}
            </button>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-sky-600 hover:bg-sky-700 text-white transition-colors"
            >
              Join live class
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      ))}
    </section>
  );
}
