'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, CheckCircleIcon, DownloadIcon, EyeIcon, EyeOffIcon, RefreshCwIcon } from '@/components/ui/Icons';
import { UISelect } from '@/components/common/UISelect';
import { UIDatePicker } from '@/components/common/UIDatePicker';
import { FIELD_CLASS, FormSection, ToggleRow } from '@/components/common/FormSection';
import { fetchCourseOptions, type RecordingItem, type RecordingPayload } from '@/lib/recordings-api';
import { getBatches } from '@/services/batch.service';
import { getModulesByCourseId } from '@/services/course.service';
import { moduleHolds } from '@/types/course.types';
import { fetchVideoDetails, formatDuration } from '@/lib/vimeo';
import { readVideoLink } from '@/lib/video-links';
import { readFileDuration } from '@/lib/recording-upload';
import { useSystemDateFormat } from '@/lib/date-utils';
import { useKeyedLoad } from './useKeyedLoad';
import { VimeoPreview } from './VimeoPreview';
import { YouTubePreview } from './YouTubePreview';
import { RecordingPreview, SOURCE_LABEL } from './RecordingPreview';
import { VideoFileUpload, type VideoUpload } from './VideoFileUpload';
import { ModuleSelect } from '@/components/common/ModuleSelect';

const ZOOM_MEETING_MESSAGE =
  'This Zoom link opens a live class, not a recording. Save it under Batches, in "Live class link". For the recording, upload the video file.';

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
  // Optional: a recording can be added first and given its batch later
  const [batchId, setBatchId] = useState(recording?.batch_id ? String(recording.batch_id) : '');
  const [moduleId, setModuleId] = useState(recording ? String(recording.module_id) : '');
  const [videoFrom, setVideoFrom] = useState<'link' | 'file'>(recording?.source === 'FILE' ? 'file' : 'link');
  const [videoLink, setVideoLink] = useState('');
  const [upload, setUpload] = useState<VideoUpload | null>(null);
  const [allowDownload, setAllowDownload] = useState(recording?.allow_download ?? false);
  const [thumbnailUrl, setThumbnailUrl] = useState(recording?.thumbnail_url ?? '');
  const [thumbnailTouched, setThumbnailTouched] = useState(false);
  const [durationFor, setDurationFor] = useState<{ id: string; secs: number | null } | null>(null);
  const [visible, setVisible] = useState(recording ? recording.visibility === 'VISIBLE' : true);
  const [deadline, setDeadline] = useState(recording?.deadline_at ? recording.deadline_at.split('T')[0] : '');
  const [error, setError] = useState<string | null>(null);

  // Everything the dropdowns offer comes from the database; batches and modules follow the chosen course
  const courses = useKeyedLoad('courses', fetchCourseOptions);
  const batches = useKeyedLoad(courseId ? `batches:${courseId}` : null, () => getBatches({ courseId }));
  const modules = useKeyedLoad(courseId ? `modules:${courseId}` : null, () => getModulesByCourseId(Number(courseId)));

  const link = videoFrom === 'link' ? readVideoLink(videoLink) : null;
  const vimeoId = link?.kind === 'VIMEO' ? link.id : null;
  const youtubeId = link?.kind === 'YOUTUBE' ? link.id : null;
  /** The video a Vimeo or YouTube link names; these play inside the LMS */
  const embedId = vimeoId ?? youtubeId;
  const site = youtubeId ? 'YouTube' : 'Vimeo';
  const videoDetails = useKeyedLoad(embedId ? `${site}:${videoLink.trim()}` : null, () => fetchVideoDetails(videoLink));
  const details = embedId ? videoDetails.value : null;

  // The chosen file plays from this computer in the preview, and gives its length
  const uploadFile = videoFrom === 'file' ? upload?.file ?? null : null;
  const fileUrl = useMemo(() => (uploadFile ? URL.createObjectURL(uploadFile) : null), [uploadFile]);
  useEffect(() => {
    if (!fileUrl) return;
    let cancelled = false;
    void readFileDuration(fileUrl).then((secs) => {
      if (!cancelled) setDurationFor({ id: fileUrl, secs });
    });
    return () => {
      cancelled = true;
      URL.revokeObjectURL(fileUrl);
    };
  }, [fileUrl]);

  /** Identifies the newly given video; null while the recording keeps the one it has */
  const newVideo = embedId ?? (link?.kind === 'ZOOM' ? link.url : fileUrl);
  const source = embedId ? (youtubeId ? 'YOUTUBE' : 'VIMEO') : link?.kind === 'ZOOM' ? 'ZOOM' : fileUrl ? 'FILE' : recording?.source ?? null;
  // Vimeo and YouTube never offer the file, so there is nothing to allow
  const downloadable = source === 'FILE' || source === 'ZOOM';
  const zoomUnprotected = source === 'ZOOM' && !allowDownload;

  // A newly pasted video fills in the title and description from Vimeo or YouTube, once, and only where the admin has
  // not typed anything; the buttons under each field can still swap in the site's text.
  const [autoFilledFor, setAutoFilledFor] = useState<string | null>(null);
  if (embedId && details && autoFilledFor !== embedId) {
    setAutoFilledFor(embedId);
    if (!title.trim() && details.title) setTitle(details.title);
    if (!description.trim() && details.description) setDescription(details.description);
  }

  // A thumbnail typed by hand wins; otherwise the one the site publishes for a newly pasted video; otherwise the saved one
  const shownThumbnail = thumbnailTouched ? thumbnailUrl : details?.thumbnailUrl ?? thumbnailUrl;
  // undefined = still being read; null = it could not be read
  const playerDuration = newVideo && durationFor?.id === newVideo ? durationFor.secs : undefined;
  // The player's reading first, then the length the site publishes
  const detectedDuration = playerDuration ?? details?.durationSecs ?? playerDuration;

  const batchOptions = batches.value ?? [];
  // Only the modules that hold recordings, sub-modules under their main module
  const moduleOptions = (modules.value ?? []).filter((m) => moduleHolds(m, 'RECORDINGS'));

  const handleCourseChange = (value: string) => {
    setCourseId(value);
    setBatchId('');
    setModuleId('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) return setError('Please enter a recording title.');
    if (!courseId) return setError('Please select a course.');
    if (batchId && !batchOptions.some((b) => String(b.batchId) === batchId)) return setError('Please select a batch of this course.');
    if (!moduleId || !moduleOptions.some((m) => String(m.moduleId) === moduleId)) return setError('Please select a module.');
    if (videoFrom === 'link') {
      if (link?.kind === 'ZOOM_MEETING') return setError(ZOOM_MEETING_MESSAGE);
      if (videoLink.trim() && !link) return setError('That is not a video link we can use. Paste a link from Vimeo, YouTube or a Zoom recording.');
    } else if (upload && !upload.token) {
      return setError('Please wait for the video to finish uploading.');
    }
    if (!isEdit && !newVideo) return setError(videoFrom === 'file' ? 'Please choose a video file.' : "Please paste the video's link, or upload the file.");
    if (zoomUnprotected) return setError('A Zoom link cannot be protected. Upload the video file instead, or turn on "Students can download it".');

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      batch_id: batchId ? Number(batchId) : null,
      module_id: Number(moduleId),
      ...(vimeoId && { vimeo_video_id: vimeoId }),
      ...(youtubeId && { youtube_video_id: youtubeId }),
      ...(link?.kind === 'ZOOM' && { zoom_url: link.url }),
      ...(uploadFile && upload?.token && { upload_token: upload.token }),
      // A new video brings its own length; an unchanged video keeps the one it has
      ...(newVideo && { duration_secs: detectedDuration ?? null }),
      allow_download: downloadable && allowDownload,
      thumbnail_url: shownThumbnail.trim() || null,
      visibility: visible ? 'VISIBLE' : 'HIDDEN',
      deadline_at: deadline || null,
    });
  };

  const bannerMessage = error ?? submitError ?? null;

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {bannerMessage && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300" role="alert">
          <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{bannerMessage}</span>
        </div>
      )}

      {courses.error && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-start gap-2.5 text-xs text-amber-900 dark:text-amber-300">
          <AlertCircleIcon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Could not load the courses</span>
            <span>{courses.error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={courses.reload} leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />} className="cursor-pointer self-start">
            Retry
          </Button>
        </div>
      )}

      {/* 1. The video */}
      <FormSection step={1} title="Video" hint="Students watch it inside the LMS player, with their name over the video.">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-4 min-w-0">
            <div role="tablist" aria-label="Where the video comes from" className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-900">
              {([['link', 'Paste a link'], ['file', 'Upload a file']] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={videoFrom === value}
                  onClick={() => setVideoFrom(value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    videoFrom === value ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-300 hover:text-primary'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Kept mounted, so an upload carries on while the other tab is open */}
            <div className={videoFrom === 'file' ? '' : 'hidden'}>
              <VideoFileUpload value={upload} onChange={setUpload} />
            </div>

            <div className={videoFrom === 'link' ? '' : 'hidden'}>
              <Input
                label="Video link"
                required={!isEdit}
                type="text"
                inputMode="url"
                autoComplete="off"
                value={videoLink}
                onChange={(e) => setVideoLink(e.target.value)}
                placeholder="https://vimeo.com/123456789 or https://youtu.be/..."
                error={
                  link?.kind === 'ZOOM_MEETING'
                    ? ZOOM_MEETING_MESSAGE
                    : videoLink.trim() && !link
                    ? 'This is not a video link we can use. Paste a link from Vimeo, YouTube or a Zoom recording.'
                    : undefined
                }
                helperText={
                  link
                    ? undefined
                    : isEdit
                    ? 'Leave empty to keep the current video. Paste a new link to replace it.'
                    : 'From Vimeo, YouTube or a Zoom cloud recording.'
                }
              />
              {link && link.kind !== 'ZOOM_MEETING' && (
                <p className="mt-1.5 text-xs text-primary dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{link.kind === 'ZOOM' ? 'Zoom recording link found.' : `${site} video found.`}</span>
                </p>
              )}
            </div>

            {downloadable && (
              <ToggleRow
                checked={allowDownload}
                onToggle={() => setAllowDownload((v) => !v)}
                icon={<DownloadIcon className="w-4 h-4" />}
                title="Students can download it"
                hint={allowDownload ? 'Students can save this video.' : 'Off: students can only watch it in the LMS.'}
              />
            )}
            {source === 'ZOOM' && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2 m-0">
                A Zoom link opens on Zoom&apos;s own page, so the LMS cannot protect it or show the student&apos;s name on it.
                To protect this recording, download the video from Zoom and use &ldquo;Upload a file&rdquo;.
              </p>
            )}
            {youtubeId && (
              <p className="text-xs text-slate-600 dark:text-slate-400 m-0">
                YouTube videos are less protected: a student who finds the video&apos;s ID can open it on YouTube. Set the video
                to Unlisted there. For important lectures, use Vimeo or upload the file.
              </p>
            )}

            {embedId ? (
              <div className="space-y-2">
                {videoDetails.loading && !details ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400 m-0">Reading the video&apos;s details from {site}...</p>
                ) : details?.found && details.embedAllowed ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400 m-0">
                    Filled in from {site} where the fields were empty:{" "}
                    {[
                      details.title && "title",
                      details.description && "description",
                      details.thumbnailUrl && "thumbnail",
                      details.durationSecs && "length",
                    ]
                      .filter(Boolean)
                      .join(", ") || `nothing (${site} has no details for this video)`}
                    . You can still edit them.
                  </p>
                ) : details?.found && youtubeId ? (
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2 m-0">
                    YouTube will not let this video play on other sites. In YouTube Studio, set it to Unlisted (not Private) and
                    allow embedding, then paste the link again.
                  </p>
                ) : details?.found ? (
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2 m-0">
                    Vimeo will not let this video play on <span className="font-mono">{details.site || "this site"}</span>, so
                    students cannot watch it and its details cannot be read. On Vimeo, open the video&apos;s privacy settings
                    and add <span className="font-mono">{details.site || "this site"}</span> under &ldquo;Where can this be
                    embedded&rdquo; (Specific domains), then paste the link again.
                  </p>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-400 m-0">
                    {site} did not share this video&apos;s details (check the link, or that the video still exists). Fill them in by hand.
                  </p>
                )}
                <p className="text-xs text-slate-600 dark:text-slate-400 m-0">
                  {detectedDuration === undefined ? (
                    `Reading the length from ${site}...`
                  ) : detectedDuration === null ? (
                    `${site} did not report the length, so it will show as unknown.`
                  ) : (
                    <>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Length:</span> {formatDuration(detectedDuration)}
                    </>
                  )}
                </p>
                {vimeoId && <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
                  If Vimeo says the video is private or cannot be embedded, students will not be able to play it either.
                  Allow embedding for this site in the video&apos;s privacy settings on Vimeo.
                </p>}
              </div>
            ) : isEdit && !newVideo ? (
              <p className="text-xs text-slate-600 dark:text-slate-400 m-0">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Current video:</span>{' '}
                {recording?.source ? SOURCE_LABEL[recording.source] : 'No video linked'}
                {recording?.source === 'FILE' && recording.file_name ? ` (${recording.file_name})` : ''}
                {' · '}
                <span className="font-semibold text-slate-700 dark:text-slate-300">Length:</span> {formatDuration(recording?.duration_secs)}
              </p>
            ) : null}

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
                helperText="Optional. Filled in from Vimeo or YouTube when it is available."
              />
              {shownThumbnail.trim() && (
                <div className="mt-2 w-40 aspect-video rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shownThumbnail} alt="Thumbnail preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>

          {/* The preview */}
          <div className="min-w-0">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Preview</span>
            <div className="w-full aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black flex items-center justify-center">
              {vimeoId ? (
                <VimeoPreview videoId={vimeoId} onDuration={(secs) => setDurationFor({ id: vimeoId, secs })} />
              ) : youtubeId ? (
                <YouTubePreview videoId={youtubeId} onDuration={(secs) => setDurationFor({ id: youtubeId, secs })} />
              ) : fileUrl ? (
                <video src={fileUrl} controls className="w-full h-full object-contain" />
              ) : isEdit && recording && !newVideo ? (
                <RecordingPreview recording={recording} />
              ) : (
                <span className="text-[11px] text-slate-400 px-4 text-center">
                  {source === 'ZOOM' ? 'Zoom recordings cannot be previewed here.' : 'Paste a link or choose a file to see the video here.'}
                </span>
              )}
            </div>
          </div>
        </div>
      </FormSection>

      {/* 2. What it is */}
      <FormSection step={2} title="Recording details" hint="The title and description students see.">
        <div>
          <Input
            label="Title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Hypertension Management Lecture"
          />
          {details?.title && title.trim() !== details.title && (
            <button
              type="button"
              onClick={() => setTitle(details.title as string)}
              className="mt-1.5 text-xs font-medium text-primary dark:text-emerald-400 hover:underline cursor-pointer text-left"
            >
              Use the title from {site}: &ldquo;{details.title}&rdquo;
            </button>
          )}
        </div>
        <div>
          <label htmlFor="recording-description" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Description
          </label>
          <textarea
            id="recording-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="A brief overview of the topics covered in this recording..."
            className={`${FIELD_CLASS} resize-y`}
          />
          {details?.description && description.trim() !== details.description && (
            <button
              type="button"
              onClick={() => setDescription(details.description as string)}
              className="mt-1.5 text-xs font-medium text-primary dark:text-emerald-400 hover:underline cursor-pointer text-left"
            >
              Use the description from Vimeo
            </button>
          )}
        </div>
      </FormSection>

      {/* 3. Where it goes */}
      <FormSection step={3} title="Where it goes" hint="Students find the recording under this course, module and batch.">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <UISelect
            label="Course"
            required
            searchable
            searchPlaceholder="Search courses..."
            value={courseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            disabled={courses.loading}
            placeholder={courses.loading ? 'Loading courses...' : 'Select a course'}
            options={(courses.value ?? []).map((c) => ({ value: String(c.courseId), label: c.courseName }))}
            helperText={!courses.loading && !courses.error && (courses.value ?? []).length === 0 ? 'No courses yet. Create a course first.' : undefined}
          />
          <ModuleSelect
            label="Module"
            required
            value={moduleId}
            onChange={(next) => setModuleId(next === '' ? '' : String(next))}
            disabled={!courseId || modules.loading}
            placeholder={!courseId ? 'Select a course first' : modules.loading ? 'Loading modules...' : 'Select a module'}
            modules={moduleOptions}
            error={modules.error ?? undefined}
            helperText={courseId && !modules.loading && !modules.error && moduleOptions.length === 0 ? 'This course has no modules yet.' : undefined}
          />
          <UISelect
            label="Batch"
            searchable
            searchPlaceholder="Search batches..."
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            disabled={!courseId || batches.loading}
            placeholder={!courseId ? 'Select a course first' : batches.loading ? 'Loading batches...' : 'No batch yet (assign later)'}
            // "No batch" stays choosable, so a recording can be taken off its batch again
            options={
              courseId && !batches.loading
                ? [
                    { value: '', label: 'No batch yet (assign later)' },
                    ...batchOptions.map((b) => ({ value: String(b.batchId), label: b.batchName })),
                  ]
                : []
            }
            error={batches.error ?? undefined}
            helperText={
              courseId && !batches.loading && !batches.error && batchOptions.length === 0
                ? 'This course has no batches yet. You can assign one later.'
                : 'Optional. Students see the recording once it has a batch.'
            }
          />
        </div>
      </FormSection>

      {/* 4. Access */}
      <FormSection step={4} title="Access" hint="Whether students can watch it, and until when.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <ToggleRow
            checked={visible}
            onToggle={() => setVisible((v) => !v)}
            icon={visible ? <EyeIcon className="w-4 h-4" /> : <EyeOffIcon className="w-4 h-4" />}
            title="Visible to students"
            hint="Students of this batch can watch it while this is on."
          />
          <UIDatePicker
            label="Access Deadline"
            value={deadline}
            placeholder="No deadline"
            onChange={(e) => setDeadline(e.target.value)}
            onClear={() => setDeadline('')}
            helperText="Students can watch until the end of this day. Leave empty for no deadline."
          />
        </div>
      </FormSection>

      {isEdit && recording && (
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 m-0">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Version</dt>
            <dd className="font-semibold text-slate-900 dark:text-white m-0">v{recording.version}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Uploaded by</dt>
            <dd className="font-semibold text-slate-900 dark:text-white m-0">{recording.uploaded_by_name}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Uploaded at</dt>
            <dd className="font-semibold text-slate-900 dark:text-white m-0">{formatDate(recording.uploaded_at)}</dd>
          </div>
        </dl>
      )}

      <div className="sticky bottom-0 z-10 -mx-1 px-1 py-3 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-xs border-t border-slate-200/80 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting} className="cursor-pointer w-full sm:w-auto">
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isSubmitting} className="cursor-pointer w-full sm:w-auto">
          {isEdit ? 'Save Changes' : 'Add Recording'}
        </Button>
      </div>
    </form>
  );
}
