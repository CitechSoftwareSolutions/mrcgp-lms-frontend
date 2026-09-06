'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchStudentRecordingsApi,
  StudentRecordingItem,
} from '@/lib/student-recordings-api';
import SearchBar from '@/components/common/SearchBar';

export default function StudentLearnDashboardPage() {
  const router = useRouter();

  // State
  const [recordings, setRecordings] = useState<StudentRecordingItem[]>([]);
  const [studentName, setStudentName] = useState<string>('Nethmi Perera');
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [activeTab, setActiveTab] = useState<string>('Module 4');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchStudentRecordingsApi({
        search: searchQuery,
      });
      setRecordings(res.recordings);
      if (res.student_name) setStudentName(res.student_name);
    } catch (err) {
      console.error('Failed to load student recordings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchQuery]);

  const handleCardClick = (rec: StudentRecordingItem) => {
    if (rec.is_locked) {
      alert('This recording is locked. Please complete the previous assessment to unlock.');
      return;
    }
    router.push(`/student/learn/${rec.material_id}`);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background min-h-screen">
      {/* TopNavBar */}
      <header className="bg-surface-container-lowest border-b border-outline-variant flex justify-between items-center w-full px-lg h-16 sticky top-0 z-50 shrink-0">
        <div className="flex items-center gap-md">
          <button className="md:hidden p-xs text-on-surface-variant hover:bg-surface-container-low rounded-full">
            <span className="material-symbols-outlined">menu</span>
          </button>
          <div className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-xs">
            <Link className="hover:text-primary transition-colors" href="/student/dashboard">
              Home
            </Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="hover:text-primary transition-colors">Module 04</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-label-md text-label-md font-bold">Recordings</span>
          </div>
        </div>
        <div className="flex items-center gap-md">
          <div className="w-64 md:w-80 hidden sm:block">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search recordings..."
              showShortcutHint={true}
              size="sm"
            />
          </div>
          <button className="p-xs text-on-surface-variant hover:bg-surface-container-low rounded-full relative transition-colors cursor-pointer active:scale-95">
            <span className="material-symbols-outlined">notifications</span>
            <span className="absolute top-1 right-1 w-2 h-2 bg-error rounded-full"></span>
          </button>
          <div className="flex items-center gap-2">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBo30KrZa12HBYpk-bv7l2-t77qB1BAALDqmAGbilmOkJeBdpJas65R6qPIJZr2-qu5jel4oERJrT28YeK4_0mEARNK8K9lBz0_4WQLsa0e489DFrO1eo1zv104hALX3hQ6eLpIZs_Wq2txOojar0J4z_BCykCRAcGKMgAtP7uPejuV15NUa1Z5W9uAmovog46jnQaKhot4oSSUp3QRE8Pv7xf1hKZ5ili0IqR5rWuEoE8PVMcQIkRt"
              alt="Medical student profile"
              className="w-8 h-8 rounded-full border border-outline-variant object-cover"
            />
            <span className="hidden md:inline font-label-md text-label-md text-on-surface font-semibold">
              {studentName}
            </span>
          </div>
        </div>
      </header>

      {/* Scrollable Canvas */}
      <main className="flex-1 overflow-y-auto p-md md:p-lg lg:p-xl flex flex-col gap-lg max-w-[1280px] mx-auto w-full">
        <div className="flex flex-col gap-sm">
          <h2 className="font-display-lg text-display-lg text-on-surface m-0">Lecture Recordings</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Review clinical presentations and comprehensive medical lectures.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-md overflow-x-auto pb-sm border-b border-outline-variant scrollbar-hide">
          {['All Modules', 'Module 1', 'Module 2', 'Module 3', 'Module 4'].map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`font-label-md text-label-md px-sm py-xs whitespace-nowrap transition-colors ${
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

        {/* Bento Grid / Cards */}
        {loading ? (
          <div className="py-16 text-center text-secondary font-body-md">
            <div className="flex items-center justify-center gap-2">
              <span className="material-symbols-outlined animate-spin text-[24px]">progress_activity</span>
              <span>Loading recordings...</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-lg">
            {recordings.map((rec) => {
              if (rec.is_locked) {
                // Card 3: Locked / Restricted
                return (
                  <div
                    key={rec.material_id}
                    onClick={() => handleCardClick(rec)}
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden flex flex-col cursor-not-allowed opacity-90 group"
                  >
                    <div className="relative w-full aspect-video bg-surface-container-highest overflow-hidden">
                      <div
                        className="w-full h-full bg-cover bg-center grayscale opacity-50"
                        style={{
                          backgroundImage: `url('${
                            rec.thumbnail_url ||
                            'https://lh3.googleusercontent.com/aida-public/AB6AXuAcpjxcUWNLgtt2N4_IGQeRhlE9yU2EIBpm8rJP1_sdlQItiQqWT4W318PooSXUYiBCAOxQy4V9ToVGFuyDy6UjE0w1OFMAFxF-ZDoW1nc_TwSqKotvIxDNdZlQtvIhiIo-r3n9FZYNGJ2tPdEt0oJr8TH2tGlSPSG06iCUfwBNOpHfKnolWnp4mm5kot0icsnTYsluzq_8zNEgOVv1pOqE-qbKyFI6jl-3MIKn3rbrKExzqGdipQiF'
                          }')`,
                        }}
                      ></div>
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface-variant/40 backdrop-blur-[2px]">
                        <div className="w-10 h-10 bg-surface rounded-full flex items-center justify-center border border-outline-variant mb-xs shadow-sm">
                          <span className="material-symbols-outlined text-on-surface-variant text-[20px]">lock</span>
                        </div>
                        <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface px-2 py-1 rounded border border-outline-variant font-semibold">
                          Access restricted
                        </span>
                      </div>
                    </div>
                    <div className="p-md flex flex-col gap-sm flex-1 opacity-70">
                      <div className="flex items-center gap-xs">
                        <span className="bg-surface-container-highest px-2 py-1 rounded font-label-sm text-label-sm text-on-surface-variant">
                          {rec.module_name}
                        </span>
                      </div>
                      <h3 className="font-headline-sm text-headline-sm text-on-surface-variant line-clamp-2">
                        {rec.title}
                      </h3>
                      <div className="mt-auto pt-sm">
                        <p className="font-body-sm text-body-sm text-on-surface-variant">
                          Complete previous assessment to unlock.
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }

              // Active Cards (Partially Watched or New)
              return (
                <div
                  key={rec.material_id}
                  onClick={() => handleCardClick(rec)}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden flex flex-col group cursor-pointer hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)] transition-all duration-300"
                >
                  <div className="relative w-full aspect-video bg-surface-container-low overflow-hidden">
                    <div
                      className="w-full h-full bg-cover bg-center group-hover:scale-105 transition-transform duration-500"
                      style={{
                        backgroundImage: `url('${
                          rec.thumbnail_url ||
                          'https://lh3.googleusercontent.com/aida-public/AB6AXuDihmQaUPePgCcCvbWX-YwQ7sDM9jjIMnHvTnWUE-cG4xN7uiey4zBnvkFccfpcq7ifUDUmV_wtp9jywikeuzKkjlvyIvn2vicAyX1dGPXVnkD7jQXIRSacEht6nxx_ZjEFcY8M4Xk_ak7hWpj_B4kNfkkkCItQC0ZDb4DPHRXv8POkcoF2nrQkykH2j4WzMC2gKIyIiIbFr4y9nA5lPZQ6nbIj-pZay5OYukqD7E-y3Q8St6mjF4C6'
                        }')`,
                      }}
                    ></div>
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="w-12 h-12 bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center">
                        <span className="material-symbols-outlined text-white text-[32px] ml-1">play_arrow</span>
                      </div>
                    </div>
                    <div className="absolute bottom-sm right-sm bg-black/70 text-white font-label-sm text-label-sm px-2 py-1 rounded backdrop-blur-sm">
                      {rec.duration_label}
                    </div>
                  </div>
                  <div className="p-md flex flex-col gap-sm flex-1">
                    <div className="flex items-center gap-xs">
                      <span className="bg-surface-container-high px-2 py-1 rounded font-label-sm text-label-sm text-on-surface-variant font-semibold">
                        {rec.module_name}
                      </span>
                      <span className="bg-surface-container-high px-2 py-1 rounded font-label-sm text-label-sm text-on-surface-variant">
                        {rec.category}
                      </span>
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface line-clamp-2">{rec.title}</h3>
                    <div className="mt-auto pt-sm flex flex-col gap-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {rec.watched_pct > 0 ? `Watched ${rec.watched_pct}%` : 'Not started'}
                        </span>
                        {rec.watched_pct > 0 && (
                          <span className="font-label-sm text-label-sm text-primary font-bold">Resume</span>
                        )}
                      </div>
                      <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-container rounded-full"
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
