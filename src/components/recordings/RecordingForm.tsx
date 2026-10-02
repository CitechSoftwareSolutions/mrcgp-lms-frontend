'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, CheckCircleIcon, RefreshCwIcon } from '@/components/ui/Icons';
import {
  UploadCloud,
  Film,
  FileVideo,
  X,
  Cloud,
  Clock,
  HardDrive,
  Check,
} from 'lucide-react';
import { fetchCourseOptions, type RecordingItem, type RecordingPayload } from '@/lib/recordings-api';
import { getBatches } from '@/services/batch.service';
import { getModulesByCourseId } from '@/services/course.service';
import { fetchVimeoDetails, formatDuration, parseVimeoVideoId } from '@/lib/vimeo';
import { useSystemDateFormat } from '@/lib/date-utils';
import { useKeyedLoad } from './useKeyedLoad';
import { VimeoPreview } from './VimeoPreview';

const MAX_VIDEO_SIZE_MB = 250;
const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

const TEXTAREA_CLASSES =
  'w-full text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 rounded-lg px-3 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-y placeholder:text-slate-400 dark:placeholder:text-slate-500';

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-5">
      <h2 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h2>
      {description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface RecordingFormProps {
  mode: 'create' | 'edit';
  /** The recording being edited (edit mode) */
  recording?: RecordingItem;
  isSubmitting: boolean;
  /** An error from saving, shown at the top of the form */
  submitError?: string | null;
  onSubmit: (payload: RecordingPayload) => void;
  onCancel: () => void;
}

export function RecordingForm({ mode, recording, isSubmitting, submitError, onSubmit, onCancel }: RecordingFormProps) {
  const isEdit = mode === 'edit';
  const { formatDate } = useSystemDateFormat();

  const [title, setTitle] = useState(recording?.title ?? '');
  const [description, setDescription] = useState(recording?.description ?? '');
  const [courseId, setCourseId] = useState(recording ? String(recording.course_id) : '');
  const [batchId, setBatchId] = useState(recording ? String(recording.batch_id) : '');
  const [moduleId, setModuleId] = useState(recording ? String(recording.module_id) : '');

  // Video source: 'upload' (direct drag-and-drop to Cloudflare R2) or 'vimeo' (Vimeo URL)
  const initialSource = recording?.vimeo_video_id ? 'vimeo' : 'upload';
  const [videoSourceType, setVideoSourceType] = useState<'upload' | 'vimeo'>(initialSource);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [fileDurationSecs, setFileDurationSecs] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [vimeoLink, setVimeoLink] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState(recording?.thumbnail_url ?? '');
  const [thumbnailTouched, setThumbnailTouched] = useState(false);
  const [durationFor, setDurationFor] = useState<{ id: string; secs: number | null } | null>(null);
  const [visible, setVisible] = useState(recording ? recording.visibility === 'VISIBLE' : true);
  const [deadline, setDeadline] = useState(recording?.deadline_at ? recording.deadline_at.split('T')[0] : '');
  const [error, setError] = useState<string | null>(null);

  // Manage object URL for dropped/selected file preview
  useEffect(() => {
    if (!selectedFile) {
      setFilePreviewUrl(null);
      setFileDurationSecs(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setFilePreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedFile]);

  // Everything the dropdowns offer comes from the database; batches and modules follow the chosen course
  const courses = useKeyedLoad('courses', fetchCourseOptions);
  const batches = useKeyedLoad(courseId ? `batches:${courseId}` : null, () => getBatches({ courseId }));
  const modules = useKeyedLoad(courseId ? `modules:${courseId}` : null, () => getModulesByCourseId(Number(courseId)));

  const vimeoId = parseVimeoVideoId(vimeoLink);
  const vimeoDetails = useKeyedLoad(vimeoId ? `vimeo:${vimeoId}` : null, () => fetchVimeoDetails(vimeoId as string));
  const details = vimeoId ? vimeoDetails.value : null;

  // A thumbnail typed by hand wins; otherwise the one Vimeo publishes for a newly pasted video; otherwise the saved one
  const shownThumbnail = thumbnailTouched ? thumbnailUrl : details?.thumbnailUrl ?? thumbnailUrl;
  // undefined = still being read; null = Vimeo would not say
  const detectedDuration = vimeoId && durationFor?.id === vimeoId ? durationFor.secs : undefined;

  const batchOptions = batches.value ?? [];
  const moduleOptions = modules.value ?? [];

  const handleCourseChange = (value: string) => {
    setCourseId(value);
    setBatchId('');
    setModuleId('');
  };

  const handleProcessFile = (file: File) => {
    setError(null);
    if (!file.type.startsWith('video/') && !/\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(file.name)) {
      setError('Please select a valid video file (MP4, WebM, MOV, MKV).');
      return;
    }

    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      setError(
        `Video file size (${formatBytes(file.size)}) exceeds the ${MAX_VIDEO_SIZE_MB}MB limit. Each video must be ${MAX_VIDEO_SIZE_MB}MB or less.`
      );
      return;
    }

    setSelectedFile(file);
    if (!title.trim()) {
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
      setTitle(baseName.charAt(0).toUpperCase() + baseName.slice(1));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleProcessFile(e.target.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) return setError('Please enter a recording title.');
    if (!courseId) return setError('Please select a course.');
    if (!batchId || !batchOptions.some((b) => String(b.batchId) === batchId)) return setError('Please select a batch.');
    if (!moduleId || !moduleOptions.some((m) => String(m.moduleId) === moduleId)) return setError('Please select a module.');

    if (videoSourceType === 'upload') {
      if (!isEdit && !selectedFile) {
        return setError(`Please drag and drop or select a video file (${MAX_VIDEO_SIZE_MB}MB or less).`);
      }
    } else {
      if (!isEdit && !vimeoLink.trim()) {
        return setError("Please paste the recording's Vimeo link.");
      }
      if (vimeoLink.trim() && !vimeoId) {
        return setError('That is not a valid Vimeo link. Paste the video link from Vimeo, e.g. https://vimeo.com/123456789');
      }
    }

    const payload: RecordingPayload = {
      title: title.trim(),
      description: description.trim(),
      batch_id: Number(batchId),
      module_id: Number(moduleId),
      thumbnail_url: shownThumbnail.trim() || null,
      visibility: visible ? 'VISIBLE' : 'HIDDEN',
      deadline_at: deadline || null,
    };

    if (videoSourceType === 'upload') {
      if (selectedFile) {
        payload.file = selectedFile;
        payload.duration_secs = fileDurationSecs ?? null;
      }
    } else {
      if (vimeoId) {
        payload.vimeo_video_id = vimeoId;
        payload.duration_secs = detectedDuration ?? null;
      }
    }

    onSubmit(payload);
  };

  const bannerMessage = error ?? submitError ?? null;
  const currentVideoId = recording?.vimeo_video_id ?? null;
  const currentFileUrl = recording?.file_url ?? null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {bannerMessage && (
        <div
          className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300"
          role="alert"
        >
          <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{bannerMessage}</span>
        </div>
      )}

      {courses.error && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-300">
          <AlertCircleIcon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Could not load the courses</span>
            <span>{courses.error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={courses.reload}
            leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
            className="cursor-pointer"
          >
            Retry
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: what the recording is and where it belongs */}
        <div className="lg:col-span-7 space-y-6">
          <Card title="Recording details" description="Students find the recording under this course, batch and module.">
            <div>
              <Input
                label="Title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Hypertension Management Lecture"
              />
              {details?.title && !title.trim() && (
                <button
                  type="button"
                  onClick={() => setTitle(details.title as string)}
                  className="mt-1.5 text-xs font-medium text-primary dark:text-emerald-400 hover:underline cursor-pointer text-left"
                >
                  Use the title from Vimeo: &ldquo;{details.title}&rdquo;
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Course"
                required
                value={courseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                disabled={courses.loading}
                placeholder={courses.loading ? 'Loading courses...' : 'Select a course'}
                options={(courses.value ?? []).map((c) => ({ value: String(c.courseId), label: c.courseName }))}
                helperText={
                  !courses.loading && !courses.error && (courses.value ?? []).length === 0
                    ? 'No courses yet. Create a course first.'
                    : undefined
                }
              />
              <Select
                label="Batch"
                required
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                disabled={!courseId || batches.loading}
                placeholder={!courseId ? 'Select a course first' : batches.loading ? 'Loading batches...' : 'Select a batch'}
                options={batchOptions.map((b) => ({ value: String(b.batchId), label: b.batchName }))}
                error={batches.error ?? undefined}
                helperText={
                  courseId && !batches.loading && !batches.error && batchOptions.length === 0
                    ? 'This course has no batches yet.'
                    : undefined
                }
              />
            </div>

            <Select
              label="Module"
              required
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              disabled={!courseId || modules.loading}
              placeholder={!courseId ? 'Select a course first' : modules.loading ? 'Loading modules...' : 'Select a module'}
              options={moduleOptions.map((m) => ({ value: String(m.moduleId), label: m.moduleName }))}
              error={modules.error ?? undefined}
              helperText={
                courseId && !modules.loading && !modules.error && moduleOptions.length === 0
                  ? 'This course has no modules yet.'
                  : undefined
              }
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="recording-description" className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-tight">
                Description
              </label>
              <textarea
                id="recording-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A brief overview of the topics covered in this recording..."
                className={TEXTAREA_CLASSES}
              />
            </div>
          </Card>
        </div>

        {/* Right: the video, and who can see it */}
        <div className="lg:col-span-5 space-y-6">
          <Card
            title="Video"
            description={`Upload a video file directly to Cloudflare R2 (up to ${MAX_VIDEO_SIZE_MB}MB) or connect a Vimeo video.`}
          >
            {/* Method switch tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700/80">
              <button
                type="button"
                onClick={() => setVideoSourceType('upload')}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  videoSourceType === 'upload'
                    ? 'bg-white dark:bg-slate-900 text-primary dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Drag & Drop (R2)</span>
              </button>
              <button
                type="button"
                onClick={() => setVideoSourceType('vimeo')}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  videoSourceType === 'vimeo'
                    ? 'bg-white dark:bg-slate-900 text-primary dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Vimeo Link</span>
              </button>
            </div>

            {videoSourceType === 'upload' ? (
              <div className="space-y-3">
                {selectedFile ? (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <FileVideo className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate" title={selectedFile.name}>
                            {selectedFile.name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{formatBytes(selectedFile.size)}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                              <Cloud className="w-3 h-3" /> Ready for R2
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        title="Remove selected video"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {filePreviewUrl && (
                      <div className="space-y-1.5">
                        <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                          <video
                            src={filePreviewUrl}
                            controls
                            className="w-full h-full object-contain"
                            onLoadedMetadata={(e) => {
                              const d = Math.round(e.currentTarget.duration || 0);
                              if (d > 0) setFileDurationSecs(d);
                            }}
                          />
                        </div>
                        {fileDurationSecs && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              <span className="font-semibold text-slate-700 dark:text-slate-300">Length:</span>{' '}
                              {formatDuration(fileDurationSecs)}
                            </span>
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs text-primary dark:text-emerald-400 hover:underline cursor-pointer font-medium"
                      >
                        Choose a different video
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Drag and Drop Zone */}
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`relative border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all select-none ${
                        isDragging
                          ? 'border-primary dark:border-emerald-500 bg-primary/10 dark:bg-emerald-950/30 scale-[1.01]'
                          : 'border-slate-300 dark:border-slate-700 hover:border-primary/60 dark:hover:border-emerald-500/60 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-primary/5 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary dark:text-emerald-400 flex items-center justify-center mb-3">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Drag & drop your video here, or <span className="text-primary dark:text-emerald-400 underline">browse</span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        MP4, WebM, MOV, or MKV up to {MAX_VIDEO_SIZE_MB}MB
                      </p>
                      <div className="mt-3 flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2 py-0.5 rounded-full shadow-2xs">
                        <Cloud className="w-3 h-3 text-sky-500" />
                        <span>Saved to Cloudflare R2 Storage</span>
                      </div>
                    </div>

                    {isEdit && currentFileUrl && (
                      <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-slate-50/50 dark:bg-slate-800/20 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            Current Video (R2 Stored)
                          </span>
                          {recording?.file_size_bytes && (
                            <span className="text-[11px] text-slate-500">{formatBytes(recording.file_size_bytes)}</span>
                          )}
                        </div>
                        <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                          <video src={currentFileUrl} controls className="w-full h-full object-contain" />
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Leave empty to keep this video, or drop a new file above to replace it.
                        </p>
                      </div>
                    )}
                  </>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/x-matroska,.mp4,.mov,.webm,.mkv"
                  className="hidden"
                  onChange={handleFileInputChange}
                />
              </div>
            ) : (
              <div>
                <Input
                  label="Vimeo Link"
                  required={!isEdit}
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  value={vimeoLink}
                  onChange={(e) => setVimeoLink(e.target.value)}
                  placeholder="https://vimeo.com/123456789?share=copy"
                  error={
                    vimeoLink.trim() && !vimeoId
                      ? 'This is not a Vimeo video link. Paste the link from Vimeo, e.g. https://vimeo.com/123456789'
                      : undefined
                  }
                  helperText={
                    vimeoId
                      ? undefined
                      : isEdit
                      ? 'Leave empty to keep the current video. Paste a new link to replace it.'
                      : "Paste the video's Vimeo link. Only its ID is saved, and students watch it inside the LMS player."
                  }
                />
                {vimeoId && (
                  <p className="mt-1.5 text-xs text-primary dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircleIcon className="w-3.5 h-3.5" />
                    <span>
                      Video ID <span className="font-mono font-semibold">{vimeoId}</span> found. Only this ID is saved.
                    </span>
                  </p>
                )}

                {vimeoId ? (
                  <div className="mt-4 space-y-2">
                    <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                      <VimeoPreview videoId={vimeoId} onDuration={(secs) => setDurationFor({ id: vimeoId, secs })} />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {detectedDuration === undefined ? (
                        'Reading the length from Vimeo...'
                      ) : detectedDuration === null ? (
                        'Vimeo did not report the length, so it will show as unknown.'
                      ) : (
                        <>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">Length:</span>{' '}
                          {formatDuration(detectedDuration)}
                        </>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      If Vimeo says the video is private or cannot be embedded, students will not be able to play it either.
                      Allow embedding for this site in the video&apos;s privacy settings on Vimeo.
                    </p>
                  </div>
                ) : isEdit && currentVideoId ? (
                  <div className="mt-4 space-y-2">
                    <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                      <VimeoPreview videoId={currentVideoId} title={recording?.title} />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Current video:</span> Vimeo ID{' '}
                      <span className="font-mono">{currentVideoId}</span>
                      {' · '}
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Length:</span>{' '}
                      {formatDuration(recording?.duration_secs)}
                    </p>
                  </div>
                ) : null}
              </div>
            )}

            <div>
              <Input
                label="Thumbnail URL"
                type="text"
                inputMode="url"
                autoComplete="off"
                value={shownThumbnail}
                onChange={(e) => {
                  setThumbnailUrl(e.target.value);
                  setThumbnailTouched(true);
                }}
                placeholder="https://..."
                helperText="Optional thumbnail image. Automatically filled when pasting a Vimeo link."
              />
              {shownThumbnail.trim() && (
                <div className="mt-2 w-40 aspect-video rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shownThumbnail} alt="Thumbnail preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </Card>

          <Card title="Access">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Visible to students</div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Students of this batch can watch it while this is on.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="sr-only peer"
                  aria-label="Visible to students"
                />
                <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <Input
              label="Access Deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              helperText="Students can watch until the end of this day. Leave empty for no deadline."
            />
          </Card>

          {isEdit && recording && (
            <Card title="Version info">
              <dl className="text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Version</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">v{recording.version}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Uploaded by</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{recording.uploaded_by_name}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Uploaded at</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{formatDate(recording.uploaded_at)}</dd>
                </div>
              </dl>
            </Card>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting} className="cursor-pointer">
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isSubmitting} className="cursor-pointer">
          {isEdit ? 'Save Changes' : 'Add Recording'}
        </Button>
      </div>
    </form>
  );
}
