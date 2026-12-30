import { apiRequest } from "@/services/api";

/**
 * Recordings are hosted on Vimeo and only the numeric video ID is stored. The server extracts the ID the
 * same way (and is the one that decides); this copy gives the admin instant feedback while pasting a link
 * and builds the embed address from the stored ID.
 *
 * Accepted: the share link (https://vimeo.com/123456789?share=copy&fl=sv&fe=ci), unlisted and embed links,
 * channel / group / manage links, and the bare ID.
 */
const VIDEO_ID = /^\d{6,15}$/;

export function parseVimeoVideoId(input: unknown): string | null {
  if (input === undefined || input === null) return null;
  const raw = String(input).trim();
  if (!raw) return null;
  if (VIDEO_ID.test(raw)) return raw;

  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.toLowerCase();
  if (host !== 'vimeo.com' && !host.endsWith('.vimeo.com')) return null;

  const segments = url.pathname.split('/').filter(Boolean);

  // .../video/ID and .../videos/ID: the ID follows the word (player embeds, groups, manage, showcases)
  for (let i = 0; i < segments.length - 1; i++) {
    if ((segments[i] === 'video' || segments[i] === 'videos') && VIDEO_ID.test(segments[i + 1])) {
      return segments[i + 1];
    }
  }
  // vimeo.com/ID and vimeo.com/ID/hash: the first path segment is the ID
  if (VIDEO_ID.test(segments[0] || '')) return segments[0];
  // vimeo.com/channels/name/ID
  if (segments[0] === 'channels' && VIDEO_ID.test(segments[2] || '')) return segments[2];

  return null;
}

/**
 * The address of Vimeo's embedded player for a stored video ID.
 * By default Vimeo's own controls and keyboard shortcuts are switched off, because the LMS player supplies
 * its own controls (and its skip-ahead limit). Pass `controls: true` for an admin preview.
 * (Hiding Vimeo's controls is honoured only on Vimeo Plus and higher plans.)
 */
export function vimeoEmbedUrl(videoId: string, { controls = false }: { controls?: boolean } = {}): string {
  const params = new URLSearchParams({ title: '0', byline: '0', portrait: '0', dnt: '1', playsinline: '1' });
  if (!controls) {
    params.set('controls', '0');
    params.set('keyboard', '0');
  }
  return `https://player.vimeo.com/video/${encodeURIComponent(videoId)}?${params.toString()}`;
}

/** "1h 15m", "9m 57s", "45s"; a dash when the length is not known */
export function formatDuration(secs: number | null | undefined): string {
  if (!secs || secs <= 0) return '—';
  const total = Math.round(secs);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return s > 0 ? `${m}m ${s}s` : `${m}m`;
  return `${s}s`;
}

export type VimeoDetails = {
  /** False when Vimeo does not know the video (wrong link, or deleted) */
  found: boolean;
  /** False when Vimeo will not let the video play on the LMS site */
  embedAllowed: boolean;
  /** The LMS site Vimeo was asked about, e.g. lms.example.com */
  site: string | null;
  title: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  /** Length in seconds, when Vimeo reports it */
  durationSecs: number | null;
};

/**
 * What Vimeo or YouTube publishes about a pasted video: title, description, thumbnail and length, and whether it may
 * play on the LMS site. The server asks Vimeo on the site's behalf (Vimeo only answers for allowed sites,
 * and browsers do not always say which site they are on). Returns null if the lookup fails.
 */
export async function fetchVideoDetails(link: string): Promise<VimeoDetails | null> {
  try {
    const res = await apiRequest<{
      data: {
        found: boolean;
        embed_allowed: boolean;
        site: string | null;
        title: string | null;
        description: string | null;
        thumbnail_url: string | null;
        duration_secs: number | null;
      };
    }>(`/api/recordings/video-details?link=${encodeURIComponent(link.trim())}`, { cache: "no-store" });
    const d = res.data;
    return {
      found: d.found,
      embedAllowed: d.embed_allowed,
      site: d.site,
      title: d.title,
      description: d.description,
      thumbnailUrl: d.thumbnail_url,
      durationSecs: d.duration_secs,
    };
  } catch {
    return null;
  }
}
