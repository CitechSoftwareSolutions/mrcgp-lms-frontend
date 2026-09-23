'use client';

import React, { useEffect, useState, useRef, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchStudentRecordingByIdApi,
  saveStudentRecordingProgressApi,
  SinglePlayerResponse,
} from '@/lib/student-recordings-api';
import { useAuth } from '@/context/AuthContext';
import SearchBar from '@/components/common/SearchBar';
import {
  Video,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Clock,
  ShieldCheck,
  BookOpen,
  Layers,
  ChevronLeft,
  ChevronRight,
  FileText,
  Sparkles,
} from 'lucide-react';
import type Player from '@vimeo/player';
import { vimeoEmbedUrl } from '@/lib/vimeo';

const WATERMARK_ZONES = [
  { top: [8, 18], left: [6, 20] },    // Top-Left
  { top: [8, 18], left: [35, 50] },   // Top-Center
  { top: [8, 18], left: [56, 68] },   // Top-Right
  { top: [35, 48], left: [6, 18] },   // Mid-Left
  { top: [35, 48], left: [28, 46] },  // Center
  { top: [35, 48], left: [54, 68] },  // Mid-Right
  { top: [65, 75], left: [6, 20] },   // Bottom-Left
  { top: [65, 75], left: [30, 48] },  // Bottom-Center
  { top: [65, 75], left: [54, 68] },  // Bottom-Right
];

function getRandomWatermarkPosition(currentZone: number = -1) {
  const available = WATERMARK_ZONES.map((_, i) => i).filter((i) => i !== currentZone);
  const nextZone = available[Math.floor(Math.random() * available.length)];
  const zone = WATERMARK_ZONES[nextZone];
  const top = Math.floor(Math.random() * (zone.top[1] - zone.top[0] + 1)) + zone.top[0];
  const left = Math.floor(Math.random() * (zone.left[1] - zone.left[0] + 1)) + zone.left[0];
  return { pos: { top, left }, nextZone };
}

interface SecurePlayerPageProps {
  params: Promise<{ id: string }>;
}

