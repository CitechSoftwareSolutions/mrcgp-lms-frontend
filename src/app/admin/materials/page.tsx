"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { MaterialManagementHeader } from "@/components/materials/MaterialManagementHeader";
import { MaterialRowList } from "@/components/materials/MaterialRowList";
import { MaterialPaginationBar } from "@/components/materials/MaterialPaginationBar";
import { CreateMaterialModal } from "@/components/materials/CreateMaterialModal";
import { MaterialDetailDrawer } from "@/components/materials/MaterialDetailDrawer";
import { DeleteMaterialModal } from "@/components/materials/DeleteMaterialModal";
import { EditMaterialModal } from "@/components/materials/EditMaterialModal";
import { CATEGORY_PILL_STYLES, ALL_PILL_STYLE } from "@/components/materials/materialDisplay";
import { CourseCoverImage } from "@/components/courses/CourseCoverImage";
import { MedicalDNALoader } from "@/components/common/MedicalDNALoader";
import {
  ModuleSection,
  ModuleViewToggle,
  useCollapsedModules,
  useModuleViewMode,
} from "@/components/common/ModuleViewToggle";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  AlertCircleIcon,
  BookOpenIcon,
  ChevronRightIcon,
  RefreshCwIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import {
  getMaterials,
  getMaterialOverview,
  createMaterial,
  createMaterialsBulk,
  updateMaterial,
  deleteMaterial,
  openMaterialFile,
} from "@/services/material.service";
import { ApiError } from "@/services/api";
import { getCourseCoverUrl } from "@/utils/course";
import { groupModules } from "@/utils/subModules";
import {
  Material,
  MaterialCategory,
  MaterialPagination,
  MaterialOverviewCourse,
  MaterialOverviewModule,
  MaterialModuleSummary,
  CreateMaterialInput,
  CreateMaterialBulkInput,
  UpdateMaterialInput,
  StudentTeam,
  MATERIAL_CATEGORIES,
  MATERIAL_CATEGORY_LABELS,
  formatAudience,
} from "@/types/material.types";

const PAGE_SIZE = 50;

/**
 * Where the admin is: a course and a module. It lives in the address bar
 * (?course=&module=) so Back steps out one level and a refresh stays put.
 */
interface AdminMaterialsNav {
  course: number | "";
  module: number | "";
}

function readNav(): AdminMaterialsNav {
  const params = new URLSearchParams(window.location.search);
  const id = (key: string) => {
    const value = Number(params.get(key));
    return Number.isInteger(value) && value > 0 ? value : "";
  };
  return { course: id("course"), module: id("module") };
}

