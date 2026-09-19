import React from "react";
import { Material } from "../../types/material.types";
import { Drawer } from "../ui/Drawer";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { getMaterialDownloadUrl } from "../../services/material.service";
import {
  FileTextIcon,
  DownloadIcon,
  ExternalLinkIcon,
  Trash2Icon,
  BookOpenIcon,
  LayersIcon,
  CalendarIcon,
  UsersIcon,
} from "../ui/Icons";

interface MaterialDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  material: Material | null;
  onDeleteClick: (material: Material) => void;
  onToggleVisibility?: (material: Material) => void;
}

export function MaterialDetailDrawer({
  isOpen,
  onClose,
  material,
  onDeleteClick,
  onToggleVisibility,
}: MaterialDetailDrawerProps) {
  if (!material) return null;

  const downloadUrl =
    material.materialType === "LINK"
      ? material.fileUrl
      : getMaterialDownloadUrl(material.materialId);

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
            target={material.materialType === "LINK" ? "_blank" : undefined}
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
          >
            {material.materialType === "LINK" ? (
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
            {material.materialType === "LINK" ? (
              <ExternalLinkIcon className="w-6 h-6" />
            ) : (
              <FileTextIcon className="w-6 h-6" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 leading-snug">
              {material.title}
            </h3>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge
                variant={
                  material.materialType === "SHORT_NOTE"
                    ? "warning"
                    : material.materialType === "NICE_SUMMARY"
                    ? "success"
                    : material.materialType === "PDF"
                    ? "danger"
                    : material.materialType === "DOCUMENT"
                    ? "info"
                    : "purple"
                }
              >
                {material.materialType.replace("_", " ")}
              </Badge>
              {(() => {
                const isExpired = material.deadlineAt ? new Date(material.deadlineAt) < new Date() : false;
                const isVisible = material.visibility === "VISIBLE" && material.status === "ACTIVE" && !isExpired;

                if (isExpired) {
                  return (
                    <Badge variant="warning">
                      Expired (Automatically Hidden)
                    </Badge>
                  );
                }
                return (
                  <button
                    type="button"
                    onClick={() => onToggleVisibility?.(material)}
                    className="cursor-pointer transition-transform active:scale-95 text-left"
                    title="Click to toggle visibility"
                  >
                    <Badge
                      variant={isVisible ? "success" : "neutral"}
                      dot={isVisible}
                    >
                      {isVisible ? "Visible to Students" : "Hidden from Students"}
                    </Badge>
                  </button>
                );
              })()}
            </div>
          </div>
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

        {/* File & Resource Info */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
            File &amp; Storage Details
          </h4>
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Resource Type</span>
              <span className="font-semibold text-slate-800">{material.materialType}</span>
            </div>

            {material.version && (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Curriculum Version</span>
                <span className="font-mono text-slate-800">v{material.version}</span>
              </div>
            )}

            {material.pageCount && material.pageCount > 0 && (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Page Count</span>
                <span className="font-semibold text-slate-800">{material.pageCount} pages</span>
              </div>
            )}

            {material.deadlineAt && (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Completion Deadline</span>
                <span className="font-semibold text-amber-800">
                  {new Date(material.deadlineAt).toLocaleString()}
                </span>
              </div>
            )}

            <div className="pt-1">
              <span className="text-slate-500 block mb-1">Target Resource URL:</span>
              <div className="p-2.5 rounded-lg bg-slate-50 font-mono text-[11px] text-slate-700 break-all select-all border border-slate-200">
                {material.fileUrl || "No direct URL configured"}
              </div>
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

            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-1.5">
                <UsersIcon className="w-3.5 h-3.5 text-slate-400" />
                Uploaded By
              </span>
              <span className="font-medium text-slate-800">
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
