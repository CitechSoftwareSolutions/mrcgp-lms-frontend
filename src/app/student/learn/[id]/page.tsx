'use client';

import React, { useEffect, useState, useRef, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchStudentRecordingByIdApi,
  saveStudentRecordingProgressApi,
  SinglePlayerResponse,
} from '@/lib/student-recordings-api';
import { authStorage } from '@/lib/auth-api';
import SearchBar from '@/components/common/SearchBar';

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

  // Data state
  const [data, setData] = useState<SinglePlayerResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<ReturnType<typeof authStorage.getUser>>(null);

  // Flash watermark state: appears in random places across the player
  const [watermarkPos, setWatermarkPos] = useState<{ top: number; left: number }>({ top: 12, left: 10 });
  const [isWatermarkVisible, setIsWatermarkVisible] = useState<boolean>(true);

  useEffect(() => {
    setCurrentUser(authStorage.getUser());

    // Immediately pick an initial random place
    let currentZone = -1;
    const initial = getRandomWatermarkPosition(-1);
    currentZone = initial.nextZone;
    setWatermarkPos(initial.pos);

    // Flash and appear at a new random place across the video player periodically
    const interval = setInterval(() => {
      setIsWatermarkVisible(false); // flash out
      setTimeout(() => {
        const next = getRandomWatermarkPosition(currentZone);
        currentZone = next.nextZone;
        setWatermarkPos(next.pos);
        setIsWatermarkVisible(true); // flash in at new random place
      }, 200);
    }, 3500);

    return () => clearInterval(interval);
  }, []);

  // Video Player Controls state
  const videoRef = useRef<HTMLVideoElement | null>(null);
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
      try {
        const res = await fetchStudentRecordingByIdApi(recordingId);
        setData(res);
        if (res.recording.watched_secs) {
          setCurrentTime(res.recording.watched_secs);
          setMaxWatchedSecs(res.recording.watched_secs);
        }
      } catch (err) {
        console.error('Failed to load recording player:', err);
      } finally {
        setLoading(false);
      }
    }
    loadRecordingData();
  }, [recordingId]);

  // Security: Prevent right-click, text selection, screenshots, and keyboard inspect/save/print shortcuts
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
          } catch {}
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

  // Sync Video Time & Progress
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const curr = videoRef.current.currentTime;
    setCurrentTime(curr);

    if (curr > maxWatchedSecs) {
      setMaxWatchedSecs(curr);
    }

    // Save progress periodically every 10 seconds or near end
    if (Math.floor(curr) % 10 === 0 && data?.recording) {
      const isCompleted = curr >= (videoRef.current.duration || 1) - 5;
      saveStudentRecordingProgressApi(recordingId, {
        watched_secs: curr,
        is_completed: isCompleted,
      });
    }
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
    if (!videoRef.current) return;
    const targetTime = Number(e.target.value);

    // Limit skipping ahead if first watch is not completed
    if (!data?.recording.is_completed && targetTime > maxWatchedSecs + 5) {
      alert('Skipping ahead is limited until first watch is complete.');
      return;
    }

    videoRef.current.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  // Volume control
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
      setIsMuted(val === 0);
    }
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

  // Format Time Helper
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="h-screen bg-inverse-surface flex items-center justify-center text-inverse-on-surface">
        <div className="flex items-center gap-2 font-body-md">
          <span className="material-symbols-outlined animate-spin text-[24px]">progress_activity</span>
          <span>Loading secure video player...</span>
        </div>
      </div>
    );
  }

  const rec = data?.recording;
  const studentName = data?.watermark?.student_name || currentUser?.fullName || 'Nethmi Perera';
  const studentId = data?.watermark?.student_id || data?.watermark?.student_code || currentUser?.student?.studentCode || (currentUser?.userId ? `STU-${currentUser.userId}` : '2026-MED-042');
  const phoneNumber = data?.watermark?.phone_number || currentUser?.phone || '+44 7700 900077';
  const sidebar = data?.module_sidebar;

  return (
    <div className="h-full bg-surface text-on-surface flex flex-col font-body-md overflow-hidden select-none">
      {/* TopNavBar Header */}
      <header className="bg-surface-container-lowest border-b border-outline-variant flex justify-between items-center w-full px-lg h-16 sticky top-0 z-50 shrink-0">
        <div className="flex items-center gap-md">
          <Link href="/student/learn" className="text-headline-md font-headline-md text-primary font-bold tracking-tight">
            MedLMS
          </Link>
        </div>
        <div className="flex-1 max-w-md mx-auto hidden md:block">
          <SearchBar
            value=""
            onChange={(val) => {
              if (val) router.push(`/student/learn?search=${encodeURIComponent(val)}`);
            }}
            placeholder="Search recordings..."
            showShortcutHint={true}
            size="sm"
          />
        </div>
        <div className="flex items-center gap-md">
          <button className="p-sm text-on-surface-variant hover:bg-surface-container-low transition-colors rounded-full cursor-pointer">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDDl_qDdLQT1S22VI0HbbpiNMJcDxzq_7GreFTJ5X_Dxqz8o-PCoiD9LTdwc2FoJ3npArIbWKopS-Oo2D-w6YbVOyk37KYWli7iky4Fm9L4qbo137DFoLZ6AYVO5-jVHzp9YY8Rq4ZJDVCfX02HnaYQUVTdTHO2Hq4FLIReQkEyWP0F_w6p8YaafGkGZjfyvLPKqyfum-ZB_cMiSJ8EgkJSJllmJmpVoR_V7fBQmVhUkxH52rAS9dR9"
            alt="Student profile"
            className="w-8 h-8 rounded-full border border-outline-variant object-cover"
          />
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Content Area */}
        <main className="flex-1 flex flex-col md:flex-row overflow-hidden bg-background">
          {/* Video Player Section (Theater Mode) */}
          <div className="flex-1 flex flex-col h-full overflow-y-auto bg-inverse-surface text-inverse-on-surface relative">
            {/* Video Header */}
            <div className="p-lg shrink-0 border-b border-surface-variant/20 z-20">
              <div className="font-label-md text-label-md text-primary-fixed-dim uppercase tracking-wider mb-xs">
                {rec?.module_name || 'Module 04: Cardiovascular Medicine'}
              </div>
              <h1 className="font-display-lg text-display-lg text-on-tertiary">
                {rec?.title || 'Hypertension Assessment and Management'}
              </h1>
            </div>

            {/* Video Container */}
            <div
              id="secure-player-container"
              onContextMenu={(e) => e.preventDefault()}
              className="video-container flex-1 flex flex-col justify-center items-center w-full relative bg-black select-none"
            >
              {/* Video Element */}
              <div className="w-full aspect-video bg-black max-h-full flex items-center justify-center relative overflow-hidden group">
                {/* Single Flash Security Watermark - Low Opacity Ash Color (ID, Phone, Name) */}
                <div
                  className={`absolute pointer-events-none select-none z-20 transition-opacity duration-200 ${
                    isWatermarkVisible ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{
                    top: `${watermarkPos.top}%`,
                    left: `${watermarkPos.left}%`,
                  }}
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1.5 text-[#b2babb]/50 font-mono text-[11px] sm:text-xs tracking-wider whitespace-nowrap">
                    <span className="font-semibold text-[#b2babb]/60">{studentName}</span>
                    <span>•</span>
                    <span>ID: {studentId}</span>
                    <span>•</span>
                    <span>{phoneNumber}</span>
                  </div>
                </div>

                <video
                  ref={videoRef}
                  src={rec?.file_url || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'}
                  poster={rec?.thumbnail_url || ''}
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onEnded={() => {
                    setIsPlaying(false);
                    if (rec) {
                      saveStudentRecordingProgressApi(recordingId, {
                        watched_secs: duration,
                        is_completed: true,
                      });
                    }
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  controlsList="nodownload noremoteplayback noplaybackrate"
                  disablePictureInPicture
                  className="w-full h-full object-contain pointer-events-auto"
                />

                {/* Center Play Overlay Button */}
                <button
                  type="button"
                  onClick={togglePlay}
                  className={`absolute inset-0 m-auto w-16 h-16 bg-primary-container/80 text-on-primary rounded-full flex items-center justify-center hover:bg-primary-container transition-transform transform hover:scale-105 duration-300 z-30 ${
                    isPlaying ? 'opacity-0 hover:opacity-100' : 'opacity-100'
                  }`}
                >
                  <span className="material-symbols-outlined !text-4xl">
                    {isPlaying ? 'pause' : 'play_arrow'}
                  </span>
                </button>

                {/* Custom Controls Bar */}
                <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/90 via-black/60 to-transparent p-sm px-md flex flex-col gap-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-30 no-select">
                  {/* Seek Bar */}
                  <div className="w-full relative flex items-center">
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      value={currentTime}
                      onChange={handleSeek}
                      className="w-full h-1 bg-surface-variant/30 rounded-full appearance-none cursor-pointer accent-primary-container focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between text-on-tertiary">
                    <div className="flex items-center gap-md">
                      <button
                        type="button"
                        onClick={togglePlay}
                        className="hover:text-primary-fixed-dim transition-colors"
                      >
                        <span className="material-symbols-outlined">
                          {isPlaying ? 'pause' : 'play_arrow'}
                        </span>
                      </button>
                      <div className="flex items-center gap-sm">
                        <button
                          type="button"
                          onClick={() => {
                            if (videoRef.current) {
                              videoRef.current.muted = !isMuted;
                              setIsMuted(!isMuted);
                            }
                          }}
                          className="hover:text-primary-fixed-dim transition-colors"
                        >
                          <span className="material-symbols-outlined">
                            {isMuted || volume === 0 ? 'volume_off' : 'volume_up'}
                          </span>
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.1}
                          value={isMuted ? 0 : volume}
                          onChange={handleVolumeChange}
                          className="w-16 h-1 bg-surface-variant/50 rounded-full appearance-none cursor-pointer accent-primary-container"
                        />
                      </div>
                      <span className="font-label-sm text-label-sm tabular-nums">
                        {formatTime(currentTime)} / {formatTime(duration || rec?.duration_secs || 2700)}
                      </span>
                    </div>
                    <div className="flex items-center gap-md">
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="hover:text-primary-fixed-dim transition-colors"
                      >
                        <span className="material-symbols-outlined">
                          {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Info Banner (Interaction Restriction) */}
            <div className="p-sm bg-error-container/10 border-t border-error/20 flex items-center justify-center gap-sm text-error shrink-0 z-20">
              <span className="material-symbols-outlined text-sm">info</span>
              <span className="font-body-sm text-body-sm">
                Skipping ahead is limited until first watch is complete • Protected Content (No Download/Share)
              </span>
            </div>
          </div>

          {/* Right Sidebar: Module Contents */}
          <aside className="w-full md:w-80 bg-surface-container-lowest border-l border-outline-variant flex flex-col shrink-0 h-[409px] md:h-full">
            <div className="p-md border-b border-outline-variant">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Module Recordings</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-md flex flex-col gap-sm">
              {sidebar?.recordings.map((item) => {
                const isActive = item.is_active || String(item.material_id) === String(recordingId);
                return (
                  <div
                    key={item.material_id}
                    onClick={() => router.push(`/student/learn/${item.material_id}`)}
                    className={`group flex gap-sm p-sm rounded-lg border transition-colors relative overflow-hidden cursor-pointer ${
                      isActive
                        ? 'border-primary bg-surface-container-low'
                        : 'border-transparent hover:border-outline-variant hover:bg-surface-container-lowest'
                    }`}
                  >
                    {isActive && <div className="absolute inset-0 bg-primary/5 pointer-events-none"></div>}
                    <div className="w-24 h-16 bg-surface-variant rounded flex-shrink-0 relative overflow-hidden">
                      <img
                        src={
                          item.thumbnail_url ||
                          'https://lh3.googleusercontent.com/aida-public/AB6AXuCI485mo4TFEg5OWz7WUhqgCaoCUOoe_-2Ss-zlghmvM99suUWlVIObv_JoENY77HmQLQU4-z5SYAJvloq3iYG4v3oPi_5QjRsxyEACxiSYN-qdn32QZDITrDFT-lv_QEWWbuphPn9asFth1XZD1KNXWeR58u24KF4-S_RSJXMaI9tz-kbualSQtLl_SZDSyI9wxE12NuOiBl0ag_hAyJGQtC4kct_Se3cnYX_dBMxW6JXa9ZRXJHW-'
                        }
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-1 right-1 bg-black/70 px-1 rounded text-white font-label-sm text-[10px]">
                        {item.duration_label}
                      </div>
                    </div>
                    <div className="flex flex-col flex-1 justify-center">
                      <h3
                        className={`font-label-md text-label-md line-clamp-2 pr-4 ${
                          isActive ? 'text-on-surface font-semibold' : 'text-on-surface-variant group-hover:text-on-surface'
                        }`}
                      >
                        {item.title}
                      </h3>
                      {item.is_completed && (
                        <span className="material-symbols-outlined absolute top-sm right-sm text-primary">
                          check_circle
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sidebar Footer */}
            <div className="p-md border-t border-outline-variant bg-surface mt-auto">
              <div className="flex justify-between items-center mb-xs">
                <span className="font-label-md text-label-md text-on-surface">Module Progress</span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  {sidebar?.completed_count || 3} of {sidebar?.total_count || 8}
                </span>
              </div>
              {/* Progress Bar */}
              <div className="w-full h-2 bg-secondary-container rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${sidebar?.progress_pct || 37.5}%` }}
                ></div>
              </div>
              <div className="font-body-sm text-body-sm text-on-surface-variant mt-sm text-center">
                {sidebar?.completed_count || 3} of {sidebar?.total_count || 8} recordings completed
              </div>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}
