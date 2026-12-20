'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, CheckCircleIcon, EyeIcon, EyeOffIcon, RefreshCwIcon } from '@/components/ui/Icons';
import { UISelect } from '@/components/common/UISelect';
import { UIDatePicker } from '@/components/common/UIDatePicker';
import { FIELD_CLASS, FormSection, ToggleRow } from '@/components/common/FormSection';
import { fetchCourseOptions, type RecordingItem, type RecordingPayload } from '@/lib/recordings-api';
import { getBatches } from '@/services/batch.service';
import { getModulesByCourseId } from '@/services/course.service';
import { moduleHolds } from '@/types/course.types';
import { fetchVimeoDetails, formatDuration, parseVimeoVideoId } from '@/lib/vimeo';
import { useSystemDateFormat } from '@/lib/date-utils';
import { useKeyedLoad } from './useKeyedLoad';
import { VimeoPreview } from './VimeoPreview';
import { moduleChoice } from '@/utils/subModules';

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
  const [vimeoLink, setVimeoLink] = useState('');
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

  const vimeoId = parseVimeoVideoId(vimeoLink);
  const vimeoDetails = useKeyedLoad(vimeoId ? `vimeo:${vimeoLink.trim()}` : null, () =>
    fetchVimeoDetails(vimeoLink)
  );
  const details = vimeoId ? vimeoDetails.value : null;

  // A newly pasted video fills in the title and description from Vimeo, once, and only where the admin has
  // not typed anything; the buttons under each field can still swap in Vimeo's text.
  const [autoFilledFor, setAutoFilledFor] = useState<string | null>(null);
  if (vimeoId && details && autoFilledFor !== vimeoId) {
    setAutoFilledFor(vimeoId);
    if (!title.trim() && details.title) setTitle(details.title);
    if (!description.trim() && details.description) setDescription(details.description);
  }

  // A thumbnail typed by hand wins; otherwise the one Vimeo publishes for a newly pasted video; otherwise the saved one
  const shownThumbnail = thumbnailTouched ? thumbnailUrl : details?.thumbnailUrl ?? thumbnailUrl;
  // undefined = still being read; null = Vimeo would not say
  const playerDuration = vimeoId && durationFor?.id === vimeoId ? durationFor.secs : undefined;
  // The player's reading first, then the length Vimeo publishes
  const detectedDuration = playerDuration ?? details?.durationSecs ?? playerDuration;

  const batchOptions = batches.value ?? [];
  // Only the modules that hold recordings, sub-modules under their main module
  const moduleOptions = (modules.value ?? []).filter((m) => moduleHolds(m, 'RECORDINGS'));
  // Main modules first; a chosen module's sub-modules in a second dropdown
  const choice = moduleChoice(moduleOptions, (m) => m.moduleId, (m) => m.parentModuleId, moduleId);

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
    if (!isEdit && !vimeoLink.trim()) return setError("Please paste the recording's Vimeo link.");
    if (vimeoLink.trim() && !vimeoId) {
      return setError('That is not a valid Vimeo link. Paste the video link from Vimeo, e.g. https://vimeo.com/123456789');
    }

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      batch_id: batchId ? Number(batchId) : null,
      module_id: Number(moduleId),
      // A new video brings its own length; an unchanged video leaves both fields alone
      ...(vimeoId ? { vimeo_video_id: vimeoId, duration_secs: detectedDuration ?? null } : {}),
      thumbnail_url: shownThumbnail.trim() || null,
      visibility: visible ? 'VISIBLE' : 'HIDDEN',
      deadline_at: deadline || null,
    });
  };

  const bannerMessage = error ?? submitError ?? null;
  const currentVideoId = recording?.vimeo_video_id ?? null;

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
      <FormSection step={1} title="Video" hint="Recordings play from Vimeo. Only the video's ID is saved.">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-4 min-w-0">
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
                error={vimeoLink.trim() && !vimeoId ? 'This is not a Vimeo video link. Paste the link from Vimeo, e.g. https://vimeo.com/123456789' : undefined}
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
                  <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Video ID <span className="font-mono font-semibold">{vimeoId}</span> found. Only this ID is saved.
                  </span>
                </p>
              )}
            </div>

            {vimeoId ? (
              <div className="space-y-2">
                {vimeoDetails.loading && !details ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400 m-0">Reading the video&apos;s details from Vimeo...</p>
                ) : details?.found && details.embedAllowed ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400 m-0">
                    Filled in from Vimeo where the fields were empty:{" "}
                    {[
                      details.title && "title",
                      details.description && "description",
                      details.thumbnailUrl && "thumbnail",
                      details.durationSecs && "length",
                    ]
                      .filter(Boolean)
                      .join(", ") || "nothing (Vimeo has no details for this video)"}
                    . You can still edit them.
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
                    Vimeo did not share this video&apos;s details (check the link, or that the video still exists). Fill them in by hand.
                  </p>
                )}
                <p className="text-xs text-slate-600 dark:text-slate-400 m-0">
                  {detectedDuration === undefined ? (
                    'Reading the length from Vimeo...'
                  ) : detectedDuration === null ? (
                    'Vimeo did not report the length, so it will show as unknown.'
                  ) : (
                    <>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Length:</span> {formatDuration(detectedDuration)}
                    </>
                  )}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
                  If Vimeo says the video is private or cannot be embedded, students will not be able to play it either.
                  Allow embedding for this site in the video&apos;s privacy settings on Vimeo.
                </p>
              </div>
            ) : isEdit ? (
              <p className="text-xs text-slate-600 dark:text-slate-400 m-0">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Current video:</span>{' '}
                {currentVideoId ? (
                  <>
                    Vimeo ID <span className="font-mono">{currentVideoId}</span>
                  </>
                ) : recording?.file_url ? (
                  'Uploaded file (older recording). Paste a Vimeo link to replace it.'
                ) : (
                  'No video linked. Paste a Vimeo link above.'
                )}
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
                helperText="Optional. Filled in from Vimeo automatically when it is available."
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
              ) : isEdit && currentVideoId ? (
                <VimeoPreview videoId={currentVideoId} title={recording?.title} />
              ) : isEdit && recording?.file_url ? (
                <video src={recording.file_url} controls className="w-full h-full object-contain" />
              ) : (
                <span className="text-[11px] text-slate-400 px-4 text-center">Paste a Vimeo link to see the video here.</span>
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
              Use the title from Vimeo: &ldquo;{details.title}&rdquo;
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
          <UISelect
            label="Module"
            required
            value={choice.mainId === '' ? '' : String(choice.mainId)}
            onChange={(e) => setModuleId(e.target.value)}
            disabled={!courseId || modules.loading}
            placeholder={!courseId ? 'Select a course first' : modules.loading ? 'Loading modules...' : 'Select a module'}
            options={choice.mains.map((m) => ({ value: String(m.moduleId), label: m.moduleName }))}
            error={modules.error ?? undefined}
            helperText={courseId && !modules.loading && !modules.error && moduleOptions.length === 0 ? 'This course has no modules yet.' : undefined}
          />
          {choice.subs.length > 0 && choice.mainId !== '' && (
            <UISelect
              label="Sub-module"
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value || String(choice.mainId))}
              options={[
                { value: String(choice.mainId), label: 'None (the module itself)' },
                ...choice.subs.map((m) => ({ value: String(m.moduleId), label: m.moduleName })),
              ]}
            />
          )}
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
