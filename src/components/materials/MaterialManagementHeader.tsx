import React from "react";
import { Button } from "../ui/Button";
import { PlusIcon, FileTextIcon } from "../ui/Icons";

export interface MaterialCounts {
  total: number;
  pdf: number;
  document: number;
  link: number;
  active: number;
}

interface MaterialManagementHeaderProps {
  onCreateClick: () => void;
  counts?: MaterialCounts | null;
}

export function MaterialManagementHeader({
  onCreateClick,
  counts,
}: MaterialManagementHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
            <FileTextIcon className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Material Management
          </h1>
        </div>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
          Organize academic lecture notes, clinical guideline PDFs, reference documents, and external learning resources.
        </p>

        {counts && (
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              Total: {counts.total}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              PDF: {counts.pdf}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              Document: {counts.document}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-violet-50 text-violet-700 border border-violet-200">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
              Links: {counts.link}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Active: {counts.active}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
        <Button
          variant="primary"
          onClick={onCreateClick}
          leftIcon={<PlusIcon className="w-4 h-4" />}
          className="shadow-xs cursor-pointer"
        >
          Add Material
        </Button>
      </div>
    </div>
  );
}
