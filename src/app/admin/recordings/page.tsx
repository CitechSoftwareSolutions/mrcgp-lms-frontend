'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchRecordingsApi,
  deleteRecordingApi,
  updateRecordingApi,
  fetchCoursesApi,
  fetchBatchesApi,
  RecordingItem,
  CourseOption,
  BatchOption,
} from '@/lib/recordings-api';
import SearchBar from '@/components/common/SearchBar';
import CustomSelect from '@/components/common/CustomSelect';

export default function RecordingsDashboardPage() {
  const router = useRouter();

  // State
  const [recordings, setRecordings] = useState<RecordingItem[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [selectedBatch, setSelectedBatch] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Active Context Menu
  const [activeMenuId, setActiveMenuId] = useState<number | null>(null);

  // Delete Modal State
  const [deletingRecording, setDeletingRecording] = useState<RecordingItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Details Modal State
  const [viewingRecording, setViewingRecording] = useState<RecordingItem | null>(null);

  // Global search top bar state
  const [globalSearch, setGlobalSearch] = useState<string>('');

  const menuRef = useRef<HTMLDivElement | null>(null);

  // Load initial dropdown data
  useEffect(() => {
    async function loadOptions() {
      const [cList, bList] = await Promise.all([
        fetchCoursesApi(),
        fetchBatchesApi(),
      ]);
      setCourses(cList);
      setBatches(bList);
    }
    loadOptions();
  }, []);

  // Fetch Recordings with filters
  const loadRecordings = async () => {
    setLoading(true);
    try {
      const res = await fetchRecordingsApi({
        search: search || globalSearch,
        course_id: selectedCourse,
        batch_id: selectedBatch,
        status: selectedStatus,
        page,
        limit: 10,
      });
      setRecordings(res.recordings);
      setTotalPages(res.pagination.total_pages);
      setTotalCount(res.pagination.total);
    } catch (err) {
      console.error('Failed to load recordings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecordings();
  }, [search, globalSearch, selectedCourse, selectedBatch, selectedStatus, page]);

  // Close context menu when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenuId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Clear filters handler
  const handleClearFilters = () => {
    setSearch('');
    setGlobalSearch('');
    setSelectedCourse('');
    setSelectedBatch('');
    setSelectedStatus('');
    setPage(1);
  };

  // Toggle visibility handler
  const handleToggleVisibility = async (recording: RecordingItem) => {
    setActiveMenuId(null);
    const newVisibility = recording.visibility === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE';
    try {
      await updateRecordingApi(recording.material_id, {
        visibility: newVisibility,
      });
      loadRecordings();
    } catch (err) {
      console.error('Failed to toggle visibility:', err);
    }
  };

  // Delete recording handler
  const confirmDelete = async () => {
    if (!deletingRecording) return;
    setIsDeleting(true);
    try {
      await deleteRecordingApi(deletingRecording.material_id);
      setDeletingRecording(null);
      loadRecordings();
    } catch (err) {
      console.error('Failed to delete recording:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-background min-h-screen">
      {/* TopNavBar Header */}
      <header className="h-16 bg-surface-container-lowest border-b border-outline-variant flex justify-between items-center px-lg shrink-0 z-10 sticky top-0">
        <div className="flex items-center w-full max-w-md">
          <SearchBar
            value={globalSearch}
            onChange={setGlobalSearch}
            placeholder="Search across MedLMS..."
            showShortcutHint={true}
          />
        </div>
        <div className="flex items-center gap-4">
          <button className="text-on-surface-variant hover:bg-surface-container-low rounded-full p-2 transition-all duration-200 ease-in-out relative">
            <span className="material-symbols-outlined">notifications</span>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full"></span>
          </button>
          <div className="flex items-center gap-3">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDtC9NtqEukSt2OB1Sy7CI7thQ681DU6TRJugl8E9V8fDtMlioc8XCYKO2jedCRRikvWFDmN6jegW2vs1jjD6ZsIKlBSZfvIjwNn5Q77avFlLFWgj75o21BQ8-uSwS4FP8Y4rFBrP9PV-Pdcy538Ca_1ts3z5QbcvAk5zphgdxhlZVyPYkZCANky4VybA-3gYBbd5pVQmHd_ER8arLW8ShAGeXzT3cPrW5P8ykwwwH7OWNWz0Nvc0Bh"
              alt="Dr. Sarah Jenkins"
              className="w-9 h-9 rounded-full object-cover border border-outline-variant"
            />
            <div className="hidden sm:block">
              <div className="font-label-md text-label-md font-bold text-on-surface">Dr. Sarah Jenkins</div>
              <div className="font-label-sm text-[11px] text-secondary">System Admin</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Canvas Area */}
      <main className="flex-1 p-lg lg:p-xl flex flex-col gap-lg overflow-y-auto">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="font-display-lg text-display-lg text-on-surface m-0">Recordings</h1>
            <p className="font-body-md text-body-md text-secondary mt-1">
              Manage and organize lecture video assets.
            </p>
          </div>
          <Link
            href="/admin/recordings/upload"
            className="bg-primary-container text-on-primary font-label-md text-label-md px-4 py-2.5 rounded-lg flex items-center gap-2 hover:bg-primary-container/90 transition-colors shadow-sm whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Upload Recording
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col xl:flex-row gap-4 items-center">
          <div className="w-full xl:w-72 shrink-0">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search by title..."
              showShortcutHint={false}
              size="sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
            {/* Course Filter */}
            <div className="min-w-[170px]">
              <CustomSelect
                value={selectedCourse}
                onChange={(val) => {
                  setSelectedCourse(val);
                  setPage(1);
                }}
                placeholder="Course: All"
                options={[
                  { value: '', label: 'Course: All', icon: 'school' },
                  ...courses.map((c) => ({
                    value: c.course_id,
                    label: c.course_name,
                    icon: 'school',
                  })),
                ]}
              />
            </div>

            {/* Batch Filter */}
            <div className="min-w-[170px]">
              <CustomSelect
                value={selectedBatch}
                onChange={(val) => {
                  setSelectedBatch(val);
                  setPage(1);
                }}
                placeholder="Batch: All"
                options={[
                  { value: '', label: 'Batch: All', icon: 'groups' },
                  ...batches.map((b) => ({
                    value: b.batch_id,
                    label: b.batch_name,
                    icon: 'groups',
                  })),
                ]}
              />
            </div>

            {/* Status Filter */}
            <div className="min-w-[160px]">
              <CustomSelect
                value={selectedStatus}
                onChange={(val) => {
                  setSelectedStatus(val);
                  setPage(1);
                }}
                placeholder="Status: All"
                options={[
                  { value: '', label: 'Status: All', icon: 'tune' },
                  { value: 'active', label: 'Active', icon: 'check_circle' },
                  { value: 'archived', label: 'Archived', icon: 'archive' },
                  { value: 'visible', label: 'Visible', icon: 'visibility' },
                  { value: 'hidden', label: 'Hidden', icon: 'visibility_off' },
                ]}
              />
            </div>

            <button
              onClick={() => loadRecordings()}
              className="border border-outline-variant rounded-lg py-2 px-3 bg-surface-container-lowest font-body-sm text-body-sm text-on-surface flex items-center gap-2 hover:bg-surface-container-low transition-colors ml-auto"
            >
              <span className="material-symbols-outlined text-[18px]">calendar_today</span>
              Date Range
            </button>

            <button
              onClick={handleClearFilters}
              className="text-secondary hover:text-on-surface font-body-sm text-body-sm px-2 flex items-center gap-1 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">filter_list_off</span>
              Clear
            </button>
          </div>
        </div>

        {/* Data Table Card */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl flex-1 flex flex-col min-h-0 overflow-hidden shadow-sm">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse min-w-[1000px]">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low/50">
                  <th className="py-3 px-4 font-label-sm text-label-sm text-secondary w-[80px]">Preview</th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-secondary">Title &amp; Module</th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-secondary">Course &amp; Batch</th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-secondary w-[100px]">Duration</th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-secondary w-[120px]">Uploaded</th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-secondary w-[100px]">Status</th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-secondary w-[100px] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-secondary font-body-md">
                      <div className="flex items-center justify-center gap-2">
                        <span className="material-symbols-outlined animate-spin text-[24px]">progress_activity</span>
                        <span>Loading recordings database...</span>
                      </div>
                    </td>
                  </tr>
                ) : recordings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-secondary font-body-md">
                      No recordings found matching your filters.
                    </td>
                  </tr>
                ) : (
                  recordings.map((rec) => {
                    const isMenuActive = activeMenuId === rec.material_id;
                    const formattedDate = rec.uploaded_at
                      ? new Date(rec.uploaded_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Oct 12, 2023';

                    return (
                      <tr
                        key={rec.material_id}
                        className={`hover:bg-surface-container-low/30 transition-colors group ${
                          isMenuActive ? 'bg-surface-container-low/20' : ''
                        }`}
                      >
                        {/* Preview */}
                        <td className="py-3 px-4">
                          <div
                            onClick={() => setViewingRecording(rec)}
                            className="w-16 h-10 bg-surface-dim rounded border border-outline-variant overflow-hidden relative cursor-pointer group/thumb"
                          >
                            <img
                              src={
                                rec.thumbnail_url ||
                                'https://lh3.googleusercontent.com/aida-public/AB6AXuAlOTtkEYjKnPgUbjAxi2n8pYhEq4a9TJTVc4dVhjZMmsw6HZcS-wY8c2gSAthjPPFW9MEs2EcOj_3-ZjfUiYXWKMrtSTcsypNDJ87pp-u2BZNYSjPJ74fCcTFJjeKws4ua7n2HA8nTp-gVCXBXML6w2OrkwNzT4yIDsxE3MPWFPeXZ7UKbLLFghpwR_aZn9X-GVD40uFMRYzsZosvEtuS2aO6mHqIESdv5uAWyxsPNRbw7Op7U_ghI'
                              }
                              alt={rec.title}
                              className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover/thumb:bg-black/40 transition-colors">
                              <span className="material-symbols-outlined text-white text-[16px]">play_arrow</span>
                            </div>
                          </div>
                        </td>

                        {/* Title & Module */}
                        <td className="py-3 px-4">
                          <div className="font-label-md text-label-md text-on-surface font-semibold">{rec.title}</div>
                          <div className="font-body-sm text-body-sm text-secondary mt-0.5">{rec.module_name}</div>
                        </td>

                        {/* Course & Batch */}
                        <td className="py-3 px-4">
                          <div className="font-body-sm text-body-sm text-on-surface">
                            {rec.course_name || 'Cardiology Fundamentals'}
                          </div>
                          <div className="font-body-sm text-body-sm text-secondary mt-0.5">{rec.batch_name}</div>
                        </td>

                        {/* Duration */}
                        <td className="py-3 px-4 font-body-sm text-body-sm text-on-surface">
                          {rec.duration_label}
                        </td>

                        {/* Uploaded */}
                        <td className="py-3 px-4 font-body-sm text-body-sm text-on-surface">{formattedDate}</td>

                        {/* Status */}
                        <td className="py-3 px-4">
                          {rec.status === 'ACTIVE' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full font-label-sm text-label-sm bg-primary-container/10 text-primary border border-primary-container/20">
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full font-label-sm text-label-sm bg-surface-container-highest text-secondary border border-outline-variant">
                              Archived
                            </span>
                          )}
                        </td>

                        {/* Actions & Context Menu */}
                        <td className="py-3 px-4 text-right relative">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setViewingRecording(rec)}
                              title="View Details"
                              className="p-1.5 text-secondary hover:text-primary hover:bg-primary-container/10 rounded-md transition-colors"
                            >
                              <span className="material-symbols-outlined text-[18px]">visibility</span>
                            </button>
                            <button
                              onClick={() => router.push(`/admin/recordings/${rec.material_id}/edit`)}
                              title="Edit Recording"
                              className="p-1.5 text-secondary hover:text-primary hover:bg-primary-container/10 rounded-md transition-colors"
                            >
                              <span className="material-symbols-outlined text-[18px]">edit</span>
                            </button>
                            <button
                              onClick={() => setActiveMenuId(isMenuActive ? null : rec.material_id)}
                              title="More Options"
                              className={`p-1.5 rounded-md transition-colors ${
                                isMenuActive
                                  ? 'text-primary bg-primary-container/10'
                                  : 'text-secondary hover:text-error hover:bg-error-container/50'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[18px]">more_vert</span>
                            </button>
                          </div>

                          {/* Context Menu Dropdown */}
                          {isMenuActive && (
                            <div
                              ref={menuRef}
                              className="absolute right-8 top-10 w-48 bg-surface-container-lowest border border-outline-variant rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.05)] py-1 z-30 text-left"
                            >
                              <button
                                onClick={() => {
                                  setActiveMenuId(null);
                                  setViewingRecording(rec);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-on-surface hover:bg-surface-container-low transition-colors font-body-sm text-left"
                              >
                                <span className="material-symbols-outlined text-[18px] text-secondary">
                                  visibility
                                </span>{' '}
                                View Details
                              </button>
                              <Link
                                href={`/admin/recordings/${rec.material_id}/edit`}
                                className="flex items-center gap-2 px-3 py-2 text-sm text-on-surface hover:bg-surface-container-low transition-colors font-body-sm"
                              >
                                <span className="material-symbols-outlined text-[18px] text-secondary">edit</span> Edit
                                Metadata
                              </Link>
                              <button
                                onClick={() => handleToggleVisibility(rec)}
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-on-surface hover:bg-surface-container-low transition-colors font-body-sm text-left"
                              >
                                <span className="material-symbols-outlined text-[18px] text-secondary">
                                  {rec.visibility === 'VISIBLE' ? 'visibility_off' : 'visibility'}
                                </span>{' '}
                                {rec.visibility === 'VISIBLE' ? 'Hide from Students' : 'Make Visible'}
                              </button>
                              <div className="border-t border-outline-variant my-1"></div>
                              <button
                                onClick={() => {
                                  setActiveMenuId(null);
                                  setDeletingRecording(rec);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-error hover:bg-error-container/20 transition-colors font-body-sm text-left"
                              >
                                <span className="material-symbols-outlined text-[18px]">delete</span> Delete
                                Recording
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="border-t border-outline-variant bg-surface-container-lowest p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="font-body-sm text-body-sm text-secondary">
              Showing{' '}
              <span className="font-medium text-on-surface">
                {totalCount > 0 ? (page - 1) * 10 + 1 : 0}-{Math.min(page * 10, totalCount)}
              </span>{' '}
              of <span className="font-medium text-on-surface">{totalCount}</span> recordings
            </div>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-outline-variant rounded-md font-label-sm text-label-sm text-secondary hover:bg-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  onClick={() => setPage(pNum)}
                  className={`w-8 h-8 flex items-center justify-center rounded-md font-label-sm text-label-sm transition-colors ${
                    pNum === page
                      ? 'bg-primary-container/10 text-primary border border-primary-container/20 font-bold'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {pNum}
                </button>
              ))}
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 border border-outline-variant rounded-md font-label-sm text-label-sm text-on-surface hover:bg-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {deletingRecording && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <div
            className="fixed inset-0 bg-on-background/60 transition-opacity backdrop-blur-[1px]"
            onClick={() => setDeletingRecording(null)}
          ></div>
          <div className="relative bg-surface-container-lowest rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.1)] w-full max-w-md p-lg transform transition-all border border-outline-variant/50 z-10">
            <div className="flex items-start gap-md mb-md">
              <div className="flex-shrink-0 flex items-center justify-center h-10 w-10 rounded-full bg-error-container/30">
                <span className="material-symbols-outlined icon-filled text-error text-2xl">warning</span>
              </div>
              <div className="flex-1 mt-1">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Delete this recording?</h3>
                <p className="mt-sm font-body-sm text-body-sm text-on-surface-variant">
                  This will permanently remove{' '}
                  <span className="font-semibold text-on-surface">&quot;{deletingRecording.title}&quot;</span> and
                  its file. This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="mt-lg flex justify-end gap-sm pt-md border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setDeletingRecording(null)}
                disabled={isDeleting}
                className="px-md py-2 font-label-md text-label-md text-on-surface-variant bg-transparent border border-outline-variant rounded-lg hover:bg-surface-container-low transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="px-md py-2 font-label-md text-label-md text-on-error bg-error rounded-lg hover:bg-error/90 shadow-sm transition-colors duration-200 flex items-center gap-2"
              >
                {isDeleting && <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>}
                Delete Recording
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {viewingRecording && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-on-background/60 backdrop-blur-[1px]"
            onClick={() => setViewingRecording(null)}
          ></div>
          <div className="relative bg-surface-container-lowest rounded-xl shadow-xl w-full max-w-2xl overflow-hidden border border-outline-variant z-10 flex flex-col max-h-[90vh]">
            <div className="p-xl border-b border-outline-variant bg-surface flex justify-between items-center">
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">{viewingRecording.title}</h3>
                <p className="font-body-sm text-body-sm text-secondary mt-0.5">
                  {viewingRecording.course_name} • {viewingRecording.batch_name}
                </p>
              </div>
              <button
                onClick={() => setViewingRecording(null)}
                className="text-secondary hover:text-on-surface p-1 rounded-full hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-xl overflow-y-auto space-y-md">
              <div className="w-full aspect-video rounded-lg bg-black overflow-hidden relative">
                <video
                  src={viewingRecording.file_url || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'}
                  controls
                  poster={viewingRecording.thumbnail_url || ''}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="grid grid-cols-2 gap-md pt-2">
                <div>
                  <span className="font-label-sm text-secondary uppercase block">Module</span>
                  <span className="font-body-md text-on-surface font-medium">{viewingRecording.module_name}</span>
                </div>
                <div>
                  <span className="font-label-sm text-secondary uppercase block">Duration</span>
                  <span className="font-body-md text-on-surface font-medium">{viewingRecording.duration_label}</span>
                </div>
                <div>
                  <span className="font-label-sm text-secondary uppercase block">Visibility</span>
                  <span className="font-body-md text-on-surface font-medium">{viewingRecording.visibility}</span>
                </div>
                <div>
                  <span className="font-label-sm text-secondary uppercase block">Version</span>
                  <span className="font-body-md text-on-surface font-medium">v{viewingRecording.version}.0</span>
                </div>
              </div>
              {viewingRecording.description && (
                <div>
                  <span className="font-label-sm text-secondary uppercase block mb-1">Description</span>
                  <p className="font-body-sm text-on-surface bg-surface p-md rounded-lg border border-outline-variant">
                    {viewingRecording.description}
                  </p>
                </div>
              )}
            </div>
            <div className="p-lg border-t border-outline-variant bg-surface flex justify-end gap-md">
              <button
                onClick={() => setViewingRecording(null)}
                className="px-4 py-2 border border-outline-variant rounded-lg text-secondary hover:bg-surface-container-low font-label-md"
              >
                Close
              </button>
              <Link
                href={`/admin/recordings/${viewingRecording.material_id}/edit`}
                className="px-4 py-2 bg-primary-container text-white rounded-lg hover:bg-primary font-label-md"
              >
                Edit Metadata
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
