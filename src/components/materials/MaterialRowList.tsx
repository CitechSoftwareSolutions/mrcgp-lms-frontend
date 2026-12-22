"use client";

import React, { useState } from "react";
import {
  Material,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_TYPE_LABELS,
  formatAudience,
  formatMaterialBatches,
} from "../../types/material.types";
import { getMaterialTypeIcon, getEffectiveVisibility, formatFileSize } from "./materialDisplay";
import {
  DownloadIcon,
  EditIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  UnlockIcon,
  MoreVerticalIcon,
  ShieldCheckIcon,
  Trash2Icon,
} from "../ui/Icons";

interface MaterialRowListProps {
  materials: Material[];
  onViewDetails: (material: Material) => void;
  onOpenFile: (material: Material, mode: "open" | "download") => void;
  onEdit: (material: Material) => void;
  onToggleVisibility: (material: Material) => void;
  onToggleDownload: (material: Material) => void;
  onToggleWatermark: (material: Material) => void;
  onDelete: (material: Material) => void;
}

const ICON_BUTTON =
  "w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-primary hover:bg-primary/10 dark:hover:bg-slate-800 transition-colors cursor-pointer";
const MENU_ITEM =
  "w-full flex items-center gap-2 px-3 py-2 text-xs text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer";

/** A badge in the row's status line. */
function Flag({ tone, children }: { tone: "slate" | "amber" | "rose" | "blue"; children: React.ReactNode }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
    rose: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  };
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${tones[tone]}`}>{children}</span>
  );
}

/**
 * One module's materials, one row each: what it is, who gets it, and its
 * state as badges. Download and Edit are on the row; everything else is in
 * the ⋯ menu. Clicking the row opens the details panel. Hidden and expired
 * materials stay listed, greyed out.
 */
export function MaterialRowList({
  materials,
  onViewDetails,
  onOpenFile,
  onEdit,
  onToggleVisibility,
  onToggleDownload,
  onToggleWatermark,
  onDelete,
}: MaterialRowListProps) {
  const [menuFor, setMenuFor] = useState<number | null>(null);

  return (
    <ul className="m-0 p-0 list-none bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs divide-y divide-slate-100 dark:divide-slate-800">
      {materials.map((mat) => {
        const TypeIcon = getMaterialTypeIcon(mat.materialType);
        const { isExpired, isVisible } = getEffectiveVisibility(mat);
        const isHidden = mat.visibility === "HIDDEN" || mat.status === "INACTIVE";
        // Only the on-screen viewer (PDFs and images) draws a watermark
        const canWatermark = mat.materialType === "PDF" || mat.materialType === "IMAGE";
        const noWatermark = canWatermark && mat.showWatermark === false;
        const isLink = mat.materialType === "LINK";
        const size = formatFileSize(mat.fileSizeBytes);
        const menuOpen = menuFor === mat.materialId;

        return (
          <li key={mat.materialId} className="relative">
            <div className={`flex items-center gap-3 px-4 py-3 ${isVisible ? "" : "opacity-60"}`}>
              <button
                type="button"
                onClick={() => onViewDetails(mat)}
                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <TypeIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                    {mat.title}
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {MATERIAL_CATEGORY_LABELS[mat.category]} · {MATERIAL_TYPE_LABELS[mat.materialType]}
                    {size ? ` · ${size}` : ""} · {formatMaterialBatches(mat)} · {formatAudience(mat.audienceTeams)}
                  </span>
                  {(isHidden || isExpired || !mat.allowDownload || mat.deadlineAt || noWatermark) && (
                    <span className="flex items-center gap-1 flex-wrap mt-1">
                      {isHidden && <Flag tone="slate">Hidden</Flag>}
                      {isExpired && <Flag tone="amber">Expired</Flag>}
                      {!isExpired && mat.deadlineAt && (
                        <Flag tone="blue">Until {new Date(mat.deadlineAt).toLocaleDateString()}</Flag>
                      )}
                      {!mat.allowDownload && <Flag tone="rose">No download</Flag>}
                      {noWatermark && <Flag tone="slate">No watermark</Flag>}
                    </span>
                  )}
                </span>
              </button>

              <div className="flex items-center gap-0.5 shrink-0">
                {isLink ? (
                  <a
                    href={mat.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={ICON_BUTTON}
                    title="Open link"
                  >
                    <ExternalLinkIcon className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenFile(mat, "download")}
                    className={ICON_BUTTON}
                    title="Download"
                  >
                    <DownloadIcon className="w-4 h-4" />
                  </button>
                )}
                <button type="button" onClick={() => onEdit(mat)} className={ICON_BUTTON} title="Edit">
                  <EditIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMenuFor(menuOpen ? null : mat.materialId)}
                  className={ICON_BUTTON}
                  title="More"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <MoreVerticalIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

            {menuOpen && (
              <>
                {/* Any click outside closes the menu */}
                <div className="fixed inset-0 z-20" onClick={() => setMenuFor(null)} />
                <div
                  role="menu"
                  className="absolute right-4 top-12 z-30 w-52 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg"
                >
                  {!isLink && (
                    <button
                      type="button"
                      role="menuitem"
                      className={MENU_ITEM}
                      onClick={() => {
                        setMenuFor(null);
                        onOpenFile(mat, "open");
                      }}
                    >
                      <EyeIcon className="w-3.5 h-3.5" /> Open in new tab
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    className={MENU_ITEM}
                    onClick={() => {
                      setMenuFor(null);
                      onToggleVisibility(mat);
                    }}
                  >
                    {isHidden ? <EyeIcon className="w-3.5 h-3.5" /> : <EyeOffIcon className="w-3.5 h-3.5" />}
                    {isHidden ? "Show to students" : "Hide from students"}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={MENU_ITEM}
                    onClick={() => {
                      setMenuFor(null);
                      onToggleDownload(mat);
                    }}
                  >
                    {mat.allowDownload ? <LockIcon className="w-3.5 h-3.5" /> : <UnlockIcon className="w-3.5 h-3.5" />}
                    {mat.allowDownload ? "Block download" : "Allow download"}
                  </button>
                  {canWatermark && (
                    <button
                      type="button"
                      role="menuitem"
                      className={MENU_ITEM}
                      onClick={() => {
                        setMenuFor(null);
                        onToggleWatermark(mat);
                      }}
                    >
                      <ShieldCheckIcon className="w-3.5 h-3.5" />
                      {noWatermark ? "Add watermark" : "Remove watermark"}
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    className={MENU_ITEM}
                    onClick={() => {
                      setMenuFor(null);
                      onViewDetails(mat);
                    }}
                  >
                    <EyeIcon className="w-3.5 h-3.5" /> Details and audience
                  </button>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    type="button"
                    role="menuitem"
                    className={`${MENU_ITEM} text-rose-700 dark:text-rose-400`}
                    onClick={() => {
                      setMenuFor(null);
                      onDelete(mat);
                    }}
                  >
                    <Trash2Icon className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
