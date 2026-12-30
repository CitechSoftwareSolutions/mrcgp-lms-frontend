"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { MedicalDNALoader } from "@/components/common/MedicalDNALoader";
import { LiveClassLinks } from "@/components/student/LiveClassLinks";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AlertCircleIcon, RefreshCwIcon, SearchIcon } from "@/components/ui/Icons";
import { CATEGORY_PILL_STYLES, ALL_PILL_STYLE } from "@/components/materials/materialDisplay";
import { MaterialViewer } from "@/components/materials/MaterialViewer";
import { useAuth } from "@/context/AuthContext";
import { getCourseCoverUrl } from "@/utils/course";
import { CourseCoverImage } from "@/components/courses/CourseCoverImage";
import { groupModules } from "@/utils/subModules";
import {
  ModuleSection,
  ModuleViewToggle,
  useCollapsedModules,
  useModuleViewMode,
} from "@/components/common/ModuleViewToggle";
import {
  FileText,
  FileType,
  Image as ImageIcon,
  Link as LinkIcon,
  StickyNote,
  Download,
  Lock,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  getMyMaterials,
  markMaterialOpened,
  downloadMaterial,
} from "@/services/studentMaterial.service";
import {
  StudentMaterial,
  StudentMaterialCourse,
  StudentMaterialCategory,
  StudentMaterialType,
  StudentMaterialPagination,
  StudentMaterialsResult,
  STUDENT_MATERIAL_CATEGORY_LABELS,
  STUDENT_MATERIAL_TYPE_LABELS,
} from "@/types/studentMaterial.types";

const TYPE_ICONS: Record<StudentMaterialType, React.ElementType> = {
  PDF: FileText,
  DOCUMENT: FileType,
  IMAGE: ImageIcon,
  LINK: LinkIcon,
  TEXT: StickyNote,
};

const PAGE_SIZE = 50;
/** The most materials the server returns at once; the list view shows a whole course. */
const LIST_VIEW_LIMIT = 100;

/**
 * Where the student is: course, module and the material open in the viewer.
 * It lives in the address bar (?course=&module=&view=) so the browser's Back
 * button steps back one level at a time instead of leaving the page.
 */
interface MaterialsNav {
  course: number | "";
  module: number | "";
  view: number | null;
}

function readNav(): MaterialsNav {
  const params = new URLSearchParams(window.location.search);
  const id = (key: string) => {
    const value = Number(params.get(key));
    return Number.isInteger(value) && value > 0 ? value : null;
  };
  return { course: id("course") ?? "", module: id("module") ?? "", view: id("view") };
}

function navUrl(nav: MaterialsNav): string {
  const params = new URLSearchParams();
  if (nav.course !== "") params.set("course", String(nav.course));
  if (nav.module !== "") params.set("module", String(nav.module));
  if (nav.view !== null) params.set("view", String(nav.view));
  const query = params.toString();
  return query ? `?${query}` : window.location.pathname;
}

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Course materials a student can open.
 *
 * Course → module → materials, the structure the admin builds. A course with a
 * single module skips the module step and opens straight onto its materials.
 * Within a module the materials run oldest first, the order they were shared
 * in, which the server settles.
 */
/** Main modules only: sub-modules open inside their main module */
function mainModuleCount(modules: { parentModuleId?: number | null; moduleId: number }[]): number {
  return groupModules(modules, (m) => m.moduleId, (m) => m.parentModuleId).length;
}

