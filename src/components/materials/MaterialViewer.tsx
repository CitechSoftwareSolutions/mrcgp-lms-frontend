"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, X, AlertCircle, Loader2 } from "lucide-react";
import { getMaterialViewInfo } from "@/services/studentMaterial.service";
import { StudentMaterial } from "@/types/studentMaterial.types";

/**
 * Reads a PDF or image inside the LMS, with the student's identity
 * watermarked across every page.
 *
 * PDFs are drawn page by page with pdf.js rather than handed to the browser's
 * own PDF viewer, whose toolbar always offers download and print: that would
 * bypass the admin's "allow download" setting. Saving a copy is only offered
 * through the Download button, and only when the material allows it.
 */

/** The text repeated across the material, e.g. "Jane Doe · jane@x.com". */
export interface WatermarkIdentity {
  name: string;
  email: string;
}

interface MaterialViewerProps {
  material: StudentMaterial;
  identity: WatermarkIdentity;
  onClose: () => void;
  /** Present only when the student may keep a copy. */
  onDownload?: () => void;
}

/** Widest a page is drawn, in CSS pixels; narrower screens use their width. */
const MAX_PAGE_WIDTH = 900;

function escapeXml(text: string): string {
  return text.replace(/[<>&'"]/g, (c) =>
    ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c] as string
  );
}

/**
 * A tiling SVG of the identity, rotated, used as a CSS background so it
 * covers a page of any size without measuring it.
 */
function watermarkBackground(identity: WatermarkIdentity): string {
  const line1 = escapeXml(identity.name);
  const line2 = escapeXml(identity.email);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200">
<g transform="rotate(-28 160 100)" font-family="Arial, sans-serif" fill="#0f172a" fill-opacity="0.14" text-anchor="middle">
<text x="160" y="96" font-size="16" font-weight="700">${line1}</text>
<text x="160" y="118" font-size="12">${line2}</text>
</g></svg>`;
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
}

function Watermark({ background }: { background: string }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none select-none"
      style={{ backgroundImage: background, backgroundRepeat: "repeat" }}
    />
  );
}

export function MaterialViewer({ material, identity, onClose, onDownload }: MaterialViewerProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const pagesRef = useRef<HTMLDivElement>(null);

  // The admin can switch the watermark off for a material
  const showWatermark = material.showWatermark !== false;
  const background = useMemo(
    () => (showWatermark ? watermarkBackground(identity) : "none"),
    [identity, showWatermark]
  );

  // Close on Escape, and keep the page behind from scrolling.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    let destroyPdf: (() => void) | null = null;

    async function load() {
      if (!material.viewPath) {
        setError("This material cannot be viewed on screen.");
        setStatus("error");
        return;
      }
      try {
        const info = await getMaterialViewInfo(material.viewPath);
        if (cancelled) return;

        if (info.materialType === "IMAGE") {
          setImageUrl(info.url);
          return; // "ready" once the image itself has loaded
        }

        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const task = pdfjs.getDocument({ url: info.url });
        destroyPdf = () => void task.destroy();
        const pdf = await task.promise;
        if (cancelled) return;
        setPageCount(pdf.numPages);
        setStatus("ready");

        const container = pagesRef.current;
        if (!container) return;
        container.replaceChildren();
        const cssWidth = Math.min(MAX_PAGE_WIDTH, container.clientWidth || MAX_PAGE_WIDTH);
        const ratio = window.devicePixelRatio || 1;

        // Drawn in order, one at a time, so the first page shows straight away
        // and a long document does not render all at once.
        for (let n = 1; n <= pdf.numPages; n++) {
          if (cancelled) return;
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const scale = cssWidth / base.width;
          const viewport = page.getViewport({ scale: scale * ratio });

          const frame = document.createElement("div");
          frame.className = "relative mx-auto bg-white shadow-md";
          frame.style.width = `${cssWidth}px`;
          frame.style.maxWidth = "100%";

          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = "100%";
          canvas.style.height = "auto";
          canvas.style.display = "block";

          const mark = document.createElement("div");
          mark.setAttribute("aria-hidden", "true");
          mark.className = "absolute inset-0 pointer-events-none select-none";
          mark.style.backgroundImage = background;
          mark.style.backgroundRepeat = "repeat";

          if (showWatermark) frame.append(canvas, mark);
          else frame.append(canvas);
          container.append(frame);
          await page.render({ canvas, viewport }).promise;
        }
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error && err.message ? err.message : "Could not open this material.");
        setStatus("error");
      }
    }

    load();
    return () => {
      cancelled = true;
      destroyPdf?.();
    };
  }, [material.viewPath, background, showWatermark]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={material.title}
      className="fixed inset-0 z-50 flex flex-col bg-slate-900/85 backdrop-blur-sm"
    >
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white m-0 truncate">{material.title}</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
            {material.materialType === "PDF" ? "PDF" : "Image"}
            {pageCount > 0 ? ` · ${pageCount} ${pageCount === 1 ? "page" : "pages"}` : ""}
            {onDownload ? "" : " · view only"}
          </p>
        </div>
        {onDownload && (
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-bold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close viewer"
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        {status === "loading" && !imageUrl && (
          <div className="flex items-center justify-center gap-2 text-xs text-slate-200 py-16">
            <Loader2 className="w-4 h-4 animate-spin" /> Opening {material.title}...
          </div>
        )}

        {status === "error" && (
          <div className="max-w-md mx-auto mt-16 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {imageUrl && status !== "error" && (
          <div className="relative mx-auto w-fit max-w-full">
            {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not optimisable */}
            <img
              src={imageUrl}
              alt={material.title}
              draggable={false}
              onLoad={() => setStatus("ready")}
              onError={() => {
                setError("Could not load this image.");
                setStatus("error");
              }}
              className="block max-w-full h-auto bg-white shadow-md"
            />
            {showWatermark && <Watermark background={background} />}
          </div>
        )}

        {/* PDF pages are drawn into this element */}
        <div ref={pagesRef} className="flex flex-col gap-4 items-stretch" />
      </div>
    </div>
  );
}
