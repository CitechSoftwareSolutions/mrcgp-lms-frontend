import { apiRequest } from '@/services/api';

/**
 * Sends a video file straight to the LMS's private storage, in parts, so a dropped connection only costs
 * the part being sent. Returns the token that names the file when the recording is saved.
 */
export const VIDEO_FILE_TYPES = '.mp4,.m4v,.mov,.webm';
export const MAX_VIDEO_BYTES = 2047 * 1024 * 1024;

const PARALLEL_PARTS = 3;
const TRIES_PER_PART = 5;

type UploadStart = { upload_token: string; part_size: number; part_urls: string[] };

function sendPart(url: string, part: Blob, onSent: (bytes: number) => void, signal: AbortSignal): Promise<void> {
  // XMLHttpRequest, because fetch cannot report how much has been sent
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const stop = () => xhr.abort();
    const finish = (error?: Error) => {
      signal.removeEventListener('abort', stop);
      if (error) reject(error);
      else resolve();
    };
    xhr.open('PUT', url);
    xhr.upload.onprogress = (e) => onSent(e.loaded);
    xhr.onload = () => finish(xhr.status >= 200 && xhr.status < 300 ? undefined : new Error(`Storage answered ${xhr.status}`));
    xhr.onerror = () => finish(new Error('The connection was lost'));
    xhr.onabort = () => finish(new DOMException('Cancelled', 'AbortError'));
    signal.addEventListener('abort', stop);
    xhr.send(part);
  });
}

export async function uploadRecordingFile(
  file: File,
  { onProgress, signal }: { onProgress: (fraction: number) => void; signal: AbortSignal }
): Promise<string> {
  const { data } = await apiRequest<{ data: UploadStart }>('/api/recordings/uploads', {
    method: 'POST',
    body: JSON.stringify({ file_name: file.name, file_size: file.size }),
  });
  const { upload_token, part_size, part_urls } = data;

  const sent = new Array<number>(part_urls.length).fill(0);
  const report = () => onProgress(Math.min(1, sent.reduce((a, b) => a + b, 0) / file.size));

  // One part failing for good stops the others
  const failed = new AbortController();
  const stopAll = () => failed.abort();
  signal.addEventListener('abort', stopAll);
  if (signal.aborted) stopAll();

  let next = 0;
  const worker = async () => {
    while (next < part_urls.length) {
      const index = next++;
      const part = file.slice(index * part_size, (index + 1) * part_size);
      for (let attempt = 1; ; attempt++) {
        if (failed.signal.aborted) throw new DOMException('Cancelled', 'AbortError');
        try {
          await sendPart(part_urls[index], part, (bytes) => { sent[index] = bytes; report(); }, failed.signal);
          sent[index] = part.size;
          report();
          break;
        } catch (error) {
          sent[index] = 0;
          if (failed.signal.aborted || attempt === TRIES_PER_PART) throw error;
          await new Promise((r) => setTimeout(r, attempt * 2000));
        }
      }
    }
  };

  try {
    await Promise.all(Array.from({ length: PARALLEL_PARTS }, worker));
    return upload_token;
  } catch (error) {
    stopAll();
    void cancelRecordingUpload(upload_token);
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    console.error('Video upload failed:', error);
    throw new Error('The video could not be uploaded. Check your internet connection and try again.');
  } finally {
    signal.removeEventListener('abort', stopAll);
  }
}

/** Drop an uploaded file that will not be saved. Storage also clears unfinished uploads by itself after a week */
export async function cancelRecordingUpload(uploadToken: string): Promise<void> {
  try {
    await apiRequest('/api/recordings/uploads/abort', { method: 'POST', body: JSON.stringify({ upload_token: uploadToken }) });
  } catch {
    /* it is cleared later */
  }
}

/** The video's length in seconds, read from the file on this computer; null when the browser cannot play it */
export function readFileDuration(url: string): Promise<number | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => resolve(Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration) : null);
    video.onerror = () => resolve(null);
    video.src = url;
  });
}
