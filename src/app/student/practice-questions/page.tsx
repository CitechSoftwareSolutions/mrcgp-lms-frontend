"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createMockExamApi } from "@/lib/mockExams/api";
import { getStudentEnrolledCourses, getCourseModules, Course, CourseModule } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  BookOpen,
  Layers,
  GraduationCap,
  Loader2,
  AlertCircle,
  ArrowRight,
  Sliders,
} from "lucide-react";

export default function PracticeQuestionsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const studentId = user?.student?.studentId || user?.userId || 1;

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number>(1);
  const [modules, setModules] = useState<CourseModule[]>([]);

  // Selected card / modal type
  const [activeSetupModal, setActiveSetupModal] = useState<"lesson" | "mixed_mock" | null>(null);

  // Form states
  const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [durationMins, setDurationMins] = useState<number>(30);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initial load: enrolled courses
  useEffect(() => {
    getStudentEnrolledCourses(studentId)
      .then((list) => {
        setCourses(list);
        if (list.length > 0) {
          setSelectedCourseId(list[0].course_id);
        }
      })
      .catch((err) => {
        console.warn("Could not load enrolled courses:", err);
      });
  }, [studentId]);

  // When course changes, load modules
  useEffect(() => {
    if (!selectedCourseId) return;

    getCourseModules(selectedCourseId)
      .then((mods) => {
        setModules(mods);
        if (mods.length > 0) {
          setSelectedModuleId(mods[0].module_id);
        }
      })
      .catch((err) => {
        console.warn("Could not load course modules:", err);
      });
  }, [selectedCourseId]);

  const handleOpenSetup = (source: "lesson" | "mixed_mock") => {
    setErrorMsg(null);
    if (source === "lesson") {
      setQuestionCount(10);
      setDurationMins(20);
    } else if (source === "mixed_mock") {
      setQuestionCount(25);
      setDurationMins(45);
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
      setErrorMsg(err.message || "Failed to start practice examination");
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Practice Questions
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Generate custom simulated question papers and practice exams tailored to your revision schedule or mixed practice.
          </p>
        </div>

        {/* Actions & Course Selector in Top Right */}
        <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
          {courses.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Course:</span>
              <select
                id="course-selector"
                aria-label="Filter practice questions by course"
                value={selectedCourseId || ""}
                onChange={(e) => setSelectedCourseId(Number(e.target.value))}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-primary shadow-xs cursor-pointer"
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

      {/* 2 Main Mode Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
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
                Lesson-wise Practice Exam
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
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 flex items-center justify-center text-[#006c49] dark:text-emerald-400">
              <Layers className="w-6 h-6" />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#006c49] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full">
                  All Modules
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Mixed Practice Exam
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
            className="mt-6 w-full py-3 px-4 bg-[#006c49] hover:bg-[#005a3c] active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            Configure & Start <ArrowRight className="w-4 h-4" />
          </button>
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
                    {activeSetupModal === "lesson" ? "Lesson-wise Practice" : "Mixed Practice"} Setup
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
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Number of Questions
                </label>
                <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  {questionCount} Questions
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(activeSetupModal === "lesson"
                  ? [5, 10, 20, 30]
                  : [15, 25, 50, 75]
                ).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQuestionCount(num)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      questionCount === num
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750"
                    }`}
                  >
                    {num} Qs
                  </button>
                ))}
              </div>

              {/* Custom question count input */}
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Or enter custom count:
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={questionCount || ""}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (isNaN(val)) {
                        setQuestionCount(1);
                      } else {
                        setQuestionCount(Math.max(1, Math.min(200, val)));
                      }
                    }}
                    className="w-20 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Count"
                  />
                  <span className="text-[11px] text-slate-400 font-semibold">Qs</span>
                </div>
              </div>
            </div>

            {/* Duration Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Time Limit
                </label>
                <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  {durationMins === 0 ? "∞ Unlimited (No Limit)" : `${durationMins} minutes`}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(activeSetupModal === "lesson"
                  ? [15, 30, 45]
                  : [30, 45, 60]
                ).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMins(mins)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      durationMins === mins
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}

                {/* Unlimited Time Button Option */}
                <button
                  type="button"
                  onClick={() => setDurationMins(0)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    durationMins === 0
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-xs ring-2 ring-emerald-500/30"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750"
                  }`}
                  title="Practice with no time limit"
                >
                  <span className="text-sm leading-none font-extrabold">∞</span>
                  <span>Unlimited</span>
                </button>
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
    </div>
  );
}
