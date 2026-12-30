'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, CheckCircleIcon } from '@/components/ui/Icons';
import { MAX_VIDEO_BYTES, VIDEO_FILE_TYPES, cancelRecordingUpload, uploadRecordingFile } from '@/lib/recording-upload';

export interface VideoUpload {
  file: File;
  /** Set once the whole file has arrived */
  token: string | null;
}

interface VideoFileUploadProps {
  value: VideoUpload | null;
  onChange: (value: VideoUpload | null) => void;
}

const sizeLabel = (bytes: number) => (bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : `${Math.max(1, Math.round(bytes / 1024 ** 2))} MB`);

/** Picks a video and sends it straight away, so the rest of the form can be filled in meanwhile */
export function VideoFileUpload({ value, onChange }: VideoFileUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const uploadRef = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const uploading = Boolean(value && !value.token && !error);

  // Leaving the form stops the upload
  useEffect(() => () => uploadRef.current?.abort(), []);
  useEffect(() => {
    if (!uploading) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [uploading]);

  const start = async (file: File) => {
    uploadRef.current?.abort();
    if (value?.token) void cancelRecordingUpload(value.token);
    setError(null);
    setProgress(0);
    if (!VIDEO_FILE_TYPES.split(',').some((ext) => file.name.toLowerCase().endsWith(ext))) {
      onChange(null);
      return setError('Choose an MP4, M4V, MOV or WebM video.');
    }
    if (file.size > MAX_VIDEO_BYTES) {
      onChange(null);
      return setError('The video must be smaller than 2 GB.');
    }
    const upload = new AbortController();
    uploadRef.current = upload;
    onChange({ file, token: null });
    try {
      const token = await uploadRecordingFile(file, { onProgress: setProgress, signal: upload.signal });
      if (upload.signal.aborted) return void cancelRecordingUpload(token);
      onChange({ file, token });
    } catch (err) {
      if (!upload.signal.aborted) setError(err instanceof Error ? err.message : 'The video could not be uploaded.');
    }
  };

  const remove = () => {
    uploadRef.current?.abort();
    if (value?.token) void cancelRecordingUpload(value.token);
    setError(null);
    onChange(null);
  };

  const percent = Math.floor(progress * 100);

  return (
    <div className="space-y-2">
      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Video file</span>
      <input
        ref={inputRef}
        type="file"
        accept={VIDEO_FILE_TYPES}
        aria-label="Video file"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // so the same file can be chosen again
          if (file) void start(file);
        }}
      />
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
        {value ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-xs">
                <div className="font-semibold text-slate-900 dark:text-white break-all">{value.file.name}</div>
                <div className="text-slate-500 dark:text-slate-400">{sizeLabel(value.file.size)}</div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={remove} className="cursor-pointer shrink-0">
                {uploading ? 'Cancel' : 'Remove'}
              </Button>
            </div>
            {uploading && (
              <div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
                  <div className="h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
                </div>
                <p className="mt-1.5 mb-0 text-xs text-slate-600 dark:text-slate-400">
                  Uploading: {percent}%. Keep this page open. You can fill in the rest of the form meanwhile.
                </p>
              </div>
            )}
            {value.token && (
              <p className="m-0 text-xs text-primary dark:text-emerald-400 flex items-center gap-1">
                <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" /> Uploaded. It is saved when you save the recording.
              </p>
            )}
            {error && (
              <Button type="button" variant="outline" size="sm" onClick={() => void start(value.file)} className="cursor-pointer">
                Try again
              </Button>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center py-2">
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} className="cursor-pointer">
              Choose a video
            </Button>
            <p className="m-0 text-xs text-slate-500 dark:text-slate-400">MP4, M4V, MOV or WebM, up to 2 GB. MP4 plays on every device.</p>
          </div>
        )}
        {error && (
          <p className="m-0 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-1" role="alert">
            <AlertCircleIcon className="w-3.5 h-3.5 shrink-0 mt-px" /> {error}
          </p>
        )}
      </div>
    </div>
  );
}
