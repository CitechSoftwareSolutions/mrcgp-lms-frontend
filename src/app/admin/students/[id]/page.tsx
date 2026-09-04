"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  getFinalMockStatusApi,
  resetFinalMockAccessApi,
  FinalMockStatus,
} from "@/lib/mockExams/api";
import { getCourses, Course } from "@/lib/api";
import {
  User,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Lock,
  Award,
  ArrowLeft,
  Loader2,
  ShieldAlert,
  GraduationCap,
} from "lucide-react";

export default function AdminStudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const studentId = Number(resolvedParams.id);

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number>(1);
  const [status, setStatus] = useState<FinalMockStatus | null>(null);
  const [loading, setLoading] = useState(true);

  // Reset confirmation modal & submitting
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    getCourses().then((list) => {
      setCourses(list);
      if (list.length > 0) setSelectedCourseId(list[0].course_id);
    });
  }, []);

  const fetchStatus = () => {
    if (!selectedCourseId) return;
    setLoading(true);
    getFinalMockStatusApi(studentId, selectedCourseId)
      .then((data) => setStatus(data))
      .catch((err) => console.warn("Failed to fetch student final mock status:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStatus();
  }, [selectedCourseId, studentId]);

  const handleConfirmReset = async () => {
    setResetting(true);
    setToast(null);

    try {
      const updated = await resetFinalMockAccessApi(studentId, selectedCourseId);
      setStatus(updated);
      setShowConfirmModal(false);
      setToast({
        type: "success",
        message: "Student's final mock attempts have been successfully reset to 0 (3 fresh attempts granted).",
      });
      setTimeout(() => setToast(null), 4000);
    } catch (err: any) {
      setToast({
        type: "error",
        message: err.message || "Failed to reset final mock attempts",
      });
    } finally {
      setResetting(false);
    }
  };

  return (
    <main className="flex-1 p-6 md:p-10 max-w-5xl mx-auto w-full min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 p-4 rounded-2xl border shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 ${
            toast.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600" />
          )}
          <span className="text-xs font-bold">{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/students"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-600 transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Students
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
              <User className="w-5 h-5" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Student #{studentId} Profile & Examination Status
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage assessment eligibility, inspect final mock attempt quotas, and grant retry resets.
          </p>
        </div>

        {/* Course Filter */}
        {courses.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Course:</span>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(Number(e.target.value))}
              className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            >
              {courses.map((c) => (
                <option key={c.course_id} value={c.course_id}>
                  {c.course_name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-16 text-center text-slate-400 space-y-2">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
          <p className="text-xs font-semibold">Loading student assessment status...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Final Mock Status Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-2xl">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Final Mock Exam Qualification Status
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tracks student qualification toward sitting the official Final Assessment.
                  </p>
                </div>
              </div>

              {status?.is_eligible ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <CheckCircle2 className="w-4 h-4" /> Eligible for Final Exam
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  <Lock className="w-4 h-4" /> Not Yet Qualified
                </span>
              )}
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700/80">
                <p className="text-xs text-slate-500 font-semibold">Attempts Used</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {status?.attempts_used ?? 0} <span className="text-sm font-normal text-slate-400">/ {status?.max_attempts ?? 3}</span>
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {status ? Math.max(status.max_attempts - status.attempts_used, 0) : 3} attempts remaining
                </p>
              </div>

              <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700/80">
                <p className="text-xs text-slate-500 font-semibold">Required Cutoff</p>
                <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
                  {status?.cutoff_marks ?? 70}%
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Benchmark score to unlock Final Assessment
                </p>
              </div>

              <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700/80">
                <p className="text-xs text-slate-500 font-semibold">Last Reset</p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-2">
                  {status?.last_reset_at
                    ? new Date(status.last_reset_at).toLocaleDateString()
                    : "Never reset"}
                </p>
              </div>
            </div>

            {/* Reset Action */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-slate-500">
                <p className="font-semibold text-slate-700 dark:text-slate-300">Grant Additional Attempts</p>
                <p className="text-[11px] mt-0.5">
                  Resetting attempts gives the student 3 fresh attempts without removing earned qualification.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-md shadow-rose-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto"
              >
                <RotateCcw className="w-4 h-4" /> Reset Attempts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-50 dark:bg-rose-950 text-rose-600 rounded-2xl">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Reset Final Mock Attempts?
                </h3>
                <p className="text-xs text-slate-500">Student #{studentId}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This will reset the student's used attempt counter back to <strong>0 of 3</strong> for this course, granting a fresh set of 3 attempts.
              <br /><br />
              <strong>Note:</strong> If the student has already earned final exam eligibility, their eligibility will <strong>NOT</strong> be revoked.
            </p>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleConfirmReset}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {resetting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Resetting...
                  </>
                ) : (
                  "Confirm Reset"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
