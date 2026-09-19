import React from "react";
import { Material } from "../../types/material.types";
import { Badge } from "../ui/Badge";
import { getMaterialDownloadUrl } from "../../services/material.service";
import {
  FileTextIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  Trash2Icon,
  BookOpenIcon,
  LayersIcon,
} from "../ui/Icons";

interface MaterialCardsMobileProps {
  materials: Material[];
  isLoading: boolean;
  onViewDetails: (material: Material) => void;
  onDeleteClick: (material: Material) => void;
  onToggleVisibility?: (material: Material) => void;
}

export function MaterialCardsMobile({
  materials,
  isLoading,
  onViewDetails,
  onDeleteClick,
  onToggleVisibility,
}: MaterialCardsMobileProps) {
  if (isLoading) {
    return (
      <div className="lg:hidden space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="animate-pulse bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs space-y-3"
          >
            <div className="h-4 bg-slate-200 rounded w-3/4"></div>
            <div className="h-3 bg-slate-100 rounded w-1/2"></div>
            <div className="flex gap-2">
              <div className="h-5 w-14 bg-slate-100 rounded"></div>
              <div className="h-5 w-14 bg-slate-100 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (materials.length === 0) {
    return null; // Empty state handled by table component
  }

  return (
    <div className="lg:hidden space-y-3">
      {materials.map((mat) => {
        const downloadUrl =
          mat.materialType === "LINK"
            ? mat.fileUrl
            : getMaterialDownloadUrl(mat.materialId);

        return (
          <div
            key={mat.materialId}
            className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-lg bg-slate-100 text-slate-600 shrink-0 mt-0.5">
                  {mat.materialType === "LINK" ? (
                    <ExternalLinkIcon className="w-4 h-4" />
                  ) : (
                    <FileTextIcon className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => onViewDetails(mat)}
                    className="text-sm font-semibold text-slate-900 hover:text-emerald-700 text-left line-clamp-1"
                  >
                    {mat.title}
                  </button>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {new Date(mat.uploadedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <Badge
                variant={
                  mat.materialType === "SHORT_NOTE"
                    ? "warning"
                    : mat.materialType === "NICE_SUMMARY"
                    ? "success"
                    : mat.materialType === "PDF"
                    ? "danger"
                    : mat.materialType === "DOCUMENT"
                    ? "info"
                    : "purple"
                }
                size="sm"
              >
                {mat.materialType.replace("_", " ")}
              </Badge>
            </div>

            <div className="text-xs text-slate-600 space-y-1 pt-1 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                <BookOpenIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>{mat.module?.moduleName || `Module #${mat.moduleId}`}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500">
                <LayersIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>{mat.batch?.batchName || `Batch #${mat.batchId}`}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1.5">
                {(() => {
                  const isExpired = mat.deadlineAt ? new Date(mat.deadlineAt) < new Date() : false;
                  const isVisible = mat.visibility === "VISIBLE" && mat.status === "ACTIVE" && !isExpired;

                  if (isExpired) {
                    return (
                      <Badge variant="warning" size="sm">
                        Expired (Hidden)
                      </Badge>
                    );
                  }
                  return (
                    <button
                      type="button"
                      onClick={() => onToggleVisibility?.(mat)}
                      className="cursor-pointer transition-transform active:scale-95 text-left"
                      title="Click to toggle visibility"
                    >
                      <Badge
                        variant={isVisible ? "success" : "neutral"}
                        size="sm"
                        dot={isVisible}
                      >
                        {isVisible ? "Visible" : "Hidden"}
                      </Badge>
                    </button>
                  );
                })()}
              </div>

              <div className="flex items-center gap-1">
                <a
                  href={downloadUrl}
                  target={mat.materialType === "LINK" ? "_blank" : undefined}
                  rel="noreferrer"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                  title="Download"
                >
                  {mat.materialType === "LINK" ? (
                    <ExternalLinkIcon className="w-4 h-4" />
                  ) : (
                    <DownloadIcon className="w-4 h-4" />
                  )}
                </a>
                <button
                  type="button"
                  onClick={() => onViewDetails(mat)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                  title="Details"
                >
                  <EyeIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteClick(mat)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                  title="Delete"
                >
                  <Trash2Icon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
