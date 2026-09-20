import React from 'react';
import { Button } from '@/components/ui/Button';
import { PlusIcon, VideoIcon } from '@/components/ui/Icons';
import type { RecordingsSummary } from '@/lib/recordings-api';

interface RecordingManagementHeaderProps {
  onCreateClick: () => void;
  summary?: RecordingsSummary | null;
}

export function RecordingManagementHeader({ onCreateClick, summary }: RecordingManagementHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
            <VideoIcon className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Recording Management</h1>
        </div>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
          Add lecture recordings from Vimeo, organise them by course, batch and module, and control what students can watch.
        </p>

        {summary && (
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              Total: {summary.total}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Visible: {summary.visible}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              Hidden: {summary.hidden}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              Active: {summary.active}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
        <Button variant="primary" onClick={onCreateClick} leftIcon={<PlusIcon className="w-4 h-4" />} className="shadow-xs cursor-pointer">
          Add Recording
        </Button>
      </div>
    </div>
  );
}
