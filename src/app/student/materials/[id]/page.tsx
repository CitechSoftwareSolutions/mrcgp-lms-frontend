"use client";

import React, { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Download,
  FileText,
  FileType,
  Image as ImageIcon,
  Link as LinkIcon,
  Lock,
  StickyNote,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { MedicalDNALoader } from "@/components/common/MedicalDNALoader";
import { NoteContent } from "@/components/materials/NoteContent";
import {
  downloadMaterial,
  getMyMaterial,
  getMyMaterials,
  markMaterialOpened,
} from "@/services/studentMaterial.service";
import {
  STUDENT_MATERIAL_CATEGORY_LABELS,
  type StudentMaterial,
  type StudentMaterialType,
} from "@/types/studentMaterial.types";

const TYPE_ICONS: Record<StudentMaterialType, React.ElementType> = {
  PDF: FileText,
  DOCUMENT: FileType,
  IMAGE: ImageIcon,
  LINK: LinkIcon,
  TEXT: StickyNote,
};

/**
 * A written note, read as its own page: the note on the left, and the rest of
 * its module on the right to move between materials.
 */
export default function StudentNotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const materialId = Number(id);
  const router = useRouter();

  const [material, setMaterial] = useState<StudentMaterial | null>(null);
  const [siblings, setSiblings] = useState<StudentMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const found = await getMyMaterial(materialId);
        if (ignore) return;
        setMaterial(found);
        // Reading the note counts as opening it
        if (!found.isPaymentLocked && !found.isCompleted) {
          markMaterialOpened(found.materialId).catch(() => {
            // Not worth interrupting the reader; the next load corrects it.
          });
        }
        if (found.course && found.module) {
          const list = await getMyMaterials({
            courseId: found.course.courseId,
            moduleId: found.module.moduleId,
            limit: 100,
          });
          if (!ignore) setSiblings(list.materials);
        }
      } catch (err: unknown) {
        if (!ignore) setError(err instanceof Error ? err.message : "Unable to load this note.");
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    if (Number.isInteger(materialId) && materialId > 0) load();
    else {
      setError("This note does not exist.");
      setLoading(false);
    }
    return () => {
      ignore = true;
    };
  }, [materialId]);

  const moduleHref = useMemo(() => {
    if (!material?.course || !material.module) return "/student/materials";
    return `/student/materials?course=${material.course.courseId}&module=${material.module.moduleId}`;
  }, [material]);

  // Another material in the module opens the way it would from the module page
  const openSibling = (item: StudentMaterial) => {
    if (item.materialId === materialId || item.isPaymentLocked) return;
    if (item.materialType === "TEXT") {
      router.push(`/student/materials/${item.materialId}`);
    } else if (item.materialType === "LINK" && item.externalUrl) {
      window.open(item.externalUrl, "_blank", "noopener,noreferrer");
    } else if (item.viewPath && material?.course && material.module) {
      router.push(`${moduleHref}&view=${item.materialId}`);
    } else {
      router.push(moduleHref);
    }
  };

  const handleDownload = async () => {
    if (!material?.downloadPath) return;
    setDownloading(true);
    setDownloadError(null);
    const failure = await downloadMaterial(material.downloadPath);
    setDownloading(false);
    if (failure) setDownloadError(failure);
  };

  if (loading) {
    return (
      <div className="w-full flex justify-center py-24">
        <MedicalDNALoader size={52} speed={2.2} text="Loading Note..." />
      </div>
    );
  }

  if (error || !material) {
    return (
      <div className="w-full max-w-xl mx-auto py-16 flex flex-col items-center text-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white m-0">We couldn&rsquo;t open this note</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{error || "It may have been removed or is no longer available."}</p>
        </div>
        <Link
          href="/student/materials"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Course Materials
        </Link>
      </div>
    );
  }

  const isNote = material.materialType === "TEXT";

  return (
    <div className="w-full flex flex-col gap-5 pb-12">
      <Link
        href={moduleHref}
        className="inline-flex items-center gap-2 self-start text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-primary transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        {material.module ? `Back to ${material.module.moduleName}` : "Back to Course Materials"}
      </Link>

      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* The note */}
        <article className="flex-1 min-w-0 w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <header className="px-6 sm:px-10 pt-7 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 flex-wrap text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {material.course && <span>{material.course.courseName}</span>}
              {material.course && material.module && <span>·</span>}
              {material.module && <span>{material.module.moduleName}</span>}
              <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary uppercase tracking-wide">
                {STUDENT_MATERIAL_CATEGORY_LABELS[material.category]}
              </span>
            </div>
            <div className="flex items-start justify-between gap-4 mt-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight m-0">
                {material.title}
              </h1>
              {material.downloadPath && (
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={downloading}
                  title="Download a PDF copy"
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-primary hover:border-primary/60 hover:bg-primary/5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {downloading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">PDF</span>
                </button>
              )}
            </div>
            {material.description && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 mb-0 leading-relaxed">{material.description}</p>
            )}
            {downloadError && <p className="text-xs text-rose-600 mt-2 mb-0">{downloadError}</p>}
          </header>

          <div className="px-6 sm:px-10 py-7">
            {material.isPaymentLocked ? (
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl px-4 py-3">
                <Lock className="w-4 h-4 shrink-0" />
                This note is locked. Settle your installment to unlock it.
              </div>
            ) : isNote && material.textContent ? (
              <NoteContent content={material.textContent} />
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 m-0">
                This material is not a written note.{" "}
                <Link href={moduleHref} className="text-primary underline">
                  Open it from its module
                </Link>
                .
              </p>
            )}
          </div>
        </article>

        {/* The rest of the module */}
        {siblings.length > 1 && (
          <aside className="w-full lg:w-72 shrink-0 lg:sticky lg:top-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 m-0">
                In this module
              </h2>
              <p className="text-[11px] text-slate-400 m-0 mt-0.5">{siblings.length} materials</p>
            </div>
            <ol className="m-0 p-1.5 list-none max-h-[70vh] overflow-y-auto">
              {siblings.map((item, idx) => {
                const Icon = TYPE_ICONS[item.materialType] || FileText;
                const current = item.materialId === materialId;
                return (
                  <li key={item.materialId}>
                    <button
                      type="button"
                      onClick={() => openSibling(item)}
                      disabled={current || item.isPaymentLocked}
                      aria-current={current ? "page" : undefined}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                        current
                          ? "bg-primary/10 text-primary cursor-default"
                          : item.isPaymentLocked
                            ? "text-slate-400 cursor-not-allowed"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      }`}
                    >
                      <span className="text-[10px] font-bold w-4 text-center shrink-0 opacity-60">{idx + 1}</span>
                      {item.isPaymentLocked ? (
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className={`flex-1 min-w-0 text-xs truncate ${current ? "font-bold" : "font-medium"}`}>
                        {item.title}
                      </span>
                      {item.isCompleted && !current && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </aside>
        )}
      </div>
    </div>
  );
}
