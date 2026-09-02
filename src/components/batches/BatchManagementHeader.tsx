import React from "react";
import { Button } from "../ui/Button";
import { PlusIcon } from "../ui/Icons";

interface BatchManagementHeaderProps {
  onCreateClick: () => void;
  totalBatches?: number | null;
}

export function BatchManagementHeader({
  onCreateClick,
  totalBatches,
}: BatchManagementHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Batch Management</h1>
          {typeof totalBatches === "number" && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              {totalBatches} {totalBatches === 1 ? "Batch" : "Batches"}
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
          Create, monitor, and assign students to academic batches for MRCGP training programs.
        </p>
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
        <Button
          variant="primary"
          onClick={onCreateClick}
          leftIcon={<PlusIcon className="w-4 h-4" />}
          className="shadow-sm"
        >
          Create Batch
        </Button>
      </div>
    </div>
  );
}