export default function StudentMaterialsPage() {
  const { user } = useAuth();
  const [materials, setMaterials] = useState<StudentMaterial[]>([]);
  const [courses, setCourses] = useState<StudentMaterialCourse[]>([]);
  // The categories the open module holds; the filter only offers these.
  const [categories, setCategories] = useState<StudentMaterialCategory[]>([]);
  const [pagination, setPagination] = useState<StudentMaterialPagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState<number | "">("");
  const [moduleId, setModuleId] = useState<number | "">("");
  const [category, setCategory] = useState<StudentMaterialCategory | "">("");
  const [page, setPage] = useState(1);
  // Module cards, or every module open in one list; the student's choice is remembered.
  const [viewMode, setViewMode] = useModuleViewMode("student-materials-view");
  const sections = useCollapsedModules();

  const router = useRouter();
  // Which material is being downloaded, and why the last attempt failed.
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);
  // The PDF or image open in the on-screen viewer, by ID, so Back and
  // Forward can close and reopen it.
  const [viewId, setViewId] = useState<number | null>(null);
  // True when the viewer's history entry was added by this page, so closing
  // it can step back rather than leave a stale entry behind.
  const viewerPushedRef = useRef(false);

  // A student with only one course starts inside it: a lone course card is
  // a step with nothing to choose.
  const onlyCourseId: number | "" = courses.length === 1 ? Number(courses[0].courseId) : "";
  const activeCourseId: number | "" = courseId === "" ? onlyCourseId : courseId;

  // No course chosen yet: the page is a course picker and nothing else.
  const isCoursePicker = activeCourseId === "";

  const buildFilters = useCallback(
    () => ({
      page,
      // The list view shows the whole course at once, so it asks for the most the server allows.
      limit: viewMode === "list" && moduleId === "" ? LIST_VIEW_LIMIT : PAGE_SIZE,
      search: search.trim() || undefined,
      courseId: activeCourseId === "" ? undefined : Number(activeCourseId),
      moduleId: moduleId === "" ? undefined : Number(moduleId),
      category: category === "" ? undefined : category,
    }),
    [page, search, activeCourseId, moduleId, category, viewMode]
  );

  const applyResult = useCallback((result: StudentMaterialsResult) => {
    setMaterials(result.materials);
    setCourses(result.courses);
    setCategories(result.categories);
    setPagination(result.pagination);
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      applyResult(await getMyMaterials(buildFilters()));
    } catch (error: unknown) {
      setMaterials([]);
      setFetchError(
        error instanceof Error ? error.message : "Unable to load your course materials."
      );
    } finally {
      setIsLoading(false);
    }
  }, [buildFilters, applyResult]);

  useEffect(() => {
    let ignore = false;

    async function run() {
      setIsLoading(true);
      try {
        const result = await getMyMaterials(buildFilters());
        if (ignore) return;
        applyResult(result);
        setFetchError(null);
      } catch (error: unknown) {
        if (ignore) return;
        setMaterials([]);
        setFetchError(
          error instanceof Error ? error.message : "Unable to load your course materials."
        );
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    const timer = setTimeout(run, search ? 300 : 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [buildFilters, applyResult, search]);

  const selectedCourse = courses.find((c) => Number(c.courseId) === Number(activeCourseId));

  // The modules screen, in the admin's order; empty modules stay listed.
  // Only main modules get a card; each counts its sub-modules' materials too.
  const allModules = useMemo(() => selectedCourse?.modules ?? [], [selectedCourse]);
  const moduleCards = useMemo(
    () =>
      groupModules(allModules, (m) => m.moduleId, (m) => m.parentModuleId).map(({ main, subs }) => ({
        ...main,
        materialCount: main.materialCount + subs.reduce((sum, s) => sum + s.materialCount, 0),
        subs,
      })),
    [allModules]
  );
  // A one-module course has no module step: the module is its whole content,
  // even when the address names only the course.
  const hasModuleStep = moduleCards.length > 1;
  const openModuleId: number | "" =
    moduleId === "" && moduleCards.length === 1 ? moduleCards[0].moduleId : moduleId;
  const selectedModule = allModules.find((m) => m.moduleId === openModuleId);
  // The open main module's sub-modules, each shown as its own section
  const openSubs = moduleCards.find((m) => m.moduleId === openModuleId)?.subs ?? [];

  // Inside a course, either the modules screen or one module's materials
  const isModuleList = !isCoursePicker && openModuleId === "";

  // The last location applied, read by applyNav to tell whether the student
  // moved to another course or module (which starts their search afresh).
  const navRef = useRef<MaterialsNav>({ course: "", module: "", view: null });
  useEffect(() => {
    navRef.current = { course: courseId, module: moduleId, view: viewId };
  }, [courseId, moduleId, viewId]);

  const applyNav = useCallback((nav: MaterialsNav) => {
    const current = navRef.current;
    if (nav.course !== current.course || nav.module !== current.module) {
      setCategory("");
      setSearch("");
      setPage(1);
    }
    navRef.current = nav;
    setCourseId(nav.course);
    setModuleId(nav.module);
    setViewId(nav.view);
  }, []);

  // Each step adds a history entry, so Back returns to the step before.
  const goTo = (nav: MaterialsNav) => {
    window.history.pushState(null, "", navUrl(nav));
    applyNav(nav);
  };

  // Start where the address says (a refresh or a shared link), and follow
  // the browser's Back and Forward buttons.
  useEffect(() => {
    // The address is outside React, and is only readable once in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    applyNav(readNav());
    const onPopState = () => {
      const nav = readNav();
      // Arriving on a viewer entry means the entry before it is this page.
      viewerPushedRef.current = nav.view !== null;
      applyNav(nav);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [applyNav]);

  const openCourse = (course: StudentMaterialCourse) => {
    // Each course has its own modules and its own shelf of materials.
    goTo({
      course: course.courseId,
      module: mainModuleCount(course.modules) === 1 ? course.modules.find((m) => !m.parentModuleId)?.moduleId ?? "" : "",
      view: null,
    });
  };

  const backToCourses = () => goTo({ course: "", module: "", view: null });

  // With a single course, its module list is the starting page.
  const selectModule = (next: number | "") =>
    goTo({ course: next === "" && onlyCourseId !== "" ? "" : activeCourseId, module: next, view: null });

  const watermarkIdentity = useMemo(
    () => ({ name: user?.fullName || "Student", email: user?.email || "" }),
    [user?.fullName, user?.email]
  );

  // Opening a material records it, so the student can see what they have read.
  const recordOpen = (material: StudentMaterial) => {
    if (material.isCompleted) return;
    setMaterials((prev) =>
      prev.map((m) => (m.materialId === material.materialId ? { ...m, isCompleted: true } : m))
    );
    markMaterialOpened(material.materialId).catch(() => {
      // Reading is not worth interrupting; the next load corrects this.
    });
  };

  // PDFs and images open in the on-screen viewer, download setting or not.
  const handleView = (material: StudentMaterial) => {
    if (!material.viewPath) return;
    setOpenError(null);
    viewerPushedRef.current = true;
    goTo({ course: activeCourseId, module: moduleId, view: material.materialId });
    recordOpen(material);
  };

  // Closing the viewer is the same as pressing Back, when the viewer was
  // opened from this page; otherwise it simply drops the material from the
  // address.
  const closeViewer = () => {
    if (viewerPushedRef.current) {
      viewerPushedRef.current = false;
      window.history.back();
      return;
    }
    const nav = { course: activeCourseId, module: moduleId, view: null };
    window.history.replaceState(null, "", navUrl(nav));
    applyNav(nav);
  };

  const viewing =
    viewId === null ? null : (materials.find((m) => m.materialId === viewId && m.viewPath) ?? null);

  // One click opens a material in the way its format allows: PDFs and images
  // in the viewer, notes inline, links in a new tab, and anything else (a Word
  // document) by downloading it when the administrator allows that.
  const openMaterial = (material: StudentMaterial) => {
    if (material.isPaymentLocked) return;
    if (material.viewPath) {
      handleView(material);
    } else if (material.materialType === "TEXT") {
      // A written note is read as its own page; that page records the opening.
      router.push(`/student/materials/${material.materialId}`);
    } else if (material.materialType === "LINK" && material.externalUrl) {
      window.open(material.externalUrl, "_blank", "noopener,noreferrer");
      recordOpen(material);
    } else if (material.downloadPath) {
      void handleDownload(material);
    }
  };

  // The download endpoint needs the login token, which a plain link cannot
  // send, so the signed URL is fetched first and then navigated to.
  const handleDownload = async (material: StudentMaterial) => {
    if (!material.downloadPath) return;
    setOpeningId(material.materialId);
    setOpenError(null);

    const failure = await downloadMaterial(material.downloadPath);
    setOpeningId(null);

    if (failure) {
      setOpenError(failure);
      return;
    }
    recordOpen(material);
  };

  const hasSearchOrCategory = search.trim().length > 0 || category !== "";
  // With a single category there is nothing to choose between or to label.
  const showCategories = categories.length > 1;

  // Materials of the open module itself; its sub-modules' come in their own sections
  const openSubIds = new Set(openSubs.map((sub) => sub.moduleId));
  const openOwnMaterials = materials.filter((m) => !openSubIds.has(m.module?.moduleId ?? -1));

  // A sub-module inside its main module: foldable, with its materials
  const renderSubSection = (
    sub: { moduleId: number; moduleName: string; materialCount: number },
    items: StudentMaterial[]
  ) => (
    <ModuleSection
      key={sub.moduleId}
      nested
      title={sub.moduleName}
      countLabel={
        sub.materialCount === 0
          ? "No materials yet"
          : `${sub.materialCount} ${sub.materialCount === 1 ? "material" : "materials"}`
      }
      open={sections.isOpen(sub.moduleId)}
      onToggle={() => sections.toggle(sub.moduleId)}
    >
      {items.length === 0 ? (
        <p className="text-[11px] text-slate-400 dark:text-slate-500 m-0">
          {sub.materialCount === 0 ? "No materials yet" : hasSearchOrCategory ? "No matching materials" : "Open the module card to see these."}
        </p>
      ) : (
        <div className="flex flex-col gap-2">{items.map((m) => renderMaterialCard(m))}</div>
      )}
    </ModuleSection>
  );

  const renderMaterialCard = (material: StudentMaterial) => {
    const Icon = TYPE_ICONS[material.materialType] || FileText;
    const isText = material.materialType === "TEXT";
    const size = formatBytes(material.fileSizeBytes);
    // The server sends no content at all for a locked material, whatever its
    // format, so the card shows one unmistakable locked state instead of an
    // action that would do nothing.
    const isLocked = material.isPaymentLocked;
    const canOpen =
      !isLocked &&
      Boolean(
        material.viewPath ||
          (isText && material.textContent) ||
          (material.materialType === "LINK" && material.externalUrl) ||
          material.downloadPath
      );
    const isDownloading = openingId === material.materialId;
    // A Word document with downloads off cannot be shown on screen either.
    const isUnavailable = !isLocked && !canOpen && !isText && material.materialType !== "LINK";

    return (
      <article
        key={material.materialId}
        className={`rounded-xl border shadow-2xs transition-colors ${
          isLocked
            ? "bg-slate-50 dark:bg-slate-900/60 border-amber-200/70 dark:border-amber-900/50"
            : canOpen
              ? "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-primary/60 hover:shadow-sm"
              : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800"
        }`}
      >
        <div className="flex items-start gap-2 p-4">
          <div
            role={canOpen ? "button" : undefined}
            tabIndex={canOpen ? 0 : undefined}
            onClick={() => canOpen && openMaterial(material)}
            onKeyDown={(e) => {
              if (canOpen && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                openMaterial(material);
              }
            }}
            className={`flex items-start gap-3 min-w-0 flex-1 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
              canOpen ? "cursor-pointer" : ""
            }`}
          >
            <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            </div>

            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white m-0 truncate">
                {material.title}
              </h4>
              {material.description && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 m-0 line-clamp-2">
                  {material.description}
                </p>
              )}
              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase">
                  {STUDENT_MATERIAL_TYPE_LABELS[material.materialType]}
                </span>
                {showCategories && (
                  <span className="text-[10px] text-slate-400">
                    {STUDENT_MATERIAL_CATEGORY_LABELS[material.category]}
                  </span>
                )}
                {size && <span className="text-[10px] text-slate-400">{size}</span>}
                {material.isCompleted && (
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Opened
                  </span>
                )}
                {isDownloading && (
                  <span className="text-[10px] font-semibold text-primary">Preparing download...</span>
                )}
              </div>

              {isLocked && (
                <span className="inline-flex items-center gap-1.5 mt-2 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg px-2.5 py-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  Locked — settle your installment to unlock
                </span>
              )}
              {isUnavailable && (
                <span className="inline-flex items-center gap-1.5 mt-2 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  <Lock className="w-3.5 h-3.5" />
                  Download disabled
                </span>
              )}
            </div>
          </div>

          {/* Download, when the administrator allows it */}
          {!isLocked && material.downloadPath && (
            <button
              type="button"
              onClick={() => handleDownload(material)}
              disabled={isDownloading}
              title="Download"
              aria-label={`Download ${material.title}`}
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-primary hover:border-primary/60 hover:bg-primary/5 flex items-center justify-center shrink-0 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isDownloading ? (
                <RefreshCwIcon className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

      </article>
    );
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          {/* Nothing to go back to at the top of a single-course student's page */}
          {!isCoursePicker && !(onlyCourseId !== "" && (isModuleList || !hasModuleStep)) && (
            <button
              type="button"
              onClick={() => {
                // A one-module course never showed a module step to go back to.
                if (isModuleList || !hasModuleStep) {
                  backToCourses();
                } else {
                  selectModule("");
                }
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors mb-2 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              {isModuleList || !hasModuleStep ? "All courses" : "All modules"}
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isCoursePicker
                ? "Course Materials"
                : isModuleList || !hasModuleStep
                  ? selectedCourse?.courseName || "Course Materials"
                  : selectedModule?.moduleName || "Module"}
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            {isCoursePicker
              ? "Choose a course to see the notes, summaries and guidelines shared for it."
              : isModuleList
                ? viewMode === "list"
                  ? "Every module and its materials, in the order they were shared."
                  : "Choose a module to see its materials."
                : hasModuleStep
                  ? `${selectedCourse?.courseName ?? "Course"} · materials in the order they were shared.`
                  : "Materials in the order they were shared."}
          </p>
          {!isCoursePicker && !isModuleList && hasModuleStep && selectedModule?.description && (
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 max-w-2xl leading-relaxed">
              {selectedModule.description}
            </p>
          )}

          {!isCoursePicker && !isModuleList && pagination.total > 0 && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Total: {pagination.total}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          {isModuleList && moduleCards.length > 0 && (
            <ModuleViewToggle mode={viewMode} onChange={setViewMode} />
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            disabled={isLoading}
            leftIcon={<RefreshCwIcon className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />}
            className="shadow-xs cursor-pointer"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Inside a course, only that course's live class */}
      <LiveClassLinks courseId={activeCourseId === "" ? undefined : activeCourseId} />

      {/* Error */}
      {fetchError !== null && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-900 dark:text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircleIcon className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <span className="font-semibold block text-sm">
                We couldn&rsquo;t load your materials.
              </span>
              <span className="text-rose-700 dark:text-rose-300">{fetchError}</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
            className="shrink-0 bg-white dark:bg-slate-900"
          >
            Retry
          </Button>
        </div>
      )}

      {/* A material that would not open. Kept out of the list error, which is
          about loading the page rather than one file. */}
      {openError !== null && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex items-center justify-between gap-3 text-xs text-rose-900 dark:text-rose-200">
          <span className="flex items-center gap-2">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0" />
            {openError}
          </span>
          <button
            type="button"
            onClick={() => setOpenError(null)}
            className="text-[11px] font-semibold underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading */}
      {isLoading && fetchError === null && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 flex items-center justify-center">
          <MedicalDNALoader size={52} speed={2.2} text="Loading Course Materials..." />
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Step 1: pick a course                                             */}
      {/* ----------------------------------------------------------------- */}
      {!isLoading && fetchError === null && isCoursePicker && (
        <>
          {courses.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">No courses yet</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
                Materials for the courses you are enrolled in will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {courses.map((course) => (
                <button
                  key={course.courseId}
                  type="button"
                  onClick={() => openCourse(course)}
                  className="text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex items-start gap-3 hover:border-primary/60 hover:shadow-sm transition-all cursor-pointer"
                >
                  {course.coverImageKey ? (
                    <CourseCoverImage
                      src={getCourseCoverUrl(course.courseId, course.coverImageKey)}
                      compact
                      className="w-16 h-10 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0 truncate">
                      {course.courseName}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 m-0">
                      {mainModuleCount(course.modules) > 1
                        ? `${mainModuleCount(course.modules)} modules · `
                        : ""}
                      {course.materialCount}{" "}
                      {course.materialCount === 1 ? "material" : "materials"}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 m-0 truncate">
                      {course.batches.map((b) => b.batchName).join(", ")}
                    </p>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Step 2: inside a course — pick a module                           */}
      {/* ----------------------------------------------------------------- */}
      {!isLoading && fetchError === null && isModuleList && (
        <>
          {moduleCards.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">No materials shared yet</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
                Materials your course administrators share will appear here, module by module.
              </p>
            </div>
          ) : viewMode === "list" ? (
            // Every module with its materials underneath, each one foldable
            <div className="flex flex-col gap-3">
              {moduleCards.map((card) => {
                const items = materials.filter((m) => m.module?.moduleId === card.moduleId);
                const subItems = card.subs.map((sub) => ({
                  sub,
                  items: materials.filter((m) => m.module?.moduleId === sub.moduleId),
                }));
                const shown = items.length + subItems.reduce((n, s) => n + s.items.length, 0);
                return (
                  <ModuleSection
                    key={card.moduleId}
                    title={card.moduleName}
                    countLabel={
                      card.materialCount === 0
                        ? "No materials yet"
                        : `${card.materialCount} ${card.materialCount === 1 ? "material" : "materials"}`
                    }
                    open={sections.isOpen(card.moduleId)}
                    onToggle={() => sections.toggle(card.moduleId)}
                  >
                    {shown === 0 && card.subs.length === 0 ? (
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 m-0">
                        {card.materialCount === 0 ? "No materials yet" : "Switch to module cards to open this module."}
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {items.map((m) => renderMaterialCard(m))}
                        {subItems.map(({ sub, items: list }) => renderSubSection(sub, list))}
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
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {moduleCards.map((card) => {
                // Listed so the course's shape is clear, but nothing to open yet
                const isEmpty = card.materialCount === 0;
                return (
                  <button
                    key={card.moduleId}
                    type="button"
                    onClick={() => !isEmpty && selectModule(card.moduleId)}
                    disabled={isEmpty}
                    className={`text-left rounded-xl border p-4 flex flex-col gap-1 transition-all ${
                      isEmpty
                        ? "bg-slate-50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 cursor-default"
                        : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-primary/60 hover:shadow-sm cursor-pointer"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          isEmpty ? "text-slate-400 dark:text-slate-600" : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {card.moduleName}
                      </span>
                      {!isEmpty && <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />}
                    </span>
                    <span className={`text-[11px] ${isEmpty ? "text-slate-400 dark:text-slate-600" : "text-slate-500 dark:text-slate-400"}`}>
                      {isEmpty
                        ? "No materials yet"
                        : `${card.materialCount} ${card.materialCount === 1 ? "material" : "materials"}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Step 3: one module — its materials, oldest first                  */}
      {/* ----------------------------------------------------------------- */}
      {!isLoading && fetchError === null && !isCoursePicker && !isModuleList && (
        <>
          {/* Search and category. The pills are the administrator's colours,
              limited to the categories this module holds, and left out when
              it holds only one. */}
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

            {showCategories && (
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

                {categories.map((value) => {
                  const isSelected = category === value;
                  const style = CATEGORY_PILL_STYLES[value];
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
                        isSelected ? style.active : style.inactive
                      }`}
                    >
                      {STUDENT_MATERIAL_CATEGORY_LABELS[value]}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Empty */}
          {materials.length === 0 && openSubs.length === 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                {hasSearchOrCategory ? "No matching materials" : "No materials yet"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
                {hasSearchOrCategory
                  ? "Clear the search or category to see everything in this module."
                  : hasModuleStep ? "Go back to the modules to choose another one." : "Materials will appear here once they are shared."}
              </p>
            </div>
          )}

          {/* This module's materials: the server orders them oldest first, so the
              number is the order they were shared in. */}
          {openOwnMaterials.length > 0 && (
            <ol className="flex flex-col gap-2.5 m-0 p-0 list-none">
              {openOwnMaterials.map((material, idx) => (
                <li key={material.materialId} className="flex items-start gap-3">
                  <span className="w-6 h-6 mt-3 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center shrink-0">
                    {(pagination.page - 1) * pagination.limit + idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">{renderMaterialCard(material)}</div>
                </li>
              ))}
            </ol>
          )}

          {/* The module's sub-modules, each with its own materials */}
          {openSubs.length > 0 && (
            <div className="flex flex-col gap-2.5">
              {openSubs.map((sub) =>
                renderSubSection(
                  sub,
                  materials.filter((m) => m.module?.moduleId === sub.moduleId)
                )
              )}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages || isLoading}
                  onClick={() => setPage((prev) => prev + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* On-screen viewer for PDFs and images, watermarked with the student */}
      {viewing && (
        <MaterialViewer
          material={viewing}
          identity={watermarkIdentity}
          onClose={closeViewer}
          onDownload={viewing.downloadPath ? () => handleDownload(viewing) : undefined}
        />
      )}
    </div>
  );
}
