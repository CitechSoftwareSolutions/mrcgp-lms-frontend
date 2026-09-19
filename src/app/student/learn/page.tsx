'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchStudentRecordingsApi,
  StudentRecordingItem,
} from '@/lib/student-recordings-api';
import { useAuth } from '@/context/AuthContext';
import SearchBar from '@/components/common/SearchBar';
import { Video, Play, Lock, AlertCircle, Sparkles } from 'lucide-react';

export default function StudentLearnDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();

  // State
  const [recordings, setRecordings] = useState<StudentRecordingItem[]>([]);
  const [studentName, setStudentName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [activeTab, setActiveTab] = useState<string>('All Modules');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStudentRecordingsApi({
        search: searchQuery,
      });
      setRecordings(res.recordings || []);
      if (res.student_name) {
        setStudentName(res.student_name);
      }
    } catch (err: any) {
      console.error('Failed to load student recordings:', err);
      setError(err?.message || 'Failed to load recordings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchQuery]);

  // Extract unique module tabs dynamically from fetched recordings
  const moduleTabs = useMemo(() => {
    const modules = new Set<string>();
    recordings.forEach((r) => {
      if (r.module_name && r.module_name.trim()) {
        modules.add(r.module_name.trim());
      }
    });
    return ['All Modules', ...Array.from(modules)];
  }, [recordings]);

  // Filter recordings by selected module tab
  const filteredRecordings = useMemo(() => {
    if (activeTab === 'All Modules') return recordings;
    return recordings.filter((r) => r.module_name === activeTab);
  }, [recordings, activeTab]);

  const handleCardClick = (rec: StudentRecordingItem) => {
    if (rec.is_locked) {
      alert('This recording is locked. Please complete the previous module requirement to unlock.');
      return;
    }
    router.push(`/student/learn/${rec.material_id}`);
  };

  const displayName = user?.fullName || studentName || 'Student';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background min-h-screen">
      {/* TopNavBar */}
      <header className="bg-surface-container-lowest border-b border-outline-variant flex justify-between items-center w-full px-lg h-16 sticky top-0 z-50 shrink-0">
        <div className="flex items-center gap-md">
          <button className="md:hidden p-xs text-on-surface-variant hover:bg-surface-container-low rounded-full">
            <span className="material-symbols-outlined">menu</span>
          </button>
          <div className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-xs">
            <Link className="hover:text-primary transition-colors font-medium" href="/student/dashboard">
              Dashboard
            </Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface-variant">
              {activeTab === 'All Modules' ? 'All Modules' : activeTab}
            </span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-label-md text-label-md font-bold">Lectures</span>
          </div>
        </div>

        <div className="flex items-center gap-md">
          <div className="w-64 md:w-80 hidden sm:block">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search lectures..."
              showShortcutHint={true}
              size="sm"
            />
          </div>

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

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-md md:p-lg lg:p-xl flex flex-col gap-lg max-w-[1280px] mx-auto w-full">
        <div className="flex flex-col gap-xs">
          <h1 className="font-display-lg text-display-lg text-on-surface m-0 tracking-tight font-bold">
            Lecture Recordings
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Access your course lectures, clinical presentations, and revision materials.
          </p>
        </div>

        {/* Dynamic Filter Tabs */}
        {moduleTabs.length > 1 && (
          <div className="flex items-center gap-md overflow-x-auto pb-sm border-b border-outline-variant scrollbar-hide">
            {moduleTabs.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`font-label-md text-label-md px-sm py-xs whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'text-primary font-bold border-b-2 border-primary'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        )}

        {/* Bento Grid / Cards */}
        {loading ? (
          <div className="py-20 text-center text-secondary font-body-md">
            <div className="flex flex-col items-center justify-center gap-3">
              <span className="material-symbols-outlined animate-spin text-[32px] text-primary">
                progress_activity
              </span>
              <span className="text-on-surface-variant">Loading recordings...</span>
            </div>
          </div>
        ) : error ? (
          <div className="p-lg bg-error-container/10 border border-error/20 rounded-xl flex items-center gap-md text-error">
            <AlertCircle className="w-6 h-6 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-sm">Failed to load recordings</h3>
              <p className="text-xs text-on-surface-variant mt-0.5">{error}</p>
            </div>
          </div>
        ) : filteredRecordings.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-4 bg-surface-container-lowest rounded-2xl border border-outline-variant p-8">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <Video className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-on-surface">No recordings found</h3>
              <p className="text-sm text-on-surface-variant mt-1 max-w-sm">
                {searchQuery
                  ? `No video recordings matching "${searchQuery}". Try another search term.`
                  : activeTab !== 'All Modules'
                  ? `No recordings found under ${activeTab}.`
                  : 'There are no lecture materials available for this course yet.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-lg">
            {filteredRecordings.map((rec) => {
              if (rec.is_locked) {
                // Locked / Restricted Card
                return (
                  <div
                    key={rec.material_id}
                    onClick={() => handleCardClick(rec)}
                    className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col cursor-not-allowed opacity-80 group shadow-sm"
                  >
                    <div className="relative w-full aspect-video bg-slate-900 overflow-hidden flex items-center justify-center">
                      {rec.thumbnail_url ? (
                        <img
                          src={rec.thumbnail_url}
                          alt={rec.title}
                          className="w-full h-full object-cover grayscale opacity-40"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center opacity-40">
                          <Video className="w-12 h-12 text-slate-500" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px]">
                        <div className="w-10 h-10 bg-surface/90 rounded-full flex items-center justify-center border border-outline-variant mb-xs shadow-sm">
                          <Lock className="w-4 h-4 text-on-surface-variant" />
                        </div>
                        <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface/90 px-2.5 py-1 rounded-full border border-outline-variant font-semibold">
                          Access restricted
                        </span>
                      </div>
                    </div>
                    <div className="p-md flex flex-col gap-sm flex-1">
                      {rec.module_name && (
                        <div className="flex items-center gap-xs">
                          <span className="bg-surface-container-highest px-2 py-0.5 rounded text-xs font-medium text-on-surface-variant">
                            {rec.module_name}
                          </span>
                        </div>
                      )}
                      <h3 className="font-headline-sm text-headline-sm text-on-surface-variant line-clamp-2">
                        {rec.title}
                      </h3>
                      <div className="mt-auto pt-sm">
                        <p className="font-body-sm text-body-sm text-on-surface-variant">
                          Complete prerequisite module requirements to unlock.
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }

              // Active Playable Cards
              return (
                <div
                  key={rec.material_id}
                  onClick={() => handleCardClick(rec)}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col group cursor-pointer hover:shadow-md hover:border-primary/40 transition-all duration-300"
                >
                  <div className="relative w-full aspect-video bg-slate-900 overflow-hidden flex items-center justify-center">
                    {rec.thumbnail_url ? (
                      <img
                        src={rec.thumbnail_url}
                        alt={rec.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 via-slate-900 to-primary/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                        <Video className="w-12 h-12 text-primary/40" />
                      </div>
                    )}

                    {/* Play Overlay */}
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="w-12 h-12 bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                        <Play className="w-6 h-6 text-white ml-0.5 fill-white" />
                      </div>
                    </div>

                    {rec.duration_label && (
                      <div className="absolute bottom-2 right-2 bg-black/75 text-white font-mono text-[11px] px-2 py-0.5 rounded backdrop-blur-sm">
                        {rec.duration_label}
                      </div>
                    )}
                  </div>

                  <div className="p-md flex flex-col gap-sm flex-1">
                    <div className="flex items-center gap-xs flex-wrap">
                      {rec.module_name && (
                        <span className="bg-surface-container-high px-2 py-0.5 rounded text-xs font-semibold text-on-surface-variant">
                          {rec.module_name}
                        </span>
                      )}
                      {rec.category && (
                        <span className="bg-surface-container-high px-2 py-0.5 rounded text-xs text-on-surface-variant">
                          {rec.category}
                        </span>
                      )}
                    </div>

                    <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold line-clamp-2 group-hover:text-primary transition-colors">
                      {rec.title}
                    </h3>

                    <div className="mt-auto pt-sm flex flex-col gap-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {rec.watched_pct > 0 ? `Watched ${rec.watched_pct}%` : 'Not started'}
                        </span>
                        {rec.watched_pct > 0 && (
                          <span className="font-label-sm text-label-sm text-primary font-bold flex items-center gap-1">
                            Resume
                          </span>
                        )}
                      </div>
                      <div className="w-full h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${rec.watched_pct}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
