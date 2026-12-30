'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchStudentRecordingsApi,
  StudentRecordingItem,
  StudentRecordingCourse,
} from '@/lib/student-recordings-api';
import {
  BrowserCourse,
  CourseCards,
  CourseModuleTrail,
  ModuleCards,
  useCourseModuleNav,
} from '@/components/common/CourseModuleBrowser';
import {
  ModuleSection,
  ModuleViewToggle,
  useCollapsedModules,
  useModuleViewMode,
} from '@/components/common/ModuleViewToggle';
import { useAuth } from '@/context/AuthContext';
import SearchBar from '@/components/common/SearchBar';
import { Video, Play, Lock, AlertCircle, CreditCard, X, ArrowRight } from 'lucide-react';
import { groupModules } from '@/utils/subModules';
import { MedicalDNALoader } from '@/components/common/MedicalDNALoader';
import { LiveClassLinks } from '@/components/student/LiveClassLinks';

export default function StudentLearnDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();

  // State
  const [recordings, setRecordings] = useState<StudentRecordingItem[]>([]);
  const [courseList, setCourseList] = useState<StudentRecordingCourse[]>([]);
  const [studentName, setStudentName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lockedModalItem, setLockedModalItem] = useState<StudentRecordingItem | null>(null);
  // Module cards, or every module open in one list; the student's choice is remembered.
  const [viewMode, setViewMode] = useModuleViewMode('student-recordings-view');
  const sections = useCollapsedModules();

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStudentRecordingsApi();
      setRecordings(res.recordings || []);
      setCourseList(res.courses || []);
      if (res.student_name) {
        setStudentName(res.student_name);
      }
    } catch (err: any) {
      console.error('Failed to load student recordings:', err);
      setError(err?.message || 'Failed to load recordings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Course → module → recordings
  const courses: BrowserCourse[] = useMemo(
    () =>
      courseList.map((c) => ({
        id: c.course_id,
        name: c.course_name,
        coverImageKey: c.cover_image_key,
        count: c.recording_count,
        // Main modules get a card, counting their sub-modules' recordings too
        modules: groupModules(c.modules, (m) => m.module_id, (m) => m.parent_module_id).map(({ main, subs }) => ({
          id: main.module_id,
          name: main.module_name,
          count: main.recording_count + subs.reduce((sum, sub) => sum + sub.recording_count, 0),
        })),
      })),
    [courseList]
  );
  // Each main module's sub-modules, shown as sections inside it
  const subModules = useMemo(() => {
    const map = new Map<number, { id: number; name: string }[]>();
    for (const c of courseList) {
      for (const { main, subs } of groupModules(c.modules, (m) => m.module_id, (m) => m.parent_module_id)) {
        map.set(main.module_id, subs.map((sub) => ({ id: sub.module_id, name: sub.module_name })));
      }
    }
    return map;
  }, [courseList]);
  const subsOf = (moduleId: number | string | null | undefined) =>
    subModules.get(Number(moduleId)) ?? [];
  const nav = useCourseModuleNav(courses, { skipSingleCourse: true });

  // The open module's recordings, narrowed by the search
  const filteredRecordings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return recordings.filter(
      (r) => r.module_id === nav.moduleId && (!query || r.title.toLowerCase().includes(query))
    );
  }, [recordings, nav.moduleId, searchQuery]);

  // The open module's sub-modules and their recordings, narrowed the same way
  const openSubs = nav.isItemList ? subsOf(nav.moduleId) : [];
  const subRecordings = (subId: number) => {
    const query = searchQuery.trim().toLowerCase();
    return recordings.filter((r) => r.module_id === subId && (!query || r.title.toLowerCase().includes(query)));
  };

  // A compact row per recording, for the list view
  const renderCompactList = (list: StudentRecordingItem[]) => (
    <ul className="flex flex-col m-0 p-0 list-none divide-y divide-slate-100 dark:divide-slate-800">
      {list.map((rec) => (
        <li key={rec.material_id}>
          <button
            type="button"
            onClick={() => handleCardClick(rec)}
            className="w-full flex items-center gap-3 py-2.5 text-left group cursor-pointer"
          >
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                rec.is_locked
                  ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
                  : 'bg-primary/10 text-primary'
              }`}
            >
              {rec.is_locked ? <Lock className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            </span>
            <span className="flex-1 min-w-0">
              <span
                className={`block text-xs font-semibold truncate transition-colors ${
                  rec.is_locked
                    ? 'text-slate-500 dark:text-slate-400'
                    : 'text-slate-900 dark:text-white group-hover:text-primary'
                }`}
              >
                {rec.title}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {rec.is_locked
                  ? rec.lock_reason === 'PAYMENT_OVERDUE'
                    ? 'Payment overdue'
                    : 'Access restricted'
                  : rec.watched_pct > 0
                    ? `Watched ${rec.watched_pct}%`
                    : 'Not started'}
              </span>
            </span>
            {rec.duration_label && (
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                {rec.duration_label}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );

  // A card per recording
  const renderGrid = (list: StudentRecordingItem[]) => (
    <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
      {list.map((rec) => {
        if (rec.is_locked) {
          const isPaymentLocked = rec.lock_reason === 'PAYMENT_OVERDUE';
          // Locked / Restricted Card
          return (
            <div
              key={rec.material_id}
              onClick={() => handleCardClick(rec)}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col cursor-pointer opacity-85 group shadow-sm hover:border-amber-400/60 transition-all"
            >
              <div className="relative w-full aspect-video bg-slate-900 overflow-hidden flex items-center justify-center">
                {rec.thumbnail_url ? (
                  <img
                    src={rec.thumbnail_url}
                    alt={rec.title}
                    className="w-full h-full object-cover grayscale opacity-40"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center opacity-40">
                    <Video className="w-8 h-8 text-slate-500" />
                  </div>
                )}
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 backdrop-blur-[2px]">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-xs shadow-sm ${
                    isPaymentLocked ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-surface/90 text-on-surface-variant border border-outline-variant'
                  }`}>
                    <Lock className="w-4 h-4" />
                  </div>
                  <span className={`font-label-sm text-label-sm px-2.5 py-1 rounded-full font-semibold ${
                    isPaymentLocked
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      : 'bg-surface/90 text-on-surface-variant border border-outline-variant'
                  }`}>
                    {isPaymentLocked ? 'Payment Overdue' : 'Access restricted'}
                  </span>
                </div>
              </div>
              <div className="p-3 flex flex-col gap-1.5 flex-1">
                <h3 className="text-sm font-semibold leading-snug text-on-surface-variant line-clamp-2">
                  {rec.title}
                </h3>
                <div className="mt-auto pt-1">
                  <p className={`text-xs leading-snug ${isPaymentLocked ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-on-surface-variant'}`}>
                    {isPaymentLocked
                      ? 'Installment payment overdue. Tap to view payment options.'
                      : 'Complete prerequisite module requirements to unlock.'}
                  </p>
                </div>
              </div>
            </div>
          );
        }

        // Active Playable Cards
        return (
          <div
            key={rec.material_id}
            onClick={() => handleCardClick(rec)}
            className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col group cursor-pointer hover:shadow-md hover:border-primary/40 transition-all duration-300"
          >
            <div className="relative w-full aspect-video bg-slate-900 overflow-hidden flex items-center justify-center">
              {rec.thumbnail_url ? (
                <img
                  src={rec.thumbnail_url}
                  alt={rec.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary/20 via-slate-900 to-primary/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                  <Video className="w-8 h-8 text-primary/40" />
                </div>
              )}

              {/* Play Overlay */}
              <div className="absolute inset-0 bg-black/25 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="w-9 h-9 bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                  <Play className="w-4 h-4 text-white ml-0.5 fill-white" />
                </div>
              </div>

              {rec.duration_label && (
                <div className="absolute bottom-2 right-2 bg-black/75 text-white font-mono text-[11px] px-2 py-0.5 rounded backdrop-blur-sm">
                  {rec.duration_label}
                </div>
              )}
            </div>

            <div className="p-3 flex flex-col gap-1.5 flex-1">
              {/* The module is the page heading; show the category only when it adds something */}
              {rec.category && rec.category !== rec.module_name && (
                <span className="self-start bg-surface-container-high px-1.5 py-0.5 rounded text-[10px] font-medium text-on-surface-variant">
                  {rec.category}
                </span>
              )}

              <h3 className="text-sm font-semibold leading-snug text-on-surface line-clamp-2 group-hover:text-primary transition-colors">
                {rec.title}
              </h3>

              <div className="mt-auto pt-1 flex flex-col gap-1">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    {rec.watched_pct > 0 ? `Watched ${rec.watched_pct}%` : 'Not started'}
                  </span>
                  {rec.watched_pct > 0 && (
                    <span className="text-[11px] text-primary font-bold flex items-center gap-1">
                      Resume
                    </span>
                  )}
                </div>
                <div className="w-full h-1 bg-surface-container-highest rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${rec.watched_pct}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const handleCardClick = (rec: StudentRecordingItem) => {
    if (rec.is_locked) {
      setLockedModalItem(rec);
      return;
    }
    router.push(`/student/learn/${rec.material_id}`);
  };

  const displayName = user?.fullName || studentName || 'Student';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <Video className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Lectures & Recordings
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Access your course lectures, clinical presentations, and video learning sessions.
          </p>

        </div>

        {nav.isModuleList && nav.modules.length > 0 && (
          <div className="self-start sm:self-auto shrink-0">
            <ModuleViewToggle mode={viewMode} onChange={setViewMode} />
          </div>
        )}

        {nav.isItemList && (
        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0 w-full sm:w-auto">
          <div className="w-full sm:w-64">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search lectures..."
              showShortcutHint={false}
              size="sm"
            />
          </div>
        </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="w-full space-y-6">

        <CourseModuleTrail nav={nav} />
        {/* Inside a course, only that course's live class */}
        <LiveClassLinks courseId={nav.courseId === '' ? undefined : nav.courseId} />
        {/* Bento Grid / Cards */}
        {loading ? (
          <div className="py-20 text-center flex items-center justify-center">
            <MedicalDNALoader
              size={56}
              speed={2.2}
              text="Loading Curriculum Modules & Recordings..."
            />
          </div>
        ) : error ? (
          <div className="p-lg bg-error-container/10 border border-error/20 rounded-xl flex items-center gap-md text-error">
            <AlertCircle className="w-6 h-6 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-sm">Failed to load recordings</h3>
              <p className="text-xs text-on-surface-variant mt-0.5">{error}</p>
            </div>
          </div>
        ) : nav.isCourseList ? (
          <CourseCards
            courses={courses}
            itemWord="recording"
            onOpen={nav.openCourse}
            emptyText="You are not enrolled in any course with recordings yet."
          />
        ) : nav.isModuleList && viewMode === 'list' ? (
          // Every module with its recordings underneath, each one foldable
          <div className="flex flex-col gap-3">
            {nav.modules.map((mod) => {
              // The module's own recordings, then each sub-module's
              const own = recordings.filter((r) => r.module_id === mod.id);
              const subIds = new Set(subsOf(mod.id).map((sub) => sub.id));
              const items = recordings.filter((r) => r.module_id === mod.id || subIds.has(r.module_id));
              return (
                <ModuleSection
                  key={mod.id}
                  title={mod.name}
                  countLabel={
                    items.length === 0
                      ? 'No recordings yet'
                      : `${items.length} ${items.length === 1 ? 'recording' : 'recordings'}`
                  }
                  open={sections.isOpen(mod.id)}
                  onToggle={() => sections.toggle(mod.id)}
                >
                  {items.length === 0 && subIds.size === 0 ? (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 m-0">No recordings yet</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {own.length > 0 && renderCompactList(own)}
                      {subsOf(mod.id).map((sub) => {
                        const list = recordings.filter((r) => r.module_id === sub.id);
                        return (
                          <ModuleSection
                            key={sub.id}
                            nested
                            title={sub.name}
                            countLabel={list.length === 0 ? 'No recordings yet' : `${list.length} ${list.length === 1 ? 'recording' : 'recordings'}`}
                            open={sections.isOpen(sub.id)}
                            onToggle={() => sections.toggle(sub.id)}
                          >
                            {list.length === 0 ? (
                              <p className="text-[11px] text-slate-400 dark:text-slate-500 m-0">No recordings yet</p>
                            ) : (
                              renderCompactList(list)
                            )}
                          </ModuleSection>
                        );
                      })}
                    </div>
                  )}
                </ModuleSection>
              );
            })}
          </div>
        ) : nav.isModuleList ? (
          <ModuleCards
            modules={nav.modules}
            itemWord="recording"
            emptyLabel="No recordings yet"
            onOpen={nav.openModule}
          />
        ) : filteredRecordings.length === 0 && openSubs.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-4 bg-surface-container-lowest rounded-2xl border border-outline-variant p-8">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <Video className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-on-surface">No recordings found</h3>
              <p className="text-sm text-on-surface-variant mt-1 max-w-sm">
                {searchQuery
                  ? `No video recordings matching "${searchQuery}". Try another search term.`
                  : 'There are no recordings in this module yet.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredRecordings.length > 0 && renderGrid(filteredRecordings)}
            {openSubs.map((sub) => {
              const list = subRecordings(sub.id);
              return (
                <ModuleSection
                  key={sub.id}
                  nested
                  title={sub.name}
                  countLabel={list.length === 0 ? (searchQuery ? 'No matches' : 'No recordings yet') : `${list.length} ${list.length === 1 ? 'recording' : 'recordings'}`}
                  open={sections.isOpen(sub.id)}
                  onToggle={() => sections.toggle(sub.id)}
                >
                  {list.length === 0 ? (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 m-0">{searchQuery ? 'No matching recordings' : 'No recordings yet'}</p>
                  ) : (
                    renderGrid(list)
                  )}
                </ModuleSection>
              );
            })}
          </div>
        )}
      </div>

      {/* Locked Recording Modal */}
      {lockedModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <button
              onClick={() => setLockedModalItem(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                <Lock className="h-7 w-7" />
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Content Locked
              </h3>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {lockedModalItem.lock_reason === 'PAYMENT_OVERDUE' ? (
                  <>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {lockedModalItem.title}
                    </strong>{" "}
                    is locked because an installment deadline has passed. All recordings and materials from your previously paid periods remain accessible.
                  </>
                ) : (
                  <>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {lockedModalItem.title}
                    </strong>{" "}
                    is restricted. Complete previous coursework requirements to unlock.
                  </>
                )}
              </p>

              <div className="mt-6 flex w-full flex-col gap-2.5">
                {lockedModalItem.lock_reason === 'PAYMENT_OVERDUE' ? (
                  <Link
                    href="/student/payments"
                    onClick={() => setLockedModalItem(null)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 py-3 text-sm font-semibold text-white shadow transition hover:from-amber-700 hover:to-amber-800"
                  >
                    <CreditCard className="h-4 w-4" />
                    Go to Payments & Settle Balance
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : null}

                <button
                  type="button"
                  onClick={() => setLockedModalItem(null)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

