'use client';

import { fetchRecordingByIdApi, type RecordingItem } from '@/lib/recordings-api';
import { useKeyedLoad } from './useKeyedLoad';
import { VimeoPreview } from './VimeoPreview';
import { YouTubePreview } from './YouTubePreview';

/** An uploaded video. Its link is short-lived and missing from lists, so it is asked for when needed */
function UploadedVideo({ recording }: { recording: RecordingItem }) {
  const fresh = useKeyedLoad(recording.file_url ? null : `file:${recording.material_id}`, () => fetchRecordingByIdApi(recording.material_id));
  const url = recording.file_url ?? fresh.value?.file_url;
  if (url) return <video src={url} controls className="w-full h-full object-contain" />;
  return (
    <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
      {fresh.loading ? 'Loading the video...' : 'The video could not be loaded'}
    </div>
  );
}

/** A saved recording's video, whatever its source */
export function RecordingPreview({ recording }: { recording: RecordingItem }) {
  if (recording.vimeo_video_id) return <VimeoPreview videoId={recording.vimeo_video_id} title={recording.title} />;
  if (recording.youtube_video_id) return <YouTubePreview videoId={recording.youtube_video_id} />;
  if (recording.source === 'FILE') return <UploadedVideo recording={recording} />;
  if (recording.zoom_url) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-4 text-center text-xs text-slate-300">
        <span>This recording opens on Zoom.</span>
        <a href={recording.zoom_url} target="_blank" rel="noreferrer" className="font-semibold text-emerald-400 hover:underline">
          Open on Zoom
        </a>
      </div>
    );
  }
  return <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">No video linked to this recording</div>;
}

export const SOURCE_LABEL: Record<NonNullable<RecordingItem['source']>, string> = {
  VIMEO: 'Vimeo',
  YOUTUBE: 'YouTube',
  FILE: 'Uploaded file',
  ZOOM: 'Zoom recording link',
};
