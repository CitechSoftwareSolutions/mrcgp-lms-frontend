'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RecordingManagementHeader } from '@/components/recordings/RecordingManagementHeader';
import { RecordingTable } from '@/components/recordings/RecordingTable';
import { RecordingCardsMobile } from '@/components/recordings/RecordingCardsMobile';
import { RecordingDetailDrawer } from '@/components/recordings/RecordingDetailDrawer';
import { useKeyedLoad } from '@/components/recordings/useKeyedLoad';
import { MaterialPaginationBar } from '@/components/materials/MaterialPaginationBar';
import { groupModules } from '@/utils/subModules';
import {
  BrowserCourse,
  CourseCards,
  CourseModuleTrail,
  ModuleCards,
  useCourseModuleNav,
} from '@/components/common/CourseModuleBrowser';
import { MedicalDNALoader } from '@/components/common/MedicalDNALoader';
import {
  ModuleSection,
  ModuleViewToggle,
  useCollapsedModules,
  useModuleViewMode,
} from '@/components/common/ModuleViewToggle';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import { ToastContainer, ToastMessage } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AlertCircleIcon, RefreshCwIcon, SearchIcon } from '@/components/ui/Icons';
import {
  deleteRecordingApi,
  fetchRecordingOverviewApi,
  fetchRecordingsApi,
  updateRecordingApi,
  type RecordingItem,
  type RecordingOverviewModule,
} from '@/lib/recordings-api';

const PAGE_SIZE = 10;

/**
 * Lecture recordings, the way students meet them: pick a course, then one of
 * its modules, then manage that module's recordings. A course with a single
 * module goes straight to its recordings.
 */
