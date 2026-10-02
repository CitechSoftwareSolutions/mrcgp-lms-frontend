"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import {
  submitMockExamAttemptApi,
  getMockExamAttemptApi,
  MockExamQuestion,
} from "@/lib/mockExams/api";
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Loader2,
  HeartPulse,
  Lock,
} from "lucide-react";
import { ProtectedText } from "@/components/common/ProtectedText";
import { MedicalDNALoader } from "@/components/common/MedicalDNALoader";

export default function TakeMockExamPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const resolvedParams = use(params);
  const attemptId = Number(resolvedParams.attemptId);
  const router = useRouter();

  const [questions, setQuestions] = useState<MockExamQuestion[]>([]);
  const [examTitle, setExamTitle] = useState("Mock Examination");
  const [durationMins, setDurationMins] = useState(60);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  // User answers map: { [question_id]: selected_option_id }
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qId: number]: number }>({});
  const [markedQuestions, setMarkedQuestions] = useState<{ [qId: number]: boolean }>({});

  // Countdown / Elapsed timer
  const [secondsRemaining, setSecondsRemaining] = useState<number>(3600);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  useEffect(() => {
    setLoading(true);

    // 1. Try local storage hydration first
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem(`mrcgp_mock_exam_${attemptId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.questions && parsed.questions.length > 0) {
            setQuestions(parsed.questions);
            setExamTitle(
              parsed.exam?.exam_source === "final_mock"
                ? "Final Mock Qualification Examination"
                : parsed.exam?.exam_source === "lesson"
                ? "Lesson Modular Mock Exam"
                : "Mixed Curriculum Mock Exam"
            );
            const dMins =
              parsed.exam?.duration_mins !== undefined && parsed.exam?.duration_mins !== null
                ? Number(parsed.exam.duration_mins)
                : 60;
            setDurationMins(dMins);
            if (dMins > 0) {
              setSecondsRemaining(dMins * 60);
            }
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn("Could not read local mock exam cache:", err);
      }
    }

    // 2. Fetch from backend API
    getMockExamAttemptApi(attemptId)
      .then((data) => {
        if (data.mockExam) {
          setExamTitle(
            data.mockExam.examSource === "final_mock"
              ? "Final Mock Qualification Examination"
              : data.mockExam.examSource === "lesson"
              ? "Lesson Modular Mock Exam"
              : "Mixed Curriculum Mock Exam"
          );
          const dMins =
            data.mockExam.durationMins !== undefined && data.mockExam.durationMins !== null
              ? Number(data.mockExam.durationMins)
              : 60;
          setDurationMins(dMins);
          if (dMins > 0) {
            setSecondsRemaining(dMins * 60);
          }
        }
      })
      .catch((err) => {
        console.warn("getMockExamAttemptApi error:", err);
      })
      .finally(() => setLoading(false));
  }, [attemptId]);

  // Live Timer Interval (Countdown for timed exams, Elapsed count for unlimited time)
  useEffect(() => {
    if (durationMins === 0) {
      // Unlimited mode: count elapsed seconds upwards
      const interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }

    // Timed mode: count down to auto-submission
    if (secondsRemaining <= 0) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitMockExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsRemaining, durationMins]);

  const currentQ: MockExamQuestion | undefined = questions[currentIndex];
  const progressPct = questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleSelectOption = (qId: number, optionId: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optionId }));
  };

  const toggleMarkForReview = (qId: number) => {
    setMarkedQuestions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleSubmitMockExam = async () => {
    setSubmitting(true);
    try {
      const answersPayload = Object.entries(selectedAnswers).map(([qId, optId]) => ({
        question_id: Number(qId),
        selected_option_id: optId,
      }));

      const results = await submitMockExamAttemptApi(attemptId, {
        answers: answersPayload,
      });

      if (typeof window !== "undefined") {
        localStorage.setItem(`mrcgp_mock_results_${attemptId}`, JSON.stringify(results));
      }

      router.push(`/student/mock-exams/${attemptId}/results`);
    } catch (err: any) {
      alert(err.message || "Failed to submit mock exam");
      setSubmitting(false);
    }
  };

  const isLowTime = durationMins > 0 && secondsRemaining < 300;

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <MedicalDNALoader
          size={64}
          speed={2.2}
          text="Preparing Clinical Exam Canvas..."
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans">
      {/* Top Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 h-16 sticky top-0 z-50 flex items-center justify-between px-6 shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-600">
            <HeartPulse className="w-5 h-5" />
          </div>
          <h1 className="text-base md:text-lg font-extrabold text-slate-900 dark:text-white line-clamp-1">
            {examTitle}
          </h1>
        </div>

        {/* Live Timer */}
        {durationMins === 0 ? (
          <div className="flex items-center gap-2 rounded-full px-4 py-1.5 border bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold transition-all shadow-2xs">
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs font-bold tracking-wide tabular-nums">
              ∞ Unlimited Time ({formatTime(elapsedSeconds)} elapsed)
            </span>
          </div>
        ) : (
          <div
            className={`flex items-center gap-2 rounded-full px-4 py-1.5 border transition-all ${
              isLowTime
                ? "bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-600 font-bold animate-pulse"
                : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
            }`}
          >
            <Clock className={`w-4 h-4 ${isLowTime ? "text-rose-600" : "text-emerald-600"}`} />
            <span className="text-xs font-bold tracking-wide tabular-nums">
              {formatTime(secondsRemaining)} remaining
            </span>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-7xl mx-auto w-full">
        {/* Left Canvas: Question Card */}
        <div className="flex-1 px-4 lg:px-8 py-6 flex flex-col min-w-0">
          <div className="mb-6 space-y-2">
            <div className="flex justify-between items-center">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Question {currentIndex + 1} of {questions.length}
              </h2>
              {currentQ && (
                <button
                  type="button"
                  onClick={() => toggleMarkForReview(currentQ.question_id)}
                  className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-lg border transition-all cursor-pointer ${
                    markedQuestions[currentQ.question_id]
                      ? "bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-emerald-600"
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {markedQuestions[currentQ.question_id] ? "Marked for Review" : "Mark for Review"}
                </button>
              )}
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {currentQ && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 lg:p-8 shadow-xs flex-1 flex flex-col justify-between">
              {/* Question Text wrapped with ProtectedText */}
              <ProtectedText as="div" className="mb-8">
                <p className="text-base md:text-lg font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  {currentQ.question_text}
                </p>
              </ProtectedText>

              {/* Options List */}
              <div className="space-y-3">
                {currentQ.options.map((opt, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const isSelected = selectedAnswers[currentQ.question_id] === opt.option_id;

                  return (
                    <label
                      key={opt.option_id}
                      onClick={() => handleSelectOption(currentQ.question_id, opt.option_id)}
                      className={`relative flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-500 dark:border-emerald-600 shadow-xs ring-2 ring-emerald-500/20"
                          : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`mock_q_${currentQ.question_id}`}
                        checked={isSelected}
                        onChange={() => {}}
                        className="w-4 h-4 text-emerald-600 border-slate-300 focus:ring-emerald-500 cursor-pointer mt-1"
                      />
                      <ProtectedText as="div" className="flex-1">
                        <span
                          className={`text-xs font-bold mr-2 ${
                            isSelected ? "text-emerald-700 dark:text-emerald-300" : "text-slate-500"
                          }`}
                        >
                          {letter}.
                        </span>
                        <span
                          className={`text-xs md:text-sm ${
                            isSelected
                              ? "font-semibold text-slate-900 dark:text-white"
                              : "text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {opt.option_text}
                        </span>
                      </ProtectedText>
                    </label>
                  );
                })}
              </div>

              {/* Navigation Controls */}
              <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={currentIndex === questions.length - 1}
                  onClick={() => setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar: Palette */}
        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between shrink-0">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-4">
              Question Palette
            </h3>

            {/* Legend */}
            <div className="grid grid-cols-2 gap-2 text-[11px] mb-6">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-emerald-600" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded border-2 border-emerald-600 bg-white" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Current</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-amber-400" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Marked</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded border border-slate-300 dark:border-slate-700" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Not Visited</span>
              </div>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-5 gap-2 max-h-[420px] overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = !!selectedAnswers[q.question_id];
                const isMarked = !!markedQuestions[q.question_id];

                return (
                  <button
                    key={q.question_id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-10 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
                      isCurrent
                        ? "border-2 border-emerald-600 bg-white dark:bg-slate-900 text-emerald-600 shadow-sm ring-2 ring-emerald-500/20"
                        : isMarked
                        ? "bg-amber-400 text-slate-900"
                        : isAnswered
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 mt-6">
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Submit Examination
            </button>
          </div>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-2xl">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Submit Mock Examination?
                </h3>
                <p className="text-xs text-slate-500">
                  {Object.keys(selectedAnswers).length} of {questions.length} questions answered
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Once submitted, your responses will be scored server-side. You will receive immediate performance feedback and final qualification updates.
            </p>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Continue Test
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitMockExam}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Scoring...
                  </>
                ) : (
                  "Confirm Submit"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
