"use client";

import React from "react";
import { CourseModule } from "@/lib/api";

interface ModuleTabsProps {
  modules: CourseModule[];
  activeTab: number | "final";
  onChange: (tab: number | "final") => void;
  loading?: boolean;
}

export const ModuleTabs: React.FC<ModuleTabsProps> = ({
  modules,
  activeTab,
  onChange,
  loading = false,
}) => {
  return (
    <div className="border-b border-outline-variant overflow-x-auto scrollbar-none">
      <div className="flex gap-md min-w-max pb-0.5" role="tablist" aria-label="Module Tabs">
        {modules.map((mod) => {
          const isActive = activeTab === mod.module_id;
          return (
            <button
              key={mod.module_id}
              role="tab"
              aria-selected={isActive}
              aria-controls={`module-panel-${mod.module_id}`}
              id={`tab-module-${mod.module_id}`}
              disabled={loading}
              onClick={() => onChange(mod.module_id)}
              className={`px-4 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? "border-primary text-primary font-bold"
                  : "border-transparent text-on-surface-variant hover:text-on-surface hover:border-outline"
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {mod.module_name}
            </button>
          );
        })}

        {/* Final Review Tab */}
        <button
          role="tab"
          aria-selected={activeTab === "final"}
          aria-controls="module-panel-final"
          id="tab-module-final"
          disabled={loading}
          onClick={() => onChange("final")}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "final"
              ? "border-primary text-primary font-bold"
              : "border-transparent text-on-surface-variant hover:text-on-surface hover:border-outline"
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          Final Review
        </button>
      </div>
    </div>
  );
};

export default ModuleTabs;