export default function AdminRecordingsPage() {
  const router = useRouter();

  // Courses and modules, with each module's recording counts
  const overview = useKeyedLoad('overview', fetchRecordingOverviewApi);
  const courses: BrowserCourse[] = useMemo(
    () =>
      (overview.latest ?? []).map((c) => ({
        id: c.course_id,
        name: c.course_name,
        coverImageKey: c.cover_image_key,
        count: c.recording_count,
        // Main modules get a card, counting their sub-modules' recordings too
        modules: groupModules(c.modules, (m) => m.module_id, (m) => m.parent_module_id).map(({ main, subs }) => {
          const hidden = main.hidden_count + subs.reduce((n, sub) => n + sub.hidden_count, 0);
          return {
            id: main.module_id,
            name: main.module_name,
            count: main.recording_count + subs.reduce((n, sub) => n + sub.recording_count, 0),
            inactive: main.status === 'INACTIVE',
            note: hidden > 0 ? `${hidden} hidden` : undefined,
          };
        }),
      })),
    [overview.latest]
  );
  // Each main module's sub-modules, listed in sections inside it
  const subModules = useMemo(() => {
    const map = new Map<number, RecordingOverviewModule[]>();
    for (const c of overview.latest ?? []) {
      for (const { main, subs } of groupModules(c.modules, (m) => m.module_id, (m) => m.parent_module_id)) {
        map.set(main.module_id, subs);
      }
    }
    return map;
  }, [overview.latest]);
  const subsOf = (moduleId: number | '') => (moduleId === '' ? [] : subModules.get(moduleId) ?? []);
  const nav = useCourseModuleNav(courses);
  // Module cards, or every module open in one list; remembered in this browser.
  const [viewMode, setViewMode] = useModuleViewMode('admin-recordings-view');
  const sections = useCollapsedModules();
  const isCourseWideList = nav.isModuleList && viewMode === 'list';

  const [courseSearch, setCourseSearch] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(PAGE_SIZE);

  // Search and page belong to one module; a different module starts afresh
  const [listFor, setListFor] = useState<number | ''>('');
  if (listFor !== nav.moduleId) {
    setListFor(nav.moduleId);
    setSearch('');
    setPage(1);
  }

  // The open module's recordings
  // In the list view, the whole course at once (the most the server returns)
  const filters = {
    search: isCourseWideList ? '' : search,
    courseId: nav.courseId === '' ? '' : String(nav.courseId),
    moduleId: nav.moduleId === '' ? '' : String(nav.moduleId),
    batchId: '',
    status: '',
    page: isCourseWideList ? 1 : page,
    limit: isCourseWideList ? 100 : limit,
  };
  const recordings = useKeyedLoad(
    nav.isItemList || isCourseWideList ? JSON.stringify(filters) : null,
    () => fetchRecordingsApi(filters)
  );

  const [detailRecording, setDetailRecording] = useState<RecordingItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecordingItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = useCallback((type: ToastMessage['type'], message: string, title?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);
  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const items = recordings.value?.recordings ?? [];
  const pagination = recordings.value?.pagination;

  const goToAdd = () => router.push('/admin/recordings/upload');
  const goToEdit = (rec: RecordingItem) => router.push(`/admin/recordings/${rec.material_id}/edit`);

  // Counts and the list change together
  const reloadAll = () => {
    overview.reload();
    recordings.reload();
  };

  // The open module's sub-modules, and its own recordings without theirs
  const openSubs = nav.isItemList ? subsOf(nav.moduleId) : [];
  const openSubIds = new Set(openSubs.map((sub) => sub.module_id));
  const ownItems = items.filter((r) => !openSubIds.has(r.module_id));

  const handleToggleVisibility = async (rec: RecordingItem) => {
    const next = rec.visibility === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE';
    try {
      const updated = await updateRecordingApi(rec.material_id, { visibility: next });
      addToast(
        'success',
        `"${rec.title}" is now ${next === 'VISIBLE' ? 'visible to students' : 'hidden from students'}.`,
        'Visibility Updated'
      );
      setDetailRecording((current) => (current && current.material_id === rec.material_id ? updated : current));
      reloadAll();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update the recording.', 'Update Error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteRecordingApi(deleteTarget.material_id);
      addToast('info', `"${deleteTarget.title}" has been deleted.`, 'Recording Deleted');
      if (detailRecording?.material_id === deleteTarget.material_id) setDetailRecording(null);
      setDeleteTarget(null);
      // Deleting the last recording on a later page would leave that page empty
      if (items.length === 1 && page > 1) setPage(page - 1);
      reloadAll();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete the recording.', 'Delete Error');
    } finally {
      setIsDeleting(false);
    }
  };

  const errorBox = (title: string, message: string, onRetry: () => void) => (
    <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
      <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
      <div className="flex-1">
        <span className="font-semibold block">{title}</span>
        <span className="text-rose-700 dark:text-rose-400">{message}</span>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={onRetry}
        leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
        className="text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer"
      >
        Retry
      </Button>
    </div>
  );

  const visibleCourses = courses.filter((c) => c.name.toLowerCase().includes(courseSearch.trim().toLowerCase()));
  const overviewLoading = overview.loading && !overview.latest;


  // A module's recordings: a table on wide screens, cards on phones
  const renderTables = (list: RecordingItem[], isLoading: boolean, isFiltering: boolean) => (
    <>
      <RecordingTable
        recordings={list}
        isLoading={isLoading}
        onViewDetails={setDetailRecording}
        onEditClick={goToEdit}
        onDeleteClick={setDeleteTarget}
        onToggleVisibility={handleToggleVisibility}
        onCreateClick={goToAdd}
        isFiltering={isFiltering}
      />
      <RecordingCardsMobile
        recordings={list}
        isLoading={isLoading}
        onViewDetails={setDetailRecording}
        onEditClick={goToEdit}
        onDeleteClick={setDeleteTarget}
        onToggleVisibility={handleToggleVisibility}
      />
    </>
  );

  // A sub-module inside its main module: foldable, with its recordings
  const renderSubSection = (sub: RecordingOverviewModule, list: RecordingItem[]) => (
    <ModuleSection
      key={sub.module_id}
      nested
      title={sub.status === 'INACTIVE' ? `${sub.module_name} (inactive)` : sub.module_name}
      countLabel={
        (sub.recording_count === 0
          ? 'No recordings yet'
          : `${sub.recording_count} ${sub.recording_count === 1 ? 'recording' : 'recordings'}`) +
        (sub.hidden_count > 0 ? ` · ${sub.hidden_count} hidden` : '')
      }
      open={sections.isOpen(sub.module_id)}
      onToggle={() => sections.toggle(sub.module_id)}
    >
      {list.length === 0 ? (
        <p className="text-[11px] text-slate-400 dark:text-slate-500 m-0">
          {sub.recording_count === 0 ? 'No recordings yet' : search.trim() ? 'No recordings match the search.' : 'Not on this page.'}
        </p>
      ) : (
        renderTables(list, false, false)
      )}
    </ModuleSection>
  );
  return (
    <div className="space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <RecordingManagementHeader onCreateClick={goToAdd} summary={recordings.latest?.summary} />

      {!nav.isCourseList && (
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <CourseModuleTrail nav={nav} />
          {!overviewLoading && nav.isModuleList && nav.modules.length > 0 && (
            <ModuleViewToggle mode={viewMode} onChange={setViewMode} />
          )}
        </div>
      )}

      {overview.error && errorBox('Failed to load courses', overview.error, overview.reload)}

      {overviewLoading && (
        <div className="flex justify-center py-16">
          <MedicalDNALoader size={52} speed={2.2} text="Loading Courses..." />
        </div>
      )}

      {/* Step 1: courses */}
      {!overviewLoading && nav.isCourseList && (
        <>
          <div className="max-w-sm">
            <Input
              placeholder="Search courses..."
              value={courseSearch}
              onChange={(e) => setCourseSearch(e.target.value)}
              leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            />
          </div>
          <CourseCards courses={visibleCourses} itemWord="recording" onOpen={nav.openCourse} />
        </>
      )}

      {/* Step 2: the course's modules */}
      {!overviewLoading && isCourseWideList && (
        // Every module with its recordings underneath, each one foldable
        <div className="flex flex-col gap-3">
          {recordings.error && errorBox('Failed to load recordings', recordings.error, recordings.reload)}
          {nav.modules.map((mod) => {
            const moduleItems = items.filter((r) => r.module_id === mod.id);
            const subs = subsOf(mod.id);
            return (
              <ModuleSection
                key={mod.id}
                title={mod.inactive ? `${mod.name} (inactive)` : mod.name}
                countLabel={
                  (mod.count === 0 ? 'No recordings yet' : `${mod.count} ${mod.count === 1 ? 'recording' : 'recordings'}`) +
                  (mod.note ? ` · ${mod.note}` : '')
                }
                open={sections.isOpen(mod.id)}
                onToggle={() => sections.toggle(mod.id)}
              >
                {recordings.loading && !recordings.value ? (
                  <p className="text-[11px] text-slate-400 m-0">Loading...</p>
                ) : moduleItems.length === 0 && subs.length === 0 ? (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 m-0">
                    {mod.count === 0 ? 'No recordings yet' : 'Open this module from the card view to see its recordings.'}
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {moduleItems.length > 0 && renderTables(moduleItems, false, false)}
                    {subs.map((sub) => renderSubSection(sub, items.filter((r) => r.module_id === sub.module_id)))}
                  </div>
                )}
              </ModuleSection>
            );
          })}
          {pagination && pagination.total > items.length && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
              Showing the first {items.length} of {pagination.total} recordings. Open a module card to see all of a module.
            </p>
          )}
        </div>
      )}

      {!overviewLoading && nav.isModuleList && !isCourseWideList && (
        <ModuleCards
          modules={nav.modules}
          itemWord="recording"
          emptyLabel="No recordings yet"
          onOpen={nav.openModule}
          openEmpty
        />
      )}

      {/* Step 3: one module's recordings, shown as before */}
      {!overviewLoading && nav.isItemList && (
        <>
          <div className="max-w-sm">
            <Input
              placeholder="Search this module's recordings..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            />
          </div>

          {recordings.error ? (
            errorBox('Failed to load recordings', recordings.error, recordings.reload)
          ) : (
            <div className="flex flex-col gap-3">
              {/* The module's own recordings; its sub-modules' follow in sections */}
              {(openSubs.length === 0 || ownItems.length > 0 || recordings.loading) &&
                renderTables(ownItems, recordings.loading, Boolean(search.trim()))}
              {!recordings.loading &&
                openSubs.map((sub) => renderSubSection(sub, items.filter((r) => r.module_id === sub.module_id)))}
            </div>
          )}

          {pagination && items.length > 0 && (
            <MaterialPaginationBar
              pagination={{ page: pagination.page, limit: pagination.limit, total: pagination.total, totalPages: pagination.total_pages }}
              onPageChange={setPage}
              onLimitChange={(next) => {
                setLimit(next);
                setPage(1);
              }}
              isLoading={recordings.loading}
              itemLabel="recordings"
            />
          )}
        </>
      )}

      <RecordingDetailDrawer
        isOpen={Boolean(detailRecording)}
        onClose={() => setDetailRecording(null)}
        recording={detailRecording}
        onEditClick={goToEdit}
        onDeleteClick={setDeleteTarget}
        onToggleVisibility={handleToggleVisibility}
      />

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Delete this recording?"
        message={`"${deleteTarget?.title ?? ''}" will be removed for everyone, together with the students' watch progress on it. This cannot be undone.`}
        confirmLabel="Yes, Delete"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
