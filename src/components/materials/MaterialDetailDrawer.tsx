import React from "react";
import { Material, MATERIAL_TYPE_LABELS } from "../../types/material.types";
import { Drawer } from "../ui/Drawer";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { getMaterialDownloadUrl } from "../../services/material.service";
import {
  CategoryBadge,
  TypeBadge,
  getMaterialTypeIcon,
  getEffectiveVisibility,
  formatFileSize,
} from "./materialDisplay";
import {
  DownloadIcon,
  ExternalLinkIcon,
  Trash2Icon,
  BookOpenIcon,
  LayersIcon,
  CalendarIcon,
  UsersIcon,
  LockIcon,
} from "../ui/Icons";

interface MaterialDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  material: Material | null;
  onDeleteClick: (material: Material) => void;
  onToggleVisibility?: (material: Material) => void;
  onToggleDownload?: (material: Material) => void;
}

export function MaterialDetailDrawer({
  isOpen,
  onClose,
  material,
  onDeleteClick,
  onToggleVisibility,
  onToggleDownload,
}: MaterialDetailDrawerProps) {
  if (!material) return null;

  const isLink = material.materialType === "LINK";
  const downloadUrl = isLink
    ? material.fileUrl
    : getMaterialDownloadUrl(material.materialId);
  const TypeIcon = getMaterialTypeIcon(material.materialType);
  const { isExpired, isVisible } = getEffectiveVisibility(material);
  const fileSize = formatFileSize(material.fileSizeBytes);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Material Details"
      subtitle={`Viewing properties for Material #${material.materialId}`}
      width="lg"
      footer={
        <div className="flex items-center justify-between gap-3 w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onClose();
              onDeleteClick(material);
            }}
            leftIcon={<Trash2Icon className="w-4 h-4 text-rose-600" />}
            className="text-rose-700 hover:bg-rose-50 border-rose-200 cursor-pointer"
          >
            Delete Material
          </Button>

          <a
            href={downloadUrl}
            target={isLink ? "_blank" : undefined}
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
          >
            {isLink ? (
              <>
                <ExternalLinkIcon className="w-4 h-4" />
                <span>Open External Link</span>
              </>
            ) : (
              <>
                <DownloadIcon className="w-4 h-4" />
                <span>Download File</span>
              </>
            )}
          </a>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Header Block */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 flex items-start gap-3">
          <div className="p-3 rounded-xl bg-white shadow-2xs border border-slate-200 text-emerald-700 shrink-0">
            <TypeIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 leading-snug">
              {material.title}
            </h3>
            {material.description && (
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {material.description}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <CategoryBadge category={material.category} size="md" />
              <TypeBadge type={material.materialType} size="md" />

              {isExpired ? (
                <Badge variant="warning">Expired (Automatically Hidden)</Badge>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleVisibility?.(material)}
                  className="cursor-pointer transition-transform active:scale-95 text-left"
                  title="Click to toggle visibility"
                >
                  <Badge variant={isVisible ? "success" : "neutral"} dot={isVisible}>
                    {isVisible ? "Visible to Students" : "Hidden from Students"}
                  </Badge>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Student download permission */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
            Student Access
          </h4>
          <button
            type="button"
            onClick={() => onToggleDownload?.(material)}
            aria-pressed={material.allowDownload}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              material.allowDownload
                ? "bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-500/20"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  material.allowDownload
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {material.allowDownload ? (
                  <DownloadIcon className="w-5 h-5" />
                ) : (
                  <LockIcon className="w-5 h-5" />
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-snug">
                  {material.allowDownload ? "Downloads Allowed" : "Downloads Blocked"}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  {material.allowDownload
                    ? "Students can save their own copy"
                    : "Students can see this material listed but cannot download it"}
                </span>
              </div>
            </div>

            <div
              className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 shrink-0 ${
                material.allowDownload ? "bg-emerald-600" : "bg-slate-300"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ${
                  material.allowDownload ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </div>
          </button>
        </div>

        {/* Academic Association */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
            Academic Association
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1">
                <BookOpenIcon className="w-4 h-4 text-emerald-600" />
                <span>Module</span>
              </div>
              <p className="text-xs text-slate-900 font-medium">
                {material.module?.moduleName || `Module ID: ${material.moduleId}`}
              </p>
              {material.module?.courseId && (
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  Course ID: {material.module.courseId}
                </span>
              )}
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1">
                <LayersIcon className="w-4 h-4 text-blue-600" />
                <span>Cohort / Batch</span>
              </div>
              <p className="text-xs text-slate-900 font-medium">
                {material.batch?.batchName || `Batch ID: ${material.batchId}`}
              </p>
              {material.batch?.courseId && (
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  Course ID: {material.batch.courseId}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Source text behind a generated summary PDF */}
        {material.materialType === "TEXT" && material.textContent && (
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
              Summary Source
            </h4>
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
              <pre className="text-[11px] text-slate-700 whitespace-pre-wrap font-mono leading-relaxed max-h-64 overflow-y-auto">
                {material.textContent}
              </pre>
              <span className="text-[11px] text-slate-500 block mt-2 pt-2 border-t border-slate-100">
                Students receive this as a generated PDF.
              </span>
            </div>
          </div>
        )}

        {/* File & Resource Info */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
            File &amp; Storage Details
          </h4>
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Content Type</span>
              <span className="font-semibold text-slate-800">
                {MATERIAL_TYPE_LABELS[material.materialType] || material.materialType}
              </span>
            </div>

            {material.fileName && (
              <div className="flex justify-between py-1 border-b border-slate-100 gap-4">
                <span className="text-slate-500 shrink-0">File Name</span>
                <span className="font-medium text-slate-800 truncate" title={material.fileName}>
                  {material.fileName}
                </span>
              </div>
            )}

            {fileSize && (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">File Size</span>
                <span className="font-semibold text-slate-800">{fileSize}</span>
              </div>
            )}

            {material.version && (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Curriculum Version</span>
                <span className="font-mono text-slate-800">v{material.version}</span>
              </div>
            )}

            {material.pageCount && material.pageCount > 0 ? (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Page Count</span>
                <span className="font-semibold text-slate-800">{material.pageCount} pages</span>
              </div>
            ) : null}

            {material.deadlineAt && (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Completion Deadline</span>
                <span className="font-semibold text-amber-800">
                  {new Date(material.deadlineAt).toLocaleString()}
                </span>
              </div>
            )}

            <div className="pt-1">
              <span className="text-slate-500 block mb-1">
                {isLink ? "External Resource URL:" : "Stored Object (private):"}
              </span>
              <div className="p-2.5 rounded-lg bg-slate-50 font-mono text-[11px] text-slate-700 break-all select-all border border-slate-200">
                {material.fileUrl || "No direct URL configured"}
              </div>
              {!isLink && (
                <span className="text-[11px] text-slate-500 block mt-1.5">
                  This object is not publicly readable. Use the download button above,
                  which issues a short-lived signed link.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Audit & Upload Info */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
            Audit Trail
          </h4>
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                Uploaded On
              </span>
              <span className="font-medium text-slate-800">
                {new Date(material.uploadedAt).toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600 gap-4">
              <span className="flex items-center gap-1.5 shrink-0">
                <UsersIcon className="w-3.5 h-3.5 text-slate-400" />
                Uploaded By
              </span>
              <span className="font-medium text-slate-800 text-right">
                {material.uploader?.fullName || `User ID: ${material.uploadedBy}`}
                {material.uploader?.email ? ` (${material.uploader.email})` : ""}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