export default function SecureVideoPlayerPage({ params }: SecurePlayerPageProps) {
  const resolvedParams = use(params);
  const recordingId = resolvedParams.id;
  const router = useRouter();
  const { user } = useAuth();

  // Data state
  const [data, setData] = useState<SinglePlayerResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Flash watermark state: appears in random positions across the player
  const [watermarkPos, setWatermarkPos] = useState<{ top: number; left: number }>({ top: 12, left: 10 });
  const [isWatermarkVisible, setIsWatermarkVisible] = useState<boolean>(true);

  useEffect(() => {
    let currentZone = -1;
    const initial = getRandomWatermarkPosition(-1);
    currentZone = initial.nextZone;
    setWatermarkPos(initial.pos);

    // Flash periodically at new random coordinates
    const interval = setInterval(() => {
      setIsWatermarkVisible(false); // flash out
      setTimeout(() => {
        const next = getRandomWatermarkPosition(currentZone);
        currentZone = next.nextZone;
        setWatermarkPos(next.pos);
        setIsWatermarkVisible(true); // flash in
      }, 200);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Video Player Controls state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // A Vimeo recording plays in a Vimeo embed that this page drives with the same custom controls (see the effect below)
  const vimeoHostRef = useRef<HTMLDivElement | null>(null);
  const vimeoRef = useRef<Player | null>(null);
  const lastSavedSecRef = useRef<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Max watched timestamp to limit skipping ahead on first watch
  const [maxWatchedSecs, setMaxWatchedSecs] = useState<number>(0);

  // Load recording data
  useEffect(() => {
    async function loadRecordingData() {
      setLoading(true);
      setError(null);
      lastSavedSecRef.current = -1;
      try {
        const res = await fetchStudentRecordingByIdApi(recordingId);
        setData(res);
        if (res.recording.watched_secs) {
          setCurrentTime(res.recording.watched_secs);
          setMaxWatchedSecs(res.recording.watched_secs);
        }
      } catch (err: any) {
        console.error('Failed to load recording player:', err);
        setError(err?.message || 'Failed to load video lecture');
      } finally {
        setLoading(false);
      }
    }
    loadRecordingData();
  }, [recordingId]);

  // Security: Prevent right-click, text selection, and developer keyboard shortcuts
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'PrintScreen' ||
        (e.ctrlKey && (e.key === 'p' || e.key === 'P' || e.key === 's' || e.key === 'S' || e.key === 'u' || e.key === 'U')) ||
        (e.metaKey && (e.key === 'p' || e.key === 'P' || e.key === 's' || e.key === 'S')) ||
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'C' || e.key === 'c' || e.key === 'S' || e.key === 's'))
      ) {
        e.preventDefault();
        if (e.key === 'PrintScreen') {
          try {
            navigator.clipboard.writeText('');
          } catch { }
        }
        return false;
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Sync playback time & progress (shared by the file player and the Vimeo player)
  const applyTimeUpdate = (curr: number, mediaDuration: number) => {
    setCurrentTime(curr);

    if (curr > maxWatchedSecs) {
      setMaxWatchedSecs(curr);
    }

    // Save progress every 10 seconds (once per tick, however often the player reports) or near the end
    const sec = Math.floor(curr);
    if (sec % 10 === 0 && sec !== lastSavedSecRef.current && data?.recording) {
      lastSavedSecRef.current = sec;
      const isCompleted = curr >= (mediaDuration || 1) - 5;
      saveStudentRecordingProgressApi(recordingId, {
        watched_secs: curr,
        is_completed: isCompleted,
      });
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    applyTimeUpdate(videoRef.current.currentTime, videoRef.current.duration);
  };

  const handleEnded = () => {
    setIsPlaying(false);
    saveStudentRecordingProgressApi(recordingId, {
      watched_secs: duration,
      is_completed: true,
    });
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration || 0);
      if (data?.recording?.watched_secs && data.recording.watched_secs < videoRef.current.duration) {
        videoRef.current.currentTime = data.recording.watched_secs;
      }
    }
  };

  // Toggle Play / Pause
  const togglePlay = () => {
    const vimeo = vimeoRef.current;
    if (vimeo) {
      // the play / pause events keep isPlaying in step
      (isPlaying ? vimeo.pause() : vimeo.play()).catch(console.error);
      return;
    }
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(console.error);
    }
  };

  // Seek Bar Logic with First Watch restriction check
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = Number(e.target.value);

    // Limit skipping ahead if first watch is not completed
    if (!data?.recording?.is_completed && targetTime > maxWatchedSecs + 5) {
      alert('Skipping ahead is limited until first watch is complete.');
      return;
    }

    if (vimeoRef.current) {
      vimeoRef.current.setCurrentTime(targetTime).catch(console.error);
      setCurrentTime(targetTime);
      return;
    }
    if (!videoRef.current) return;
    videoRef.current.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  // Volume control
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    if (vimeoRef.current) {
      vimeoRef.current.setVolume(val).catch(() => { });
      vimeoRef.current.setMuted(val === 0).catch(() => { });
      setIsMuted(val === 0);
    } else if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    if (vimeoRef.current) {
      vimeoRef.current.setMuted(next).catch(() => { });
    } else if (videoRef.current) {
      videoRef.current.muted = next;
    } else {
      return;
    }
    setIsMuted(next);
  };

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    const playerContainer = document.getElementById('secure-player-container');
    if (!playerContainer) return;
    if (!document.fullscreenElement) {
      playerContainer.requestFullscreen().then(() => setIsFullscreen(true)).catch(console.error);
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(console.error);
    }
  };

  // A Vimeo recording stores only the video ID. The embed address is built from it here, and Vimeo's player SDK
  // lets this page control it, so the same custom controls, watermark, skip-ahead limit and progress saving apply
  // as for a file. The SDK reports through these refs so its listeners always call the latest handlers.
  const vimeoVideoId = data?.recording?.vimeo_video_id ?? null;
  const resumeAt = data?.recording?.watched_secs ?? 0;
  const vimeoHandlersRef = useRef<{ onTime: (secs: number, total: number) => void; onEnded: () => void }>({
    onTime: () => { },
    onEnded: () => { },
  });
  useEffect(() => {
    vimeoHandlersRef.current = { onTime: applyTimeUpdate, onEnded: handleEnded };
  });

  useEffect(() => {
    const host = vimeoHostRef.current;
    if (loading || !vimeoVideoId || !host) return;

    let cancelled = false;
    let player: Player | null = null;

    // The iframe is added by hand (not by React) so the SDK can remove it again without upsetting React
    const iframe = document.createElement('iframe');
    iframe.src = vimeoEmbedUrl(vimeoVideoId);
    iframe.title = 'Lecture video';
    iframe.allow = 'autoplay; fullscreen; picture-in-picture';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.className = 'w-full h-full border-0';
    host.appendChild(iframe);

    import('@vimeo/player')
      .then(({ default: VimeoPlayer }) => {
        if (cancelled) return;
        const p = new VimeoPlayer(iframe);
        player = p;
        vimeoRef.current = p;

        p.ready()
          .then(() => p.getDuration())
          .then((total) => {
            if (cancelled) return;
            setDuration(total);
            if (resumeAt > 0 && resumeAt < total) p.setCurrentTime(resumeAt).catch(() => { });
          })
          .catch((err) => console.warn('Vimeo player was not ready:', err));

        p.on('play', () => {
          setIsPlaying(true);
          window.dispatchEvent(new CustomEvent('mrcgp:media-playing'));
        });
        p.on('pause', () => {
          setIsPlaying(false);
          window.dispatchEvent(new CustomEvent('mrcgp:media-paused'));
        });
        p.on('timeupdate', (e) => {
          window.dispatchEvent(new CustomEvent('mrcgp:media-playing'));
          vimeoHandlersRef.current.onTime(e.seconds, e.duration);
        });
        p.on('ended', () => {
          window.dispatchEvent(new CustomEvent('mrcgp:media-paused'));
          vimeoHandlersRef.current.onEnded();
        });
      })
      .catch((err) => console.error('Failed to load the video player:', err));

    return () => {
      cancelled = true;
      vimeoRef.current = null;
      window.dispatchEvent(new CustomEvent('mrcgp:media-paused'));
      if (player) player.destroy().catch(() => { });
      iframe.remove();
    };
  }, [loading, vimeoVideoId, resumeAt]);

  // Format Time Helper
  const formatTime = (secs: number) => {
    if (!secs || isNaN(secs) || secs < 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="h-screen bg-slate-950 flex items-center justify-center text-slate-100">
        <div className="flex flex-col items-center gap-3">
          <span className="material-symbols-outlined animate-spin text-[36px] text-primary">
            progress_activity
          </span>
          <span className="text-sm text-slate-400">Loading lecture video...</span>
        </div>
      </div>
    );
  }

  if (error || !data?.recording) {
    const isPaymentOverdue =
      error?.toLowerCase().includes("overdue") ||
      error?.toLowerCase().includes("payment") ||
      error?.toLowerCase().includes("settle") ||
      error?.toLowerCase().includes("locked");

    return (
      <div className="h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${isPaymentOverdue
              ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
              : "bg-error-container/20 text-error"
            }`}
        >
          {isPaymentOverdue ? <Lock className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
        </div>
        <h2 className="text-xl font-bold text-on-surface mb-2">
          {isPaymentOverdue ? "Recording Locked (Payment Overdue)" : "Lecture Recording Unavailable"}
        </h2>
        <p className="text-sm text-on-surface-variant max-w-md mb-6 leading-relaxed">
          {isPaymentOverdue
            ? "This lecture recording is locked because an installment deadline has passed. All recordings and materials from your previously paid periods remain 100% accessible to you."
            : error || "The requested recording could not be found or you do not have permission to view it."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {isPaymentOverdue && (
            <Link
              href="/student/payments"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-xl font-semibold text-sm shadow hover:from-amber-700 hover:to-amber-800 transition-all"
            >
              Go to Payments & Settle Balance
            </Link>
          )}
          <Link
            href="/student/learn"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-surface-container-high text-on-surface rounded-xl font-medium text-sm hover:bg-surface-container-highest transition-colors border border-outline-variant"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Recordings
          </Link>
        </div>
      </div>
    );
  }

  const rec = data.recording;
  const hasVideo = Boolean(vimeoVideoId || rec.file_url);
  const studentName = data.watermark?.student_name || user?.fullName || 'Student';
  const studentId =
    data.watermark?.student_id ||
    data.watermark?.student_code ||
    user?.student?.studentCode ||
    (user?.userId ? `STU-${user.userId}` : '');
  const phoneNumber = data.watermark?.phone_number || user?.phone || '';
  const sidebar = data.module_sidebar;
  const recordingsList = sidebar?.recordings || [];
  const currentIndex = recordingsList.findIndex(
    (item) => String(item.material_id) === String(recordingId)
  );
  const prevRecording = currentIndex > 0 ? recordingsList[currentIndex - 1] : null;
  const nextRecording =
    currentIndex >= 0 && currentIndex < recordingsList.length - 1
      ? recordingsList[currentIndex + 1]
      : null;

  const displayName = user?.fullName || studentName;
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="h-screen bg-surface text-on-surface flex flex-col font-body-md overflow-hidden select-none">
      {/* TopNavBar Header */}
      <header className="bg-surface-container-lowest border-b border-outline-variant flex justify-between items-center w-full px-lg h-16 sticky top-0 z-50 shrink-0">
        <div className="flex items-center gap-md">
          <Link
            href="/student/learn"
            className="text-headline-md font-headline-md text-primary font-bold tracking-tight flex items-center gap-2"
          >
            <ArrowLeft className="w-5 h-5 text-on-surface-variant hover:text-primary transition-colors" />
            <span>MedLMS</span>
          </Link>
        </div>

        <div className="flex-1 max-w-md mx-auto hidden md:block">
          <SearchBar
            value=""
            onChange={(val) => {
              if (val) router.push(`/student/learn?search=${encodeURIComponent(val)}`);
            }}
            placeholder="Search lectures..."
            showShortcutHint={true}
            size="sm"
          />
        </div>

        <div className="flex items-center gap-md">
          <div className="flex items-center gap-2">
            {user?.profileImage ? (
              <img
                src={user.profileImage}
                alt={displayName}
                className="w-8 h-8 rounded-full border border-outline-variant object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-xs">
                {initial}
              </div>
            )}
            <span className="hidden md:inline font-label-md text-label-md text-on-surface font-semibold">
              {displayName}
            </span>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Content Area */}
        <main className="flex-1 flex flex-col md:flex-row overflow-hidden bg-background">
          {/* Video Player & Topic Details Section */}
          <div className="flex-1 flex flex-col h-full overflow-y-auto bg-slate-950 text-slate-100 relative">
            {/* Minimized Video Player Stage */}
            <div className="bg-slate-950/90 px-3 sm:px-6 py-4 sm:py-6 border-b border-slate-800/80 flex flex-col items-center">
              <div
                id="secure-player-container"
                onContextMenu={(e) => e.preventDefault()}
                className="video-container w-full max-w-4xl mx-auto rounded-2xl overflow-hidden shadow-2xl border border-slate-800 bg-black relative select-none"
              >
                {/* Video Element */}
                <div className="w-full aspect-video bg-black relative overflow-hidden group flex items-center justify-center">
                  {/* Single Flash Dynamic Security Watermark */}
                  <div
                    className={`absolute pointer-events-none select-none z-20 transition-opacity duration-200 ${isWatermarkVisible ? 'opacity-100' : 'opacity-0'
                      }`}
                    style={{
                      top: `${watermarkPos.top}%`,
                      left: `${watermarkPos.left}%`,
                    }}
                    aria-hidden="true"
                  >
                    <div className="flex items-center gap-1.5 text-slate-400/40 font-mono text-[11px] sm:text-xs tracking-wider whitespace-nowrap bg-black/30 px-2 py-0.5 rounded backdrop-blur-[1px]">
                      <span className="font-semibold text-slate-300/50">{studentName}</span>
                      {studentId && (
                        <>
                          <span>•</span>
                          <span>ID: {studentId}</span>
                        </>
                      )}
                      {phoneNumber && (
                        <>
                          <span>•</span>
                          <span>{phoneNumber}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {vimeoVideoId ? (
                    <>
                      {/* Vimeo's iframe is added here by the effect above */}
                      <div ref={vimeoHostRef} className="absolute inset-0" />
                      {/* Covers the embed so it cannot be clicked or right-clicked directly; a click plays / pauses */}
                      <div
                        className="absolute inset-0 z-10 cursor-pointer"
                        onClick={togglePlay}
                        onContextMenu={(e) => e.preventDefault()}
                        aria-hidden="true"
                      />
                    </>
                  ) : rec.file_url ? (
                    <video
                      ref={videoRef}
                      src={rec.file_url}
                      poster={rec.thumbnail_url || ''}
                      onTimeUpdate={handleTimeUpdate}
                      onLoadedMetadata={handleLoadedMetadata}
                      onEnded={handleEnded}
                      onContextMenu={(e) => e.preventDefault()}
                      controlsList="nodownload noremoteplayback noplaybackrate"
                      disablePictureInPicture
                      className="w-full h-full object-contain pointer-events-auto"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-slate-400 p-8">
                      <Video className="w-12 h-12 text-slate-600" />
                      <p className="text-sm font-medium">Video file is currently not uploaded or is processing.</p>
                    </div>
                  )}

                  {/* Center Play Overlay Button */}
                  {hasVideo && (
                    <button
                      type="button"
                      onClick={togglePlay}
                      className={`absolute inset-0 m-auto w-16 h-16 bg-primary/80 text-white rounded-full flex items-center justify-center hover:bg-primary transition-transform transform hover:scale-105 duration-300 z-30 cursor-pointer shadow-xl ${isPlaying ? 'opacity-0 hover:opacity-100' : 'opacity-100'
                        }`}
                    >
                      {isPlaying ? (
                        <Pause className="w-8 h-8 fill-white" />
                      ) : (
                        <Play className="w-8 h-8 fill-white ml-1" />
                      )}
                    </button>
                  )}

                  {/* Custom Controls Bar */}
                  {hasVideo && (
                    <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/95 via-black/70 to-transparent p-3 px-4 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-30 no-select">
                      {/* Seek Bar */}
                      <div className="w-full relative flex items-center">
                        <input
                          type="range"
                          min={0}
                          max={duration || rec.duration_secs || 100}
                          value={currentTime}
                          onChange={handleSeek}
                          className="w-full h-1.5 bg-slate-700/60 rounded-full appearance-none cursor-pointer accent-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center justify-between text-slate-200">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={togglePlay}
                            className="hover:text-primary transition-colors cursor-pointer"
                          >
                            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={toggleMute}
                              className="hover:text-primary transition-colors cursor-pointer"
                            >
                              {isMuted || volume === 0 ? (
                                <VolumeX className="w-5 h-5" />
                              ) : (
                                <Volume2 className="w-5 h-5" />
                              )}
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.1}
                              value={isMuted ? 0 : volume}
                              onChange={handleVolumeChange}
                              className="w-16 h-1 bg-slate-700 rounded-full appearance-none cursor-pointer accent-primary"
                            />
                          </div>

                          <span className="font-mono text-xs tabular-nums text-slate-300">
                            {formatTime(currentTime)} / {formatTime(duration || rec.duration_secs || 0)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={toggleFullscreen}
                            className="hover:text-primary transition-colors cursor-pointer"
                          >
                            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Security Banner under video */}
              <div className="mt-3 flex items-center gap-2 text-slate-400 text-[11px] sm:text-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Encrypted Stream • Dynamic Watermark Protected • Anti-Piracy Tracking</span>
              </div>
            </div>

            {/* Topic & Description Content Area */}
            <div className="p-4 sm:p-6 lg:p-8 max-w-4xl w-full mx-auto space-y-6">
              {/* Lecture Topic Header */}
              <div className="space-y-3">
                {/* Badges row */}
                <div className="flex flex-wrap items-center gap-2">
                  {rec.course_name && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/80">
                      <Layers className="w-3 h-3 text-emerald-400" />
                      {rec.course_name}
                    </span>
                  )}
                  {rec.module_name && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-500/30">
                      <BookOpen className="w-3 h-3" />
                      {rec.module_name}
                    </span>
                  )}
                  {rec.is_completed ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      <CheckCircle2 className="w-3 h-3" />
                      Completed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800/80 text-slate-400 border border-slate-700/60">
                      <Clock className="w-3 h-3" />
                      {formatTime(duration || rec.duration_secs)}
                    </span>
                  )}
                </div>

                {/* Lecture Topic Title */}
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-snug">
                  {rec.title}
                </h1>

                {/* Metadata bar & Next/Previous navigation */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      Duration: <strong className="text-slate-200">{formatTime(duration || rec.duration_secs)}</strong>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1.5">
                      Progress: <strong className="text-slate-200">{Math.min(100, Math.round(((currentTime) / (duration || rec.duration_secs || 1)) * 100))}%</strong>
                    </span>
                  </div>

                  {/* Prev / Next controls */}
                  <div className="flex items-center gap-2">
                    {prevRecording && (
                      <Link
                        href={`/student/learn/${prevRecording.material_id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-300 transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        Previous
                      </Link>
                    )}
                    {nextRecording && (
                      <Link
                        href={`/student/learn/${nextRecording.material_id}`}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                      >
                        Next Lecture
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Topic Details & Description Box */}
              <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
                {/* Description Header */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <FileText className="w-3.5 h-3.5" />
                    </div>
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                      Topic Overview & Description
                    </h2>
                  </div>

                  <Link
                    href="/student/practice-questions"
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Practice Related Qs →
                  </Link>
                </div>

                {/* Description Content */}
                <div className="text-sm text-slate-300 leading-relaxed space-y-3 font-normal">
                  {rec.description ? (
                    <p className="whitespace-pre-line">{rec.description}</p>
                  ) : (
                    <p className="text-slate-400 italic">
                      This recording covers comprehensive topic lectures and clinical case discussions for{" "}
                      <span className="text-slate-200 font-semibold">{rec.title}</span>. Follow the curriculum
                      guidelines and review the key clinical concepts carefully.
                    </p>
                  )}
                </div>

                {/* Key Learning Highlights Card */}
                <div className="bg-slate-950/60 rounded-xl p-4 border border-slate-800/70 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    Key Study Guidelines & Objectives
                  </h3>
                  <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
                    <li>Watch the lecture sequentially without skipping to maintain progress verification.</li>
                    <li>Review related high-yield clinical guideline algorithms discussed in this recording.</li>
                    <li>Reinforce learning by completing practice questions in the practice question bank.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sidebar: Module Contents */}
          <aside className="w-full md:w-80 bg-surface-container-lowest border-l border-outline-variant flex flex-col shrink-0 h-[400px] md:h-full">
            <div className="p-md border-b border-outline-variant">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                Module Recordings
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-md flex flex-col gap-sm">
              {sidebar?.recordings && sidebar.recordings.length > 0 ? (
                sidebar.recordings.map((item) => {
                  const isActive = item.is_active || String(item.material_id) === String(recordingId);
                  return (
                    <div
                      key={item.material_id}
                      onClick={() => router.push(`/student/learn/${item.material_id}`)}
                      className={`group flex gap-sm p-2 rounded-xl border transition-all relative overflow-hidden cursor-pointer ${isActive
                          ? 'border-primary bg-primary/5 shadow-sm'
                          : 'border-transparent hover:border-outline-variant hover:bg-surface-container-low'
                        }`}
                    >
                      <div className="w-24 h-16 bg-slate-900 rounded-lg flex-shrink-0 relative overflow-hidden flex items-center justify-center">
                        {item.thumbnail_url ? (
                          <img
                            src={item.thumbnail_url}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Video className="w-6 h-6 text-slate-600" />
                        )}
                        {item.duration_label && (
                          <div className="absolute bottom-1 right-1 bg-black/75 px-1 rounded text-white font-mono text-[10px]">
                            {item.duration_label}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col flex-1 justify-center min-w-0">
                        <h3
                          className={`font-label-md text-label-md line-clamp-2 pr-2 text-xs leading-snug ${isActive ? 'text-primary font-bold' : 'text-on-surface group-hover:text-primary font-medium'
                            }`}
                        >
                          {item.title}
                        </h3>
                        {item.is_completed && (
                          <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Completed</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-xs text-on-surface-variant">
                  No other recordings in this module.
                </div>
              )}
            </div>

            {/* Sidebar Footer: Module Progress */}
            {sidebar && (
              <div className="p-md border-t border-outline-variant bg-surface mt-auto">
                <div className="flex justify-between items-center mb-xs">
                  <span className="font-label-md text-label-md text-on-surface font-semibold">
                    Module Progress
                  </span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant font-mono">
                    {sidebar.completed_count ?? 0} / {sidebar.total_count ?? 0}
                  </span>
                </div>
                {/* Progress Bar */}
                <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all rounded-full"
                    style={{ width: `${sidebar.progress_pct ?? 0}%` }}
                  ></div>
                </div>
                <div className="font-body-sm text-body-sm text-on-surface-variant mt-2 text-center text-xs">
                  {sidebar.completed_count ?? 0} of {sidebar.total_count ?? 0} lectures completed
                </div>
              </div>
            )}
          </aside>
        </main>
      </div>
    </div>
  );
}