function navUrl(nav: AdminMaterialsNav): string {
  const params = new URLSearchParams();
  if (nav.course !== "") params.set("course", String(nav.course));
  if (nav.module !== "") params.set("module", String(nav.module));
  const query = params.toString();
  return query ? `?${query}` : window.location.pathname;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** A small count in a module's summary line. */
function SummaryChip({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${className}`}>
      {label}: {value}
    </span>
  );
}

/**
 * Course materials, the way students meet them: pick a course, then one of
 * its modules, then work with that module's materials. A course with a single
 * module goes straight to its materials.
 */
/** Main modules only: sub-modules are listed inside their main module */
function mainModules<T extends { moduleId: number; parentModuleId?: number | null }>(list: T[]): T[] {
  return groupModules(list, (m) => m.moduleId, (m) => m.parentModuleId).map((g) => g.main);
}

/** Two module summaries added together */
function addSummaries(a: MaterialModuleSummary, b: MaterialModuleSummary): MaterialModuleSummary {
  const byCategory = { ...a.byCategory };
  for (const key of Object.keys(b.byCategory) as (keyof typeof byCategory)[]) {
    byCategory[key] = (byCategory[key] ?? 0) + (b.byCategory[key] ?? 0);
  }
  return { total: a.total + b.total, hidden: a.hidden + b.hidden, noDownload: a.noDownload + b.noDownload, byCategory };
}

export default function AdminMaterialsPage() {
  // Courses and modules, with each module's material summary
  const [overview, setOverview] = useState<MaterialOverviewCourse[]>([]);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [courseSearch, setCourseSearch] = useState("");

  // Where the admin is
  const [courseId, setCourseId] = useState<number | "">("");
  const [moduleId, setModuleId] = useState<number | "">("");

  // The open module's materials
  const [materials, setMaterials] = useState<Material[]>([]);
  const [pagination, setPagination] = useState<MaterialPagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<MaterialCategory | "">("");
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsError, setMaterialsError] = useState<string | null>(null);
  // Module cards, or every module open in one list; remembered in this browser.
  const [viewMode, setViewMode] = useModuleViewMode("admin-materials-view");
  const sections = useCollapsedModules();

  // Modals and panels
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [detailMaterial, setDetailMaterial] = useState<Material | null>(null);
  const [deleteModalMaterial, setDeleteModalMaterial] = useState<Material | null>(null);
  const [editMaterial, setEditMaterial] = useState<Material | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (type: "success" | "error" | "info" | "warning", message: string, title?: string) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ---------------------------------------------------------------------------
  // Loading
  // ---------------------------------------------------------------------------
  const loadOverview = useCallback(async () => {
    setOverviewError(null);
    try {
      setOverview(await getMaterialOverview());
    } catch (err: unknown) {
      setOverviewError(
        err instanceof ApiError && err.statusCode === 401
          ? "Authentication required. Please log in to view materials."
          : err instanceof Error
            ? err.message
            : "Unable to load courses."
      );
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
    loadOverview();
  }, [loadOverview]);

  const selectedCourse = overview.find((c) => c.courseId === courseId);
  // Main modules get a card; each one's summary also counts its sub-modules
  const allModules = useMemo(() => selectedCourse?.modules ?? [], [selectedCourse]);
  const modules = useMemo(
    () =>
      groupModules(allModules, (m) => m.moduleId, (m) => m.parentModuleId).map(({ main, subs }) => ({
        ...main,
        summary: subs.reduce((sum, sub) => addSummaries(sum, sub.summary), main.summary),
        subs,
      })),
    [allModules]
  );
  // A one-module course has no module screen: the module is its content
  const hasModuleStep = modules.length > 1;
  const openModuleId: number | "" =
    moduleId === "" && modules.length === 1 ? modules[0].moduleId : moduleId;
  const selectedModule =
    modules.find((m) => m.moduleId === openModuleId) ?? allModules.find((m) => m.moduleId === openModuleId);
  // The open main module's sub-modules, each listed in its own section
  const openSubs = modules.find((m) => m.moduleId === openModuleId)?.subs ?? [];
  const openSubIds = new Set(openSubs.map((sub) => sub.moduleId));

  const isCourseList = courseId === "";
  const isModuleList = !isCourseList && openModuleId === "";
  const isMaterialList = !isCourseList && openModuleId !== "";

  // The list view shows a whole course at once instead of one module.
  const isCourseWideList = openModuleId === "" && viewMode === "list";

  const loadMaterials = useCallback(async () => {
    if (courseId === "" || (openModuleId === "" && !isCourseWideList)) return;
    setMaterialsLoading(true);
    setMaterialsError(null);
    try {
      const result = await getMaterials({
        courseId,
        moduleId: openModuleId === "" ? undefined : openModuleId,
        search: isCourseWideList ? undefined : search.trim() || undefined,
        category: isCourseWideList ? undefined : category || undefined,
        page: isCourseWideList ? 1 : page,
        // The most the server returns at once
        limit: isCourseWideList ? 100 : limit,
        // The order students read them in
        sortBy: "uploadedAt",
        sortOrder: "asc",
      });
      setMaterials(result.data);
      setPagination(result.pagination);
    } catch (err: unknown) {
      setMaterials([]);
      setMaterialsError(err instanceof Error ? err.message : "Unable to load materials.");
    } finally {
      setMaterialsLoading(false);
    }
  }, [courseId, openModuleId, isCourseWideList, search, category, page, limit]);

  useEffect(() => {
    const timer = setTimeout(loadMaterials, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [loadMaterials, search]);

  // Counts and lists change together after any edit
  const refreshAll = useCallback(() => {
    loadOverview();
    loadMaterials();
  }, [loadOverview, loadMaterials]);

  // ---------------------------------------------------------------------------
  // Navigation (kept in the address so Back steps out one level)
  // ---------------------------------------------------------------------------
  const navRef = useRef<AdminMaterialsNav>({ course: "", module: "" });

  const applyNav = useCallback((nav: AdminMaterialsNav) => {
    const current = navRef.current;
    if (nav.course !== current.course || nav.module !== current.module) {
      setSearch("");
      setCategory("");
      setPage(1);
      setMaterials([]);
    }
    navRef.current = nav;
    setCourseId(nav.course);
    setModuleId(nav.module);
  }, []);

  const goTo = (nav: AdminMaterialsNav) => {
    window.history.pushState(null, "", navUrl(nav));
    applyNav(nav);
  };

  useEffect(() => {
    // The address is outside React, and is only readable once in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    applyNav(readNav());
    const onPopState = () => applyNav(readNav());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [applyNav]);

  const openCourse = (course: MaterialOverviewCourse) =>
    goTo({
      course: course.courseId,
      module: mainModules(course.modules).length === 1 ? mainModules(course.modules)[0].moduleId : "",
    });

  const goBack = () => {
    // A one-module course never showed a module screen to go back to
    if (isModuleList || !hasModuleStep) goTo({ course: "", module: "" });
    else goTo({ course: courseId, module: "" });
  };

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------
  const handleCreateMaterial = async (input: CreateMaterialInput) => {
    await createMaterial(input);
    addToast("success", `"${input.title}" uploaded successfully.`, "Material Created");
    refreshAll();
  };

  const handleCreateMaterialsBulk = async (input: CreateMaterialBulkInput) => {
    const createdList = await createMaterialsBulk(input);
    addToast("success", `${createdList.length} material(s) uploaded successfully.`, "Materials Created");
    refreshAll();
  };

  const handleDeleteMaterial = async (materialId: number) => {
    const title = deleteModalMaterial?.title || "Material";
    await deleteMaterial(materialId);
    addToast("info", `"${title}" has been permanently removed.`, "Material Deleted");
    refreshAll();
  };

  // Throws on failure so the edit form stays open and shows why
  const handleSaveEdit = async (material: Material, changes: UpdateMaterialInput) => {
    const updated = await updateMaterial(material.materialId, changes);
    const copies = material.copyBatches?.length ?? 0;
    const title = updated?.title || material.title;
    addToast(
      "success",
      copies > 1 ? `"${title}" was updated in all ${copies} batches.` : `"${title}" was updated.`,
      "Material Updated"
    );
    refreshAll();
  };

  const handleOpenFile = async (material: Material, mode: "open" | "download") => {
    try {
      await openMaterialFile(material.materialId, mode);
    } catch (err: unknown) {
      addToast("error", err instanceof Error ? err.message : "The file could not be opened.", "File Error");
    }
  };

  const handleToggleVisibility = async (material: Material) => {
    const isCurrentlyVisible = material.visibility === "VISIBLE" && material.status === "ACTIVE";
    const newVis = isCurrentlyVisible ? "HIDDEN" : "VISIBLE";
    const newStatus = isCurrentlyVisible ? "INACTIVE" : "ACTIVE";
    try {
      await updateMaterial(material.materialId, { visibility: newVis, status: newStatus });
      addToast(
        "success",
        `"${material.title}" is now ${newVis === "VISIBLE" ? "visible to enrolled students" : "hidden from students"}.`,
        "Visibility Updated"
      );
      refreshAll();
      if (detailMaterial?.materialId === material.materialId) {
        setDetailMaterial((prev) => (prev ? { ...prev, visibility: newVis, status: newStatus } : null));
      }
    } catch {
      addToast("error", "Failed to update material visibility.", "Update Error");
    }
  };

  // Throws on failure so the drawer can keep the edit open and show why
  const handleUpdateAudience = async (material: Material, teams: StudentTeam[]) => {
    await updateMaterial(material.materialId, { audienceTeams: teams });
    addToast("success", `"${material.title}" is now visible to: ${formatAudience(teams)}.`, "Audience Updated");
    loadMaterials();
    if (detailMaterial?.materialId === material.materialId) {
      setDetailMaterial((prev) => (prev ? { ...prev, audienceTeams: teams } : null));
    }
  };

  const handleToggleDownload = async (material: Material) => {
    const nextAllowDownload = !material.allowDownload;
    try {
      await updateMaterial(material.materialId, { allowDownload: nextAllowDownload });
      addToast(
        "success",
        `Students can ${nextAllowDownload ? "now download" : "no longer download"} "${material.title}".`,
        "Download Access Updated"
      );
      refreshAll();
      if (detailMaterial?.materialId === material.materialId) {
        setDetailMaterial((prev) => (prev ? { ...prev, allowDownload: nextAllowDownload } : null));
      }
    } catch (err: unknown) {
      addToast("error", err instanceof Error ? err.message : "Failed to update download access.", "Update Error");
    }
  };

  const handleToggleWatermark = async (material: Material) => {
    const nextShowWatermark = material.showWatermark === false;
    try {
      await updateMaterial(material.materialId, { showWatermark: nextShowWatermark });
      addToast(
        "success",
        `"${material.title}" ${nextShowWatermark ? "now shows" : "no longer shows"} the student's name and email in the viewer.`,
        "Watermark Updated"
      );
      loadMaterials();
    } catch (err: unknown) {
      addToast("error", err instanceof Error ? err.message : "Failed to update the watermark.", "Update Error");
    }
  };

  // ---------------------------------------------------------------------------
  // Screens
  // ---------------------------------------------------------------------------
  const visibleCourses = overview.filter((c) =>
    c.courseName.toLowerCase().includes(courseSearch.trim().toLowerCase())
  );

  // The module's categories; the filter only offers these, and none when one
  // A module's material rows, with every action
  const renderRows = (list: Material[]) => (
    <MaterialRowList
      materials={list}
      onViewDetails={(mat) => setDetailMaterial(mat)}
      onOpenFile={handleOpenFile}
      onEdit={(mat) => setEditMaterial(mat)}
      onToggleVisibility={handleToggleVisibility}
      onToggleDownload={handleToggleDownload}
      onToggleWatermark={handleToggleWatermark}
      onDelete={(mat) => setDeleteModalMaterial(mat)}
    />
  );

  // A sub-module inside its main module: foldable, with its materials
  const renderSubSection = (sub: MaterialOverviewModule, list: Material[]) => (
    <ModuleSection
      key={sub.moduleId}
      nested
      title={sub.status === "INACTIVE" ? `${sub.moduleName} (inactive)` : sub.moduleName}
      countLabel={
        (sub.summary.total === 0 ? "No materials yet" : plural(sub.summary.total, "material")) +
        (sub.summary.hidden > 0 ? ` · ${sub.summary.hidden} hidden` : "")
      }
      open={sections.isOpen(sub.moduleId)}
      onToggle={() => sections.toggle(sub.moduleId)}
    >
      {list.length === 0 ? (
        <p className="text-[11px] text-slate-400 dark:text-slate-500 m-0">
          {sub.summary.total === 0 ? "No materials yet" : search || category ? "No materials match the search." : "Not on this page."}
        </p>
      ) : (
        renderRows(list)
      )}
    </ModuleSection>
  );

  const moduleCategories = selectedModule
    ? MATERIAL_CATEGORIES.filter((c) => selectedModule.summary.byCategory[c] > 0)
    : [];

  const renderModuleSummary = (module: MaterialOverviewModule) => (
    <div className="flex items-center gap-1.5 flex-wrap">
      <SummaryChip
        label="Total"
        value={module.summary.total}
        className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
      />
      {MATERIAL_CATEGORIES.filter((c) => module.summary.byCategory[c] > 0).map((c) => (
        <SummaryChip
          key={c}
          label={MATERIAL_CATEGORY_LABELS[c]}
          value={module.summary.byCategory[c]}
          className={CATEGORY_PILL_STYLES[c].inactive}
        />
      ))}
      {module.summary.hidden > 0 && (
        <SummaryChip
          label="Hidden"
          value={module.summary.hidden}
          className="bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700"
        />
      )}
      {module.summary.noDownload > 0 && (
        <SummaryChip
          label="Download blocked"
          value={module.summary.noDownload}
          className="bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900"
        />
      )}
    </div>
  );

  const errorBox = (message: string, onRetry: () => void) => (
    <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
      <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
      <div className="flex-1">
        <span className="font-semibold block">Failed to load</span>
        <span className="text-rose-700 dark:text-rose-400">{message}</span>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={onRetry}
        leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
        className="text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800 cursor-pointer"
      >
        Retry
      </Button>
    </div>
  );

  return (
    <div className="w-full space-y-5 font-sans text-slate-800 dark:text-slate-200">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <MaterialManagementHeader onCreateClick={() => setIsCreateModalOpen(true)} />

      {/* Where the admin is, with a way back */}
      {!isCourseList && (
        <div className="flex flex-col gap-2">
          <nav className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex-wrap">
            <button
              type="button"
              onClick={() => goTo({ course: "", module: "" })}
              className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              All courses
            </button>
            <ChevronRightIcon className="w-3 h-3" />
            {hasModuleStep && isMaterialList ? (
              <>
                <button
                  type="button"
                  onClick={goBack}
                  className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  {selectedCourse?.courseName ?? "Course"}
                </button>
                <ChevronRightIcon className="w-3 h-3" />
                <span className="text-slate-800 dark:text-slate-200">{selectedModule?.moduleName ?? "Module"}</span>
              </>
            ) : (
              <span className="text-slate-800 dark:text-slate-200">{selectedCourse?.courseName ?? "Course"}</span>
            )}
          </nav>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white m-0 flex items-center gap-2 flex-wrap">
              {isMaterialList && hasModuleStep ? selectedModule?.moduleName : selectedCourse?.courseName}
              {isMaterialList && selectedModule?.status === "INACTIVE" && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                  Inactive: students cannot see this module
                </span>
              )}
            </h2>
            {isModuleList && modules.length > 0 && <ModuleViewToggle mode={viewMode} onChange={setViewMode} />}
          </div>
          {isMaterialList && selectedModule && renderModuleSummary(selectedModule)}
        </div>
      )}

      {overviewError && errorBox(overviewError, loadOverview)}

      {overviewLoading && (
        <div className="flex justify-center py-16">
          <MedicalDNALoader size={52} speed={2.2} text="Loading Courses..." />
        </div>
      )}

      {/* Step 1: courses */}
      {!overviewLoading && isCourseList && (
        <>
          <div className="max-w-sm">
            <Input
              placeholder="Search courses..."
              value={courseSearch}
              onChange={(e) => setCourseSearch(e.target.value)}
              leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            />
          </div>
          {visibleCourses.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No courses found.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleCourses.map((course) => (
                <button
                  key={course.courseId}
                  type="button"
                  onClick={() => openCourse(course)}
                  className="text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-primary/60 hover:shadow-sm transition-all overflow-hidden cursor-pointer"
                >
                  <CourseCoverImage
                    src={getCourseCoverUrl(course.courseId, course.coverImageKey)}
                    className="w-full h-24"
                  />
                  <div className="p-4 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-sm font-bold text-slate-900 dark:text-white truncate">
                        {course.courseName}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {plural(mainModules(course.modules).length, "module")} · {plural(course.materialCount, "material")}
                      </span>
                    </div>
                    <ChevronRightIcon className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Step 2: the course's modules */}
      {!overviewLoading && isModuleList && (
        modules.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-10 text-center text-xs text-slate-500 dark:text-slate-400">
            This course has no modules yet. Add modules from the course page first.
          </div>
        ) : viewMode === "list" ? (
          // Every module with its materials underneath, each one foldable
          <div className="flex flex-col gap-3">
            {materialsError && errorBox(materialsError, loadMaterials)}
            {modules.map((module) => {
              const items = materials.filter((m) => m.moduleId === module.moduleId);
              const subIds = new Set(module.subs.map((sub) => sub.moduleId));
              const shown = items.length + materials.filter((m) => subIds.has(m.moduleId)).length;
              return (
                <ModuleSection
                  key={module.moduleId}
                  title={module.status === "INACTIVE" ? `${module.moduleName} (inactive)` : module.moduleName}
                  countLabel={
                    (module.summary.total === 0 ? "No materials yet" : plural(module.summary.total, "material")) +
                    (module.summary.hidden > 0 ? ` · ${module.summary.hidden} hidden` : "")
                  }
                  open={sections.isOpen(module.moduleId)}
                  onToggle={() => sections.toggle(module.moduleId)}
                >
                  {materialsLoading && materials.length === 0 ? (
                    <p className="text-[11px] text-slate-400 m-0">Loading...</p>
                  ) : shown === 0 && module.subs.length === 0 ? (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 m-0">
                      {module.summary.total === 0 ? "No materials yet" : "Open this module from the card view to see its materials."}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {items.length > 0 && renderRows(items)}
                      {module.subs.map((sub) =>
                        renderSubSection(sub, materials.filter((m) => m.moduleId === sub.moduleId))
                      )}
                    </div>
                  )}
                </ModuleSection>
              );
            })}
            {pagination.total > materials.length && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
                Showing the first {materials.length} of {pagination.total} materials. Open a module card to see all of a module.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {modules.map((module) => {
              const isInactive = module.status === "INACTIVE";
              return (
                <button
                  key={module.moduleId}
                  type="button"
                  onClick={() => goTo({ course: courseId, module: module.moduleId })}
                  className={`text-left rounded-xl border p-4 flex flex-col gap-2 transition-all cursor-pointer ${
                    isInactive
                      ? "bg-slate-50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800"
                      : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-primary/60 hover:shadow-sm"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className={`text-sm font-bold ${isInactive ? "text-slate-500" : "text-slate-900 dark:text-white"}`}>
                      {module.moduleName}
                    </span>
                    <ChevronRightIcon className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {module.summary.total === 0 ? "No materials yet" : plural(module.summary.total, "material")}
                    {module.summary.hidden > 0 && ` · ${module.summary.hidden} hidden`}
                    {isInactive && " · Inactive"}
                  </span>
                </button>
              );
            })}
          </div>
        )
      )}

      {/* Step 3: one module's materials */}
      {!overviewLoading && isMaterialList && (
        <>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex flex-col gap-3">
            <Input
              placeholder="Search this module's materials..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            />
            {moduleCategories.length > 1 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setCategory("");
                    setPage(1);
                  }}
                  aria-pressed={category === ""}
                  className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                    category === "" ? ALL_PILL_STYLE.active : ALL_PILL_STYLE.inactive
                  }`}
                >
                  All Categories
                </button>
                {moduleCategories.map((value) => {
                  const isSelected = category === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setCategory(isSelected ? "" : value);
                        setPage(1);
                      }}
                      aria-pressed={isSelected}
                      className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                        isSelected ? CATEGORY_PILL_STYLES[value].active : CATEGORY_PILL_STYLES[value].inactive
                      }`}
                    >
                      {MATERIAL_CATEGORY_LABELS[value]}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {materialsError && errorBox(materialsError, loadMaterials)}

          {materialsLoading && materials.length === 0 ? (
            <div className="flex justify-center py-12">
              <MedicalDNALoader size={44} speed={2.2} text="Loading Materials..." />
            </div>
          ) : materials.length === 0 && openSubs.length === 0 && !materialsError ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-10 text-center flex flex-col items-center gap-3">
              <BookOpenIcon className="w-6 h-6 text-slate-400" />
              <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                {search || category ? "No materials match the search." : "No materials in this module yet."}
              </p>
              {!search && !category && (
                <Button size="sm" onClick={() => setIsCreateModalOpen(true)}>
                  Add Material
                </Button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {renderRows(materials.filter((m) => !openSubIds.has(m.moduleId)))}
              {openSubs.map((sub) =>
                renderSubSection(sub, materials.filter((m) => m.moduleId === sub.moduleId))
              )}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <MaterialPaginationBar
              pagination={pagination}
              onPageChange={setPage}
              onLimitChange={(next) => {
                setLimit(next);
                setPage(1);
              }}
              isLoading={materialsLoading}
            />
          )}
        </>
      )}

      {/* Modals & Drawers */}
      <CreateMaterialModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateMaterial}
        onBulkSubmit={handleCreateMaterialsBulk}
        initialCourseId={courseId === "" ? undefined : courseId}
        initialModuleId={openModuleId === "" ? undefined : openModuleId}
      />

      <MaterialDetailDrawer
        isOpen={Boolean(detailMaterial)}
        onClose={() => setDetailMaterial(null)}
        material={detailMaterial}
        onDeleteClick={(mat) => setDeleteModalMaterial(mat)}
        onToggleVisibility={handleToggleVisibility}
        onToggleDownload={handleToggleDownload}
        onUpdateAudience={handleUpdateAudience}
        onOpenFile={handleOpenFile}
        onEditClick={(mat) => setEditMaterial(mat)}
      />

      <EditMaterialModal
        material={editMaterial}
        onClose={() => setEditMaterial(null)}
        onSave={handleSaveEdit}
      />

      <DeleteMaterialModal
        isOpen={Boolean(deleteModalMaterial)}
        onClose={() => setDeleteModalMaterial(null)}
        material={deleteModalMaterial}
        onDelete={handleDeleteMaterial}
      />
    </div>
  );
}
