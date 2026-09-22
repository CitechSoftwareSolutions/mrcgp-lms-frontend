"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createMockExamApi,
  getFinalMockStatusApi,
  FinalMockStatus,
} from "@/lib/mockExams/api";
import { getStudentEnrolledCourses, getCourseModules, Course, CourseModule } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  BookOpen,
  Layers,
  GraduationCap,
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
  HelpCircle,
  Sliders,
} from "lucide-react";
import { PaymentOverdueBanner } from "@/components/common/PaymentOverdueBanner";

export default function MockExamsLandingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const studentId = user?.student?.studentId || user?.userId || 1;

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number>(1);
  const [modules, setModules] = useState<CourseModule[]>([]);

  // Selected card / modal type
  const [activeSetupModal, setActiveSetupModal] = useState<"lesson" | "mixed_mock" | "final_mock" | null>(null);

  // Form states
  const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [durationMins, setDurationMins] = useState<number>(30);

  // Final mock status state
  const [finalStatus, setFinalStatus] = useState<FinalMockStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initial load: enrolled courses
  useEffect(() => {
    getStudentEnrolledCourses(studentId).then((list) => {
      setCourses(list);
      if (list.length > 0) {
        setSelectedCourseId(list[0].course_id);
      }
    });
  }, [studentId]);

  // When course changes, load modules & final mock status
  useEffect(() => {
    if (!selectedCourseId) return;

    getCourseModules(selectedCourseId).then((mods) => {
      setModules(mods);
      if (mods.length > 0) {
        setSelectedModuleId(mods[0].module_id);
      }
    });

    setLoadingStatus(true);
    getFinalMockStatusApi(studentId, selectedCourseId)
      .then((status) => setFinalStatus(status))
      .catch((err) => console.warn("Failed to fetch final mock status:", err))
      .finally(() => setLoadingStatus(false));
  }, [selectedCourseId, studentId]);

  const handleOpenSetup = (source: "lesson" | "mixed_mock" | "final_mock") => {
    setErrorMsg(null);
    if (source === "lesson") {
      setQuestionCount(10);
      setDurationMins(20);
    } else if (source === "mixed_mock") {
      setQuestionCount(25);
      setDurationMins(45);
    } else if (source === "final_mock") {
      setQuestionCount(50);
      setDurationMins(120);
    }
    setActiveSetupModal(source);
  };

  const handleStartExam = async () => {
    if (!activeSetupModal) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const response = await createMockExamApi(studentId, {
        course_id: selectedCourseId,
        exam_source: activeSetupModal,
        module_id: activeSetupModal === "lesson" ? selectedModuleId : null,
        total_questions: questionCount,
        duration_mins: durationMins,
      });

      // Save question session state in localStorage for reliability
      if (typeof window !== "undefined") {
        localStorage.setItem(
          `mrcgp_mock_exam_${response.attempt.id}`,
          JSON.stringify({
            exam: response.exam,
            attempt: response.attempt,
            questions: response.questions,
          })
        );
      }

      router.push(`/student/mock-exams/${response.attempt.id}/take`);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to start mock examination");
      setSubmitting(false);
    }
  };

  const isFinalExhausted =
    finalStatus &&
    finalStatus.attempts_used >= finalStatus.max_attempts &&
    !finalStatus.is_eligible;

  return (
    <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans space-y-6">
      {/* Universal Payment Overdue Banner */}
      <PaymentOverdueBanner />

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Student Mock Examinations
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
            Generate custom simulated exam papers tailored to your revision schedule, mixed practice, or final qualification.
          </p>
        </div>

        {/* Actions & Profile in Top Right */}
        <div className="flex items-center gap-3">
          {courses.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Course:</span>
              <select
                id="course-selector"
                aria-label="Filter mock exams by course"
                value={selectedCourseId || ""}
                onChange={(e) => setSelectedCourseId(Number(e.target.value))}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 cursor-pointer"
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
      </div>

      {/* 3 Main Mode Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {/* Card 1: Lesson-wise Exam */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-7 shadow-xs hover:shadow-md transition-all flex flex-col justify-between relative group">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 flex items-center justify-center text-[#006c49] dark:text-emerald-400">
              <BookOpen className="w-6 h-6" />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#006c49] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full">
                  Topic-Focused
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Lesson-wise Exam
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Focus on a single clinical system or curriculum module with randomized SBA & True/False questions.
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p className="font-semibold text-slate-700 dark:text-slate-200">Includes:</p>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-500">
                <li>Selected Module only</li>
                <li>SBA & True/False format</li>
                <li>Custom questions count (5-30)</li>
              </ul>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleOpenSetup("lesson")}
            className="mt-6 w-full py-3 px-4 bg-[#006c49] hover:bg-[#005a3c] active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            Configure & Start <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Card 2: Mixed Mock Exam */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-7 shadow-xs hover:shadow-md transition-all flex flex-col justify-between relative group">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-900 flex items-center justify-center text-teal-700 dark:text-teal-400">
              <Layers className="w-6 h-6" />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-0.5 rounded-full">
                  All Modules
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Mixed Mock Exam
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Test your broad clinical recall across all modular topics in the course with diverse question formats.
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p className="font-semibold text-slate-700 dark:text-slate-200">Includes:</p>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-500">
                <li>Cross-module coverage</li>
                <li>All question types (MCQ, SBA, EMQ)</li>
                <li>Custom questions count (10-50)</li>
              </ul>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleOpenSetup("mixed_mock")}
            className="mt-6 w-full py-3 px-4 bg-teal-700 hover:bg-teal-800 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-md shadow-teal-700/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            Configure & Start <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Card 3: Final Mock Exam */}
        <div className="bg-white dark:bg-slate-900 border-2 border-emerald-500/40 dark:border-emerald-600/50 rounded-3xl p-6 lg:p-7 shadow-md shadow-emerald-600/5 flex flex-col justify-between relative">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <GraduationCap className="w-6 h-6" />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70 px-2.5 py-0.5 rounded-full">
                  High Stakes
                </span>
                {finalStatus?.is_eligible && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3 h-3" /> Unlocked
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Final Mock Exam
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Comprehensive mock assessment from the final category pool. Score {finalStatus?.cutoff_marks ?? 70}% or higher to unlock the Final Exam.
              </p>
            </div>

            {/* Live Final Mock Status Widget */}
            <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 font-semibold">Attempts Used:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">
                  {finalStatus ? `${finalStatus.attempts_used} of ${finalStatus.max_attempts}` : "0 of 3"}
                </span>
              </div>

              {/* Attempt Dots */}
              <div className="flex gap-1.5">
                {[1, 2, 3].map((num) => {
                  const used = finalStatus ? num <= finalStatus.attempts_used : false;
                  return (
                    <div
                      key={num}
                      className={`flex-1 h-2 rounded-full transition-all ${
                        used ? "bg-emerald-600" : "bg-slate-200 dark:bg-slate-800"
                      }`}
                    />
                  );
                })}
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 pt-1">
                <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Cutoff Required: <strong>{finalStatus?.cutoff_marks ?? 70}%</strong></span>
              </div>
            </div>
          </div>

          {isFinalExhausted ? (
            <div className="mt-6 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              <p className="font-bold flex items-center gap-1 mb-0.5">
                <Lock className="w-3.5 h-3.5" /> All 3 Attempts Used
              </p>
              <p className="text-[11px]">
                Please contact your course administrator or lecturer to reset your final mock attempts.
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenSetup("final_mock")}
              className="mt-6 w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {finalStatus?.is_eligible ? "Retake for Practice" : "Launch Final Mock"} <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Setup Modal */}
      {activeSetupModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-xl">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white capitalize">
                    {activeSetupModal.replace("_", " ")} Setup
                  </h3>
                  <p className="text-xs text-slate-500">Configure parameters before starting</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSetupModal(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Module Selector (Only for lesson-wise) */}
            {activeSetupModal === "lesson" && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Target Curriculum Module
                </label>
                <select
                  value={selectedModuleId || ""}
                  onChange={(e) => setSelectedModuleId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                >
                  {modules.map((m) => (
                    <option key={m.module_id} value={m.module_id}>
                      {m.module_name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Question Count Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Number of Questions ({questionCount})
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[5, 10, 20, 30].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQuestionCount(num)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      questionCount === num
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    {num} Qs
                  </button>
                ))}
              </div>
            </div>

            {/* Duration Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Time Limit ({durationMins} minutes)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[15, 30, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMins(mins)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      durationMins === mins
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    {mins} mins
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex gap-3">
              <button
                type="button"
                onClick={() => setActiveSetupModal(null)}
                className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleStartExam}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Generating...
                  </>
                ) : (
                  "Start Exam"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
