'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  createRecordingApi,
  fetchCoursesApi,
  fetchBatchesApi,
  fetchModulesApi,
  CourseOption,
  BatchOption,
  ModuleOption,
} from '@/lib/recordings-api';
import CustomSelect from '@/components/common/CustomSelect';

export default function UploadRecordingPage() {
  const router = useRouter();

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
  const [visibility, setVisibility] = useState<boolean>(true); // true = VISIBLE, false = HIDDEN
  const [deadlineDate, setDeadlineDate] = useState('');

  // File Upload State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string>(
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
  );
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(
    'https://lh3.googleusercontent.com/aida-public/AB6AXuA_3XrlkiiwhS0CHMNMHwiBJo0-Sbnkf3lZnAUL2CMDDc8OjDOVrglIZYgrYqYn84emnMSHY-BtZZ2675CaIQLKNGLn5Wu-qETEPFsjWoaPFyQqo_EcZbEGk8OP1aR2UP7-TND6R3xjqVEBgVsn78Arv3ZMnEDLBXvvhFWL9LXOf3qOlGVexSDsJBJGxIHqNg9qUrt0hhhWk4Z6X9Tyv_zXdiTKQDFuDBkT61grNc6IMnVkEBcYwiUB'
  );

  // UI Toast & Submission State
  const [showToast, setShowToast] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Load initial dropdown options
  useEffect(() => {
    async function initData() {
      const [cList, bList] = await Promise.all([fetchCoursesApi(), fetchBatchesApi()]);
      setCourses(cList);
      setBatches(bList);
      if (cList.length > 0) {
        setSelectedCourse(String(cList[0].course_id));
      }
      if (bList.length > 0) {
        setSelectedBatch(String(bList[0].batch_id));
      }
    }
    initData();
  }, []);

  // Fetch modules when course changes
  useEffect(() => {
    if (selectedCourse) {
      fetchModulesApi(selectedCourse).then((mList) => {
        setModules(mList);
        if (mList.length > 0) {
          setSelectedModule(String(mList[0].module_id));
        }
      });
    }
  }, [selectedCourse]);

  // Handle File Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      simulateFileUpload(file);
    }
  };

  // Simulate file upload progress
  const simulateFileUpload = (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsUploading(false);
          return 100;
        }
        return prev + 12;
      });
    }, 200);
  };

  // Cancel file upload
  const handleCancelFileUpload = () => {
    setSelectedFile(null);
    setIsUploading(false);
    setUploadProgress(0);
  };

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!title.trim()) {
      setErrorMessage('Please enter a recording title.');
      return;
    }
    if (!selectedBatch) {
      setErrorMessage('Please select a batch.');
      return;
    }
    if (!selectedModule) {
      setErrorMessage('Please select a module.');
      return;
    }

    setIsSubmitting(true);

    try {
      await createRecordingApi({
        title: title.trim(),
        course_id: selectedCourse ? Number(selectedCourse) : null,
        batch_id: Number(selectedBatch),
        module_id: Number(selectedModule),
        description: description.trim(),
        file_url: uploadedFileUrl,
        thumbnail_url: thumbnailUrl,
        duration_secs: 4500, // default 1h 15m
        visibility: visibility ? 'VISIBLE' : 'HIDDEN',
        deadline_at: deadlineDate || null,
      });

      setShowToast(true);
      setTimeout(() => {
        setShowToast(false);
        router.push('/admin/recordings');
      }, 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload recording';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-background text-on-surface flex flex-col min-h-screen">
      {/* Toast Notification */}
      <div
        id="toast"
        className={`fixed top-lg right-lg z-50 transform transition-all duration-300 ${
          showToast ? 'translate-y-0 opacity-100' : 'translate-y-[-100%] opacity-0 pointer-events-none'
        }`}
      >
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex items-center gap-sm shadow-[0_4px_12px_rgba(0,0,0,0.05)]">
          <span className="material-symbols-outlined filled text-primary-container">check_circle</span>
          <div className="flex flex-col">
            <span className="font-label-md text-label-md text-on-surface">Success</span>
            <span className="font-body-sm text-body-sm text-secondary">Recording uploaded successfully</span>
          </div>
          <button
            onClick={() => setShowToast(false)}
            className="ml-sm text-tertiary hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      </div>

      {/* TopNavBar Shell */}
      <header className="flex items-center justify-between h-16 px-lg sticky top-0 z-40 bg-surface-container-lowest border-b border-outline-variant">
        <div className="flex items-center gap-md">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center text-secondary font-label-md text-label-md">
            <Link href="/admin/recordings" className="hover:text-primary transition-colors">
              Recordings
            </Link>
            <span className="material-symbols-outlined text-[18px] mx-1 text-outline-variant">chevron_right</span>
            <span className="text-primary font-bold">Upload New</span>
          </nav>
        </div>
        <div className="flex items-center gap-md">
          <button className="w-10 h-10 rounded-full flex items-center justify-center text-secondary hover:text-primary hover:bg-surface-container-low transition-colors duration-200">
            <span className="material-symbols-outlined">notifications</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 p-lg lg:p-2xl flex justify-center overflow-y-auto">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-4xl bg-surface-container-lowest border border-outline-variant rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.02)] overflow-hidden flex flex-col my-auto"
        >
          {/* Form Header */}
          <div className="px-xl py-lg border-b border-outline-variant bg-surface">
            <h2 className="font-headline-md text-headline-md text-on-surface">Upload New Recording</h2>
            <p className="font-body-sm text-body-sm text-secondary mt-1">
              Add a new clinical lecture or procedural video to the course library.
            </p>
          </div>

          {/* Form Error Banner */}
          {errorMessage && (
            <div className="mx-xl mt-lg p-md bg-error-container/30 border border-error/30 rounded-lg flex items-center gap-sm text-error font-body-sm">
              <span className="material-symbols-outlined text-[20px]">error</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form Body */}
          <div className="p-xl grid grid-cols-1 md:grid-cols-12 gap-xl">
            {/* Left Column (Metadata) */}
            <div className="md:col-span-7 flex flex-col gap-lg">
              {/* Title Field */}
              <div className="flex flex-col gap-sm">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="recording-title">
                  Title <span className="text-error">*</span>
                </label>
                <input
                  id="recording-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Hypertension Management Lecture"
                  className="w-full h-10 px-md rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all placeholder:text-tertiary-container"
                />
              </div>

              {/* Grid for Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                {/* Course Dropdown */}
                <CustomSelect
                  id="course-select"
                  label="Course"
                  required={true}
                  icon="school"
                  value={selectedCourse}
                  onChange={(val) => setSelectedCourse(val)}
                  placeholder="Select Course"
                  options={courses.map((c) => ({
                    value: c.course_id,
                    label: c.course_name,
                    icon: 'school',
                  }))}
                />

                {/* Batch Dropdown */}
                <CustomSelect
                  id="batch-select"
                  label="Batch"
                  required={true}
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

              {/* Module Dropdown */}
              <CustomSelect
                id="module-select"
                label="Module"
                required={true}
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

              {/* Description Field */}
              <div className="flex flex-col gap-sm">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="recording-desc">
                  Description
                </label>
                <textarea
                  id="recording-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide a brief overview of the topics covered in this recording..."
                  className="w-full p-md rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-y placeholder:text-tertiary-container"
                />
              </div>
            </div>

            {/* Right Column (Media & Settings) */}
            <div className="md:col-span-5 flex flex-col gap-lg border-t md:border-t-0 md:border-l border-outline-variant pt-lg md:pt-0 md:pl-xl">
              {/* File Upload Zone */}
              <div className="flex flex-col gap-sm">
                <label className="font-label-md text-label-md text-on-surface">
                  Video File <span className="text-error">*</span>
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="video/mp4,video/mov,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-outline-variant rounded-xl p-xl flex flex-col items-center justify-center text-center bg-surface hover:bg-surface-container-low hover:border-primary transition-colors cursor-pointer group"
                >
                  <div className="w-12 h-12 rounded-full bg-surface-container-high group-hover:bg-primary-container/10 flex items-center justify-center mb-md transition-colors">
                    <span className="material-symbols-outlined text-secondary group-hover:text-primary text-[28px]">
                      cloud_upload
                    </span>
                  </div>
                  <span className="font-label-md text-label-md text-primary mb-1">Click to browse</span>
                  <span className="font-body-sm text-body-sm text-secondary">or drag and drop here</span>
                  <span className="font-body-sm text-[11px] text-tertiary mt-2">MP4, MOV (Max 2GB)</span>
                </div>
              </div>

              {/* Active Upload State (Simulated or Real File) */}
              {(selectedFile || isUploading) && (
                <div className="bg-surface border border-outline-variant rounded-lg p-md flex flex-col gap-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-sm overflow-hidden">
                      <span className="material-symbols-outlined text-tertiary">movie</span>
                      <span className="font-body-sm text-body-sm text-on-surface truncate max-w-[180px]">
                        {selectedFile ? selectedFile.name : 'Lecture_Video_Final.mp4'}
                      </span>
                    </div>
                    <span className="font-label-sm text-label-sm text-secondary">
                      {isUploading ? `${uploadProgress}%` : '100%'}
                    </span>
                  </div>
                  {/* Progress Bar */}
                  <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-container rounded-full transition-all duration-300"
                      style={{ width: `${isUploading ? uploadProgress : 100}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="font-body-sm text-[11px] text-tertiary">
                      {selectedFile
                        ? `${Math.round((selectedFile.size / (1024 * 1024)) * (uploadProgress / 100))} MB of ${Math.round(
                            selectedFile.size / (1024 * 1024)
                          )} MB`
                        : '42 MB of 1.2 GB'}
                    </span>
                    <button
                      type="button"
                      onClick={handleCancelFileUpload}
                      className="text-error hover:text-on-error-container text-[11px] font-label-sm transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Thumbnail Preview */}
              <div className="flex flex-col gap-sm mt-sm">
                <div className="flex justify-between items-center">
                  <label className="font-label-md text-label-md text-on-surface">Auto-generated Thumbnail</label>
                  <button
                    type="button"
                    onClick={() => {
                      const newUrl = prompt('Enter custom thumbnail image URL:', thumbnailUrl);
                      if (newUrl) setThumbnailUrl(newUrl);
                    }}
                    className="font-label-sm text-[11px] text-primary hover:underline"
                  >
                    Change
                  </button>
                </div>
                <div className="w-full aspect-video rounded-lg overflow-hidden border border-outline-variant relative group">
                  <img
                    src={thumbnailUrl}
                    alt="Video Thumbnail"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-[32px]">play_circle</span>
                  </div>
                </div>
              </div>

              {/* Settings (Visibility & Date) */}
              <div className="flex flex-col gap-md mt-sm bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
                {/* Visibility Toggle */}
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="font-label-md text-label-md text-on-surface">Visibility</span>
                    <span className="font-body-sm text-[11px] text-tertiary">Available to students?</span>
                  </div>
                  {/* Toggle Switch */}
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibility}
                      onChange={(e) => setVisibility(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-surface-container-highest peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-outline-variant after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-container"></div>
                  </label>
                </div>
                <hr className="border-outline-variant" />

                {/* Date Picker */}
                <div className="flex flex-col gap-sm">
                  <label className="font-label-md text-label-md text-on-surface" htmlFor="deadline-date">
                    Access Deadline
                  </label>
                  <div className="relative">
                    <input
                      id="deadline-date"
                      type="date"
                      value={deadlineDate}
                      onChange={(e) => setDeadlineDate(e.target.value)}
                      className="w-full h-10 px-md appearance-none rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    />
                  </div>
                  <span className="font-body-sm text-[11px] text-tertiary">Leave blank for indefinite access.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Form Actions (Footer) */}
          <div className="px-xl py-lg border-t border-outline-variant bg-surface-container-lowest flex justify-end gap-md items-center">
            <button
              type="button"
              onClick={() => router.push('/admin/recordings')}
              className="h-10 px-lg rounded-lg border border-outline-variant text-secondary font-label-md text-label-md hover:bg-surface hover:text-on-surface transition-colors focus:outline-none focus:ring-2 focus:ring-outline-variant"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-lg rounded-lg bg-primary-container text-white font-label-md text-label-md hover:bg-primary transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.05)] focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 flex items-center gap-2"
            >
              {isSubmitting && <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>}
              Upload Recording
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
