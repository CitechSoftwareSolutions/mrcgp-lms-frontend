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
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string>('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');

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

  // Handle Video File Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      // Create local object URL for preview/upload simulation
      const objUrl = URL.createObjectURL(file);
      setUploadedFileUrl(objUrl);
      simulateFileUpload(file);
    }
  };

  // Handle Thumbnail File Selection
  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const imgUrl = URL.createObjectURL(file);
      setThumbnailUrl(imgUrl);
    }
  };

  // Format file size helper
  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Simulate file upload progress
  const simulateFileUpload = (_file: File) => {
    setIsUploading(true);
    setUploadProgress(0);

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsUploading(false);
          return 100;
        }
        return prev + 15;
      });
    }, 150);
  };

  // Cancel file upload
  const handleCancelFileUpload = () => {
    setSelectedFile(null);
    setIsUploading(false);
    setUploadProgress(0);
    setUploadedFileUrl('');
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
    if (!uploadedFileUrl && !selectedFile) {
      setErrorMessage('Please select or provide a video file.');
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
        file_url: uploadedFileUrl || (selectedFile ? URL.createObjectURL(selectedFile) : ''),
        thumbnail_url: thumbnailUrl || '',
        duration_secs: 4500, // default 1h 15m
        visibility: visibility ? 'VISIBLE' : 'HIDDEN',
        deadline_at: deadlineDate || null,
      });

      setShowToast(true);
      setTimeout(() => {
        setShowToast(false);
        router.push('/admin/recordings');
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload recording';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toast Notification */}
      <div
        id="toast"
        className={`fixed top-6 right-6 z-50 transform transition-all duration-300 ${
          showToast ? 'translate-y-0 opacity-100' : 'translate-y-[-100%] opacity-0 pointer-events-none'
        }`}
      >
        <div className="bg-white border border-emerald-200 rounded-lg p-4 flex items-center gap-3 shadow-lg">
          <span className="material-symbols-outlined text-emerald-600">check_circle</span>
          <div className="flex flex-col">
            <span className="font-semibold text-slate-800 text-sm">Success</span>
            <span className="text-xs text-slate-500">Recording uploaded successfully</span>
          </div>
          <button
            onClick={() => setShowToast(false)}
            className="ml-3 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      </div>

      {/* Page Header & Breadcrumbs */}
      <div className="flex flex-col gap-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
          <Link href="/admin/recordings" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            Recordings
          </Link>
          <span className="material-symbols-outlined text-[14px] text-slate-400">chevron_right</span>
          <span className="text-slate-900 font-semibold">Upload New</span>
        </nav>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Upload New Recording</h1>
        <p className="text-xs text-slate-500">
          Add a new clinical lecture or procedural video to the course library.
        </p>
      </div>

      {/* Main Workspace Form */}
      <form
        onSubmit={handleSubmit}
        className="w-full bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col"
      >
        {/* Form Error Banner */}
        {errorMessage && (
          <div className="mx-6 mt-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-sm font-medium">
            <span className="material-symbols-outlined text-[20px]">error</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left Column (Metadata) */}
          <div className="md:col-span-7 flex flex-col gap-5">
            {/* Title Field */}
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-xs text-slate-700 uppercase" htmlFor="recording-title">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                id="recording-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Hypertension Management Lecture"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Grid for Dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-xs text-slate-700 uppercase" htmlFor="recording-desc">
                Description
              </label>
              <textarea
                id="recording-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide a brief overview of the topics covered in this recording..."
                className="w-full p-3 rounded-lg border border-slate-200 bg-white text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all resize-y placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Right Column (Media & Settings) */}
          <div className="md:col-span-5 flex flex-col gap-5 border-t md:border-t-0 md:border-l border-slate-200 pt-6 md:pt-0 md:pl-6">
            {/* File Upload Zone */}
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-xs text-slate-700 uppercase">
                Video File <span className="text-red-500">*</span>
              </label>
              <input
                type="file"
                ref={fileInputRef}
                accept="video/mp4,video/mov,video/webm,video/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center text-center bg-slate-50 hover:bg-emerald-50/40 hover:border-emerald-500 transition-colors cursor-pointer group"
              >
                <div className="w-11 h-11 rounded-full bg-white shadow-xs border border-slate-200 group-hover:border-emerald-300 flex items-center justify-center mb-2 transition-colors">
                  <span className="material-symbols-outlined text-slate-500 group-hover:text-emerald-600 text-[24px]">
                    cloud_upload
                  </span>
                </div>
                <span className="text-xs font-semibold text-emerald-700 mb-0.5">Click to browse video file</span>
                <span className="text-[11px] text-slate-500">or drag and drop here</span>
                <span className="text-[10px] text-slate-400 mt-1.5">MP4, MOV, WEBM (Max 2GB)</span>
              </div>

              {/* Or Direct URL Input */}
              <div className="mt-2">
                <input
                  type="text"
                  value={uploadedFileUrl}
                  onChange={(e) => setUploadedFileUrl(e.target.value)}
                  placeholder="Or enter direct video stream / MP4 URL"
                  className="w-full h-8 px-2.5 text-xs rounded border border-slate-200 bg-white text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            {/* Active Upload State */}
            {(selectedFile || isUploading) && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="material-symbols-outlined text-slate-500 text-[20px]">movie</span>
                    <span className="text-xs font-medium text-slate-800 truncate max-w-[180px]">
                      {selectedFile ? selectedFile.name : 'Selected Video'}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-600">
                    {isUploading ? `${uploadProgress}%` : '100%'}
                  </span>
                </div>
                {/* Progress Bar */}
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                    style={{ width: `${isUploading ? uploadProgress : 100}%` }}
                  ></div>
                </div>
                <div className="flex justify-between items-center text-[11px] text-slate-500">
                  <span>
                    {selectedFile
                      ? `${formatFileSize((selectedFile.size * uploadProgress) / 100)} of ${formatFileSize(selectedFile.size)}`
                      : 'File loaded'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelFileUpload}
                    className="text-red-600 hover:text-red-700 font-medium transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}

            {/* Thumbnail Preview & Selector */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="font-semibold text-xs text-slate-700 uppercase">Video Thumbnail</label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={thumbnailInputRef}
                    accept="image/*"
                    onChange={handleThumbnailChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => thumbnailInputRef.current?.click()}
                    className="text-xs text-emerald-700 hover:underline font-medium"
                  >
                    Upload Image
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => {
                      const newUrl = prompt('Enter thumbnail image URL:', thumbnailUrl);
                      if (newUrl !== null) setThumbnailUrl(newUrl);
                    }}
                    className="text-xs text-slate-600 hover:underline font-medium"
                  >
                    URL
                  </button>
                </div>
              </div>

              {thumbnailUrl ? (
                <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 relative group bg-black">
                  <img
                    src={thumbnailUrl}
                    alt="Video Thumbnail Preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setThumbnailUrl('')}
                      className="px-2.5 py-1 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => thumbnailInputRef.current?.click()}
                  className="w-full aspect-video rounded-lg border border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[28px] mb-1 text-slate-400">image</span>
                  <span className="text-xs font-medium">No thumbnail set (optional)</span>
                  <span className="text-[10px] text-slate-400">Click to upload thumbnail</span>
                </div>
              )}
            </div>

            {/* Settings (Visibility & Access Deadline) */}
            <div className="flex flex-col gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
              {/* Visibility Toggle */}
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-slate-800 uppercase">Visibility</span>
                  <span className="text-[11px] text-slate-500">Make accessible to enrolled students</span>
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

              <hr className="border-slate-200" />

              {/* Date Picker */}
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-xs text-slate-700 uppercase" htmlFor="deadline-date">
                  Access Deadline
                </label>
                <input
                  id="deadline-date"
                  type="date"
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all"
                />
                <span className="text-[11px] text-slate-400">Leave empty for indefinite access.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Form Actions (Footer) */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3 items-center">
          <button
            type="button"
            onClick={() => router.push('/admin/recordings')}
            className="h-9 px-4 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-white transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-9 px-5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-xs flex items-center gap-2 disabled:opacity-50"
          >
            {isSubmitting && <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>}
            Upload Recording
          </button>
        </div>
      </form>
    </div>
  );
}
