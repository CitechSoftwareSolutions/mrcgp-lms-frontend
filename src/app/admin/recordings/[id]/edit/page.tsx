'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchRecordingByIdApi,
  updateRecordingApi,
  fetchCoursesApi,
  fetchBatchesApi,
  fetchModulesApi,
  CourseOption,
  BatchOption,
  ModuleOption,
  RecordingItem,
} from '@/lib/recordings-api';
import CustomSelect from '@/components/common/CustomSelect';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import { useSystemDateFormat } from '@/lib/date-utils';

interface EditRecordingPageProps {
  params: Promise<{ id: string }>;
}

export default function EditRecordingPage({ params }: EditRecordingPageProps) {
  const resolvedParams = use(params);
  const materialId = resolvedParams.id;
  const router = useRouter();
  const { formatDate } = useSystemDateFormat();

  // State
  const [recording, setRecording] = useState<RecordingItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Dropdown options
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [modules, setModules] = useState<ModuleOption[]>([]);

  // Form Fields
  const [title, setTitle] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [selectedBatch, setSelectedBatch] = useState<string>('');
  const [selectedModule, setSelectedModule] = useState<string>('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<boolean>(true);
  const [deadlineDate, setDeadlineDate] = useState('');
  const [version, setVersion] = useState<number>(1);
  const [fileUrl, setFileUrl] = useState<string>('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');

  // Initial load
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [rec, cList, bList] = await Promise.all([
          fetchRecordingByIdApi(materialId),
          fetchCoursesApi(),
          fetchBatchesApi(),
        ]);

        setRecording(rec);
        setCourses(cList);
        setBatches(bList);

        // Prepopulate form fields
        setTitle(rec.title || '');
        setSelectedCourse(rec.course_id ? String(rec.course_id) : '');
        setSelectedBatch(rec.batch_id ? String(rec.batch_id) : '');
        setSelectedModule(rec.module_id ? String(rec.module_id) : '');
        setDescription(rec.description || '');
        setVisibility(rec.visibility === 'VISIBLE');
        setDeadlineDate(rec.deadline_at ? rec.deadline_at.split('T')[0] : '');
        setVersion(rec.version || 1);
        setFileUrl(rec.file_url || '');
        setThumbnailUrl(rec.thumbnail_url || '');

        if (rec.course_id) {
          const mList = await fetchModulesApi(rec.course_id);
          setModules(mList);
        }
      } catch (err) {
        console.error('Failed to load recording details:', err);
        setMessage({ type: 'error', text: 'Failed to load recording details.' });
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [materialId]);

  // Handle course change
  const handleCourseChange = async (courseId: string) => {
    setSelectedCourse(courseId);
    setSelectedModule('');
    if (courseId) {
      const mList = await fetchModulesApi(courseId);
      setModules(mList);
    } else {
      setModules([]);
    }
  };

  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  // Handle save changes
  const handleSaveChanges = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!title.trim()) {
      setMessage({ type: 'error', text: 'Title cannot be empty.' });
      return;
    }

    setConfirmSaveOpen(true);
  };

  const executeSaveChanges = async () => {
    setConfirmSaveOpen(false);
    setIsSaving(true);
    setMessage(null);

    try {
      const updated = await updateRecordingApi(materialId, {
        title,
        course_id: selectedCourse ? Number(selectedCourse) : null,
        batch_id: selectedBatch ? Number(selectedBatch) : undefined,
        module_id: selectedModule ? Number(selectedModule) : undefined,
        description,
        visibility: visibility ? 'VISIBLE' : 'HIDDEN',
        deadline_at: deadlineDate || null,
        file_url: fileUrl,
        thumbnail_url: thumbnailUrl,
      });

      setRecording(updated);
      setMessage({ type: 'success', text: 'Recording changes saved successfully!' });
      setTimeout(() => {
        router.push('/admin/recordings');
      }, 1200);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update recording';
      setMessage({ type: 'error', text: msg });
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <span className="material-symbols-outlined animate-spin text-[24px]">progress_activity</span>
          <span>Loading recording details...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full">
      {/* Page Header & Breadcrumbs */}
      <div className="flex flex-col gap-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
          <Link href="/admin/recordings" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            Recordings
          </Link>
          <span className="material-symbols-outlined text-[14px] text-slate-400">chevron_right</span>
          <span className="text-slate-900 font-semibold">Edit Recording</span>
        </nav>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Edit Recording — {title || recording?.title || 'Lecture'}
        </h1>
        <p className="text-xs text-slate-500">
          Uploaded by {recording?.uploaded_by_name || 'Admin'}
          {recording?.uploaded_at ? ` • ${formatDate(recording.uploaded_at)}` : ''}
        </p>
      </div>

      {/* Feedback Banner */}
      {message && (
        <div
          className={`p-4 rounded-lg flex items-center gap-2 text-sm font-medium ${
            message.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">
            {message.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSaveChanges}>
        {/* Grid Layout for Form */}
        <div className="grid grid-cols-12 gap-6 mb-8">
          {/* Left Column: Core Metadata */}
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
            {/* Metadata Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 mb-4">Recording Details</h2>
              <div className="space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 uppercase">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all bg-white"
                  />
                </div>

                {/* Course & Batch */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <CustomSelect
                    label="Course"
                    icon="school"
                    value={selectedCourse}
                    onChange={(val) => handleCourseChange(val)}
                    placeholder="Select Course"
                    options={courses.map((c) => ({
                      value: c.course_id,
                      label: c.course_name,
                      icon: 'school',
                    }))}
                  />
                  <CustomSelect
                    label="Batch"
                    icon="groups"
                    value={selectedBatch}
                    onChange={(val) => setSelectedBatch(val)}
                    placeholder="Select Batch"
                    options={batches.map((b) => ({
                      value: b.batch_id,
                      label: b.batch_name,
                      icon: 'groups',
                    }))}
                  />
                </div>

                {/* Module */}
                <CustomSelect
                  label="Module"
                  icon="view_module"
                  value={selectedModule}
                  onChange={(val) => setSelectedModule(val)}
                  placeholder="Select Module"
                  options={modules.map((m) => ({
                    value: m.module_id,
                    label: m.module_name,
                    icon: 'view_module',
                  }))}
                />

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 uppercase">
                    Description
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all bg-white resize-y"
                  />
                </div>
              </div>
            </div>

            {/* Video Management Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 mb-4">Current Video</h2>
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="w-full sm:w-64 aspect-video bg-black rounded-lg border border-slate-200 relative overflow-hidden group">
                  {thumbnailUrl ? (
                    <img
                      src={thumbnailUrl}
                      alt="Current Video Thumbnail"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500">
                      <span className="material-symbols-outlined text-[36px]">movie</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-2 flex-1">
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">File:</span> {fileUrl ? fileUrl.split('/').pop() : 'No file linked'}
                  </p>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">Duration:</span> {recording?.duration_label || '—'}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const newUrl = prompt('Enter replacement video URL:', fileUrl);
                        if (newUrl !== null) setFileUrl(newUrl);
                      }}
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Change Video URL
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newUrl = prompt('Enter replacement thumbnail URL:', thumbnailUrl);
                        if (newUrl !== null) setThumbnailUrl(newUrl);
                      }}
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Change Thumbnail
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Settings & Info */}
          <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
            {/* Settings Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 mb-4">Settings</h2>
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 uppercase">Visibility</label>
                    <p className="text-[11px] text-slate-500">Available to students</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibility}
                      onChange={(e) => setVisibility(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 uppercase">
                    Access Deadline
                  </label>
                  <input
                    type="date"
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 bg-white"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Leave blank for indefinite access</span>
                </div>
              </div>
            </div>

            {/* Version Info Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 mb-4">Version Info</h2>
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Version:</span>
                  <span className="font-semibold text-slate-900">v{version}.0 (Current)</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Uploaded by:</span>
                  <span className="font-semibold text-slate-900">{recording?.uploaded_by_name || 'Admin'}</span>
                </div>
                {recording?.uploaded_at && (
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-600">Uploaded at:</span>
                    <span className="font-semibold text-slate-900">{formatDate(recording.uploaded_at)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        {/* Footer Actions */}
        <div className="flex justify-end gap-3 border-t border-slate-200 pt-6">
          <button
            type="button"
            onClick={() => router.push('/admin/recordings')}
            className="px-5 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-2 shadow-xs disabled:opacity-50"
          >
            {isSaving && <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>}
            Save Changes
          </button>
        </div>
      </form>

      <ConfirmationModal
        isOpen={confirmSaveOpen}
        title="Save Recording Changes?"
        message={`Are you sure you want to save changes to "${title}"?`}
        confirmLabel="Yes, Save"
        cancelLabel="Cancel"
        variant="primary"
        isLoading={isSaving}
        onConfirm={executeSaveChanges}
        onCancel={() => setConfirmSaveOpen(false)}
      />
    </div>
  );
}
