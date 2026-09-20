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

interface EditRecordingPageProps {
  params: Promise<{ id: string }>;
}

export default function EditRecordingPage({ params }: EditRecordingPageProps) {
  const resolvedParams = use(params);
  const materialId = resolvedParams.id;
  const router = useRouter();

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

  // Load recording & options
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [cList, bList, rec] = await Promise.all([
          fetchCoursesApi(),
          fetchBatchesApi(),
          fetchRecordingByIdApi(materialId),
        ]);

        setCourses(cList);
        setBatches(bList);
        setRecording(rec);

        // Populate Form Fields
        setTitle(rec.title || '');
        setDescription(rec.description || '');
        setSelectedBatch(String(rec.batch_id || (bList[0] ? bList[0].batch_id : '')));
        setVisibility(rec.visibility === 'VISIBLE');
        setVersion(rec.version || 1);
        setFileUrl(rec.file_url || '');
        setThumbnailUrl(rec.thumbnail_url || '');
        if (rec.deadline_at) {
          setDeadlineDate(new Date(rec.deadline_at).toISOString().split('T')[0]);
        }

        const courseIdToUse = rec.course_id || (cList[0] ? cList[0].course_id : 1);
        setSelectedCourse(String(courseIdToUse));

        const mList = await fetchModulesApi(courseIdToUse);
        setModules(mList);
        setSelectedModule(String(rec.module_id || (mList[0] ? mList[0].module_id : '')));
      } catch (err) {
        console.error('Failed to load recording for edit:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [materialId]);

  // Handle course change to reload modules
  const handleCourseChange = async (cId: string) => {
    setSelectedCourse(cId);
    const mList = await fetchModulesApi(cId);
    setModules(mList);
    if (mList.length > 0) {
      setSelectedModule(String(mList[0].module_id));
    }
  };

  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  // Submit Handler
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

    try {
      await updateRecordingApi(materialId, {
        title: title.trim(),
        description: description.trim(),
        batch_id: Number(selectedBatch),
        module_id: Number(selectedModule),
        visibility: visibility ? 'VISIBLE' : 'HIDDEN',
        deadline_at: deadlineDate || null,
        version: version,
        file_url: fileUrl,
        thumbnail_url: thumbnailUrl,
      });

      setMessage({ type: 'success', text: 'Recording updated successfully!' });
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

  // Version Restore Handler
  const handleRestoreVersion = (verNum: number) => {
    setVersion(verNum);
    setMessage({
      type: 'success',
      text: `Restored draft to version ${verNum}.0. Click 'Save Changes' to apply.`,
    });
  };

  if (loading) {
    return (
      <div className="flex-1 p-lg flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center gap-2 text-secondary font-body-md">
          <span className="material-symbols-outlined animate-spin text-[24px]">progress_activity</span>
          <span>Loading recording details...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background text-on-surface font-body-md flex flex-col flex-1 min-h-screen">
      {/* TopNavBar */}
      <header className="h-16 flex justify-between items-center px-lg w-full bg-surface-container-lowest border-b border-outline-variant z-10 shrink-0">
        <div className="flex items-center gap-2 text-on-surface-variant font-label-md text-label-md">
          <Link href="/admin/recordings" className="hover:text-primary transition-colors">
            Recordings
          </Link>
          <span className="material-symbols-outlined text-[16px] text-outline-variant">chevron_right</span>
          <span className="text-primary font-bold">Edit Recording</span>
        </div>
        <div className="flex items-center gap-4">
          <button className="text-on-surface-variant hover:bg-surface-container-low rounded-full p-2 transition-all duration-200 ease-in-out">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <div className="w-8 h-8 rounded-full bg-surface-variant overflow-hidden border border-outline-variant">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCiDheA1bUFpSv6pzYV68yCyTnTnilHn47iRdV58iU0qF_431REsVVcG70xfa5pl16V2Ud2rrn8CxPt4TERdXM1l6TmTMmV6RTVBcVR8eHhCE3rTgHSspMK4ql8G9KbjBIqkq1aZQqokr1bT9gm9zy_JfSOewOkqIjKY9VUpFMwIzKN0YTGhxXOui5G1zSZa4DyO3DLi-9RkipKwBajYOfO7us9aGpOkk-sxQ7cffQqVRMV_jXSx3Al"
              alt="Admin Avatar"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </header>

      {/* Page Content */}
      <main className="flex-1 overflow-y-auto bg-surface-container p-lg lg:p-xl">
        <div className="max-w-[960px] mx-auto">
          {/* Page Header */}
          <div className="mb-xl">
            <div className="flex items-center gap-2 text-on-surface-variant font-label-sm text-label-sm uppercase mb-2">
              <span>Recordings</span>
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              <span className="text-primary">Edit Recording</span>
            </div>
            <h2 className="font-headline-md text-headline-md text-on-surface">
              Edit Recording — {title || 'Hypertension Management Guidelines 2024'}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
              Last updated 2 days ago by {recording?.uploaded_by_name || 'Dr. Sarah Jenkins'}
            </p>
          </div>

          {/* Feedback Banner */}
          {message && (
            <div
              className={`mb-lg p-md rounded-lg flex items-center gap-sm font-body-sm ${
                message.type === 'success'
                  ? 'bg-primary-container/10 border border-primary-container/30 text-primary'
                  : 'bg-error-container/30 border border-error/30 text-error'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {message.type === 'success' ? 'check_circle' : 'error'}
              </span>
              <span>{message.text}</span>
            </div>
          )}

          <form onSubmit={handleSaveChanges}>
            {/* Bento Grid Layout for Form */}
            <div className="grid grid-cols-12 gap-lg mb-2xl">
              {/* Left Column: Core Metadata */}
              <div className="col-span-12 lg:col-span-8 flex flex-col gap-lg">
                {/* Metadata Card */}
                <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg shadow-xs">
                  <h3 className="font-headline-sm text-headline-sm mb-md text-on-surface">Recording Details</h3>
                  <div className="space-y-4">
                    {/* Title */}
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 uppercase">
                        Title
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full border border-outline-variant rounded px-3 py-2 font-body-md text-body-md focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container/20 transition-shadow bg-surface-container-lowest text-on-surface"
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
                      <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 uppercase">
                        Description
                      </label>
                      <textarea
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full border border-outline-variant rounded px-3 py-2 font-body-md text-body-md focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container/20 transition-shadow bg-surface-container-lowest text-on-surface"
                      />
                    </div>
                  </div>
                </div>

                {/* Video Management Card */}
                <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg shadow-xs">
                  <h3 className="font-headline-sm text-headline-sm mb-md text-on-surface">Current Video</h3>
                  <div className="flex flex-col sm:flex-row gap-lg items-start">
                    <div className="w-full sm:w-64 aspect-video bg-surface-variant rounded border border-outline-variant relative overflow-hidden group cursor-pointer">
                      <img
                        src={
                          thumbnailUrl ||
                          'https://lh3.googleusercontent.com/aida-public/AB6AXuCrxSxnL3XMgIHWNat2_sKbbfL94Y29YYaGTirgdzgzLOqK1-U_IEQtp_whEq5ARAXpRc0SsPOu41Mu5PPdEcVwW4LDXuKAer0rw_M51wjo6ZLVcaqMs0hF-_wWFWuOQLdckWk0BckXZxHdOZoqdUKW_6vqyi3vPyIlFmgSL5C8pLsWqS2tceD7FHmn-fusDphc4n9ZxUhkU6MJ9r8-RkS7G6iNSbPp7UgPo_zJucIlptgDrhWcf-1K'
                        }
                        alt="Current Video Thumbnail"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-on-surface/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="material-symbols-outlined text-on-primary text-[48px]">
                          play_circle
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 flex-1">
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        File: {fileUrl.split('/').pop() || 'hypertension_2024_final_v2.mp4'}
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        Duration: {recording?.duration_label || '45:22'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const newUrl = prompt('Enter replacement video URL:', fileUrl);
                          if (newUrl) setFileUrl(newUrl);
                        }}
                        className="mt-4 self-start px-4 py-2 border border-outline-variant rounded font-label-md text-label-md text-on-surface hover:bg-surface-container-low transition-colors"
                      >
                        Replace Video
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Settings & History */}
              <div className="col-span-12 lg:col-span-4 flex flex-col gap-lg">
                {/* Controls Card */}
                <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg shadow-xs">
                  <h3 className="font-headline-sm text-headline-sm mb-md text-on-surface">Settings</h3>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="block font-label-md text-label-md text-on-surface">Visibility</label>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">Available to students</p>
                      </div>
                      {/* Custom Toggle */}
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={visibility}
                          onChange={(e) => setVisibility(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-outline-variant after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-container"></div>
                      </label>
                    </div>
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 uppercase">
                        Access Deadline
                      </label>
                      <input
                        type="date"
                        value={deadlineDate}
                        onChange={(e) => setDeadlineDate(e.target.value)}
                        className="w-full border border-outline-variant rounded px-3 py-2 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container/20 bg-surface-container-lowest"
                      />
                    </div>
                  </div>
                </div>

                {/* Version History Card */}
                <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg shadow-xs">
                  <h3 className="font-headline-sm text-headline-sm mb-md text-on-surface">Version History</h3>
                  <ul className="space-y-3">
                    <li className="flex items-center justify-between py-2 border-b border-surface-container last:border-0">
                      <span className="font-body-sm text-body-sm text-on-surface">
                        v2.0 - Oct 10, 2023{' '}
                        <span className="text-primary-container font-label-sm ml-1">(Current)</span>
                      </span>
                    </li>
                    <li className="flex items-center justify-between py-2 border-b border-surface-container last:border-0">
                      <span className="font-body-sm text-body-sm text-on-surface-variant">v1.1 - Sep 28, 2023</span>
                      <button
                        type="button"
                        onClick={() => handleRestoreVersion(1)}
                        className="font-label-sm text-label-sm text-primary hover:underline"
                      >
                        Restore
                      </button>
                    </li>
                    <li className="flex items-center justify-between py-2 border-b border-surface-container last:border-0">
                      <span className="font-body-sm text-body-sm text-on-surface-variant">v1.0 - Sep 15, 2023</span>
                      <button
                        type="button"
                        onClick={() => handleRestoreVersion(1)}
                        className="font-label-sm text-label-sm text-primary hover:underline"
                      >
                        Restore
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end gap-4 border-t border-outline-variant pt-lg mt-xl pb-3xl">
              <button
                type="button"
                onClick={() => router.push('/admin/recordings')}
                className="px-6 py-2 border border-outline-variant rounded font-label-md text-label-md text-on-surface hover:bg-surface-container-low transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2 bg-primary-container text-on-primary rounded font-label-md text-label-md hover:bg-primary transition-colors flex items-center gap-2"
              >
                {isSaving && <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </main>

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
