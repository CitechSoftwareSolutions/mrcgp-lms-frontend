"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import {
  getQuizAttemptApi,
  saveQuizAnswerApi,
  submitQuizApi,
  QuizAttemptData,
  QuizQuestion,
} from "@/lib/studentQuizzes/api";
import { authStorage } from "@/lib/auth-api";
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  HeartPulse,
  Lock,
} from "lucide-react";
import { ProtectedText } from "@/components/common/ProtectedText";

export default function TakeQuizPage({ params }: { params: Promise<{ quizId: string }> }) {
  const resolvedParams = use(params);
  const quizId = Number(resolvedParams.quizId);
  const router = useRouter();

  const [attempt, setAttempt] = useState<QuizAttemptData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  // User answers map: { [question_id]: selected_option_id }
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qId: number]: number }>({});
  // Text answers map for essay / short_answer: { [question_id]: answer_text }
  const [textAnswers, setTextAnswers] = useState<{ [qId: number]: string }>({});
  // Marked for review map: { [question_id]: boolean }
  const [markedQuestions, setMarkedQuestions] = useState<{ [qId: number]: boolean }>({});

  // Countdown seconds
  const [secondsRemaining, setSecondsRemaining] = useState<number>(3600);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Fetch Attempt
  useEffect(() => {
    setLoading(true);
    const user = authStorage.getUser();
    const studentId = user?.student?.studentId || user?.userId || 1;
    getQuizAttemptApi(quizId, studentId)
      .then((data) => {
        setAttempt(data);
        // Hydrate saved answers
        const initialAnswers: { [qId: number]: number } = {};
        for (const q of data.questions) {
          if (q.saved_answer?.selected_option_id) {
            initialAnswers[q.question_id] = q.saved_answer.selected_option_id;
          }
        }
        setSelectedAnswers(initialAnswers);

        // Initial timer setup
        const durationSecs = (data.duration_mins || 60) * 60;
        const elapsedSecs = Math.floor((Date.now() - new Date(data.started_at).getTime()) / 1000);
        const remaining = Math.max(durationSecs - elapsedSecs, 0);
        setSecondsRemaining(remaining);
      })
      .catch((err) => {
        alert(err.message || "Failed to load quiz attempt");
        router.push("/student/quizzes");
      })
      .finally(() => setLoading(false));
  }, [quizId, router]);

  // Live Timer Interval
  useEffect(() => {
    if (secondsRemaining <= 0) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsRemaining]);

  if (loading || !attempt) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Preparing examination canvas...</p>
        </div>
      </main>
    );
  }

  const questions = attempt.questions || [];
  const currentQ: QuizQuestion | undefined = questions[currentIndex];
  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);

  // Format timer MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Option select handler
  const handleSelectOption = (qId: number, optionId: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optionId }));
    const user = authStorage.getUser();
    const studentId = user?.student?.studentId || user?.userId || 1;
    // Auto-save to backend
    saveQuizAnswerApi(quizId, { question_id: qId, selected_option_id: optionId }, studentId);
  };

  // Toggle mark for review
  const toggleMarkForReview = (qId: number) => {
    setMarkedQuestions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  // Submit Handler
  const handleSubmitQuiz = async () => {
    setSubmitting(true);
    try {
      const user = authStorage.getUser();
      const studentId = user?.student?.studentId || user?.userId || 1;
      await submitQuizApi(quizId, studentId);
      router.push(`/student/quizzes/${quizId}/results`);
    } catch (err: any) {
      alert(err.message || "Failed to submit quiz");
      setSubmitting(false);
    }
  };

  const isLowTime = secondsRemaining < 300;

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans">
      {/* Top Bar (Distraction-free Header) */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 h-16 sticky top-0 z-50 flex items-center justify-between px-6 shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-600">
            <HeartPulse className="w-5 h-5" />
          </div>
          <h1 className="text-base md:text-lg font-extrabold text-slate-900 dark:text-white line-clamp-1">
            {attempt.title}
          </h1>
        </div>

        {/* Mode & Live Timer Badges */}
        <div className="flex items-center gap-2">
          {attempt.delivery_mode === "sequential" && (
            <div className="hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-xs font-bold">
              <Lock className="w-3.5 h-3.5" />
              <span>Sequential Mode</span>
            </div>
          )}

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
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-7xl mx-auto w-full">
        {/* Left Canvas: Quiz Area */}
        <div className="flex-1 px-4 lg:px-8 py-6 flex flex-col min-w-0">
          {/* Progress & Question Header */}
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

          {/* Question Canvas Card */}
          {currentQ && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 lg:p-8 shadow-xs flex-1 flex flex-col justify-between">
              {/* Question Text with Anti-Copy Protection */}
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
                        name={`question_${currentQ.question_id}`}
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

              {/* Long Answer / Essay Text Area */}
              {(currentQ.question_type === 'essay' || currentQ.question_type === 'ESSAY' ||
                currentQ.question_type === 'short_answer' || currentQ.question_type === 'SHORT_ANSWER') &&
                (!currentQ.options || currentQ.options.length === 0) && (
                <div className="mt-6 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    {(currentQ.question_type === 'essay' || currentQ.question_type === 'ESSAY')
                      ? 'Write Your Long Answer Response:'
                      : 'Type Your Short Answer:'}
                  </label>
                  <textarea
                    value={textAnswers[currentQ.question_id] || ''}
                    onChange={(e) => {
                      setTextAnswers((prev) => ({ ...prev, [currentQ.question_id]: e.target.value }));
                    }}
                    placeholder={
                      (currentQ.question_type === 'essay' || currentQ.question_type === 'ESSAY')
                        ? 'Write a structured clinical response covering differential diagnosis, investigations, management plan, and safety-netting...'
                        : 'Enter your answer...'
                    }
                    rows={(currentQ.question_type === 'essay' || currentQ.question_type === 'ESSAY') ? 10 : 3}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed resize-y"
                  />
                  <p className="text-[11px] text-slate-400">
                    {(textAnswers[currentQ.question_id] || '').trim().length} characters written
                  </p>
                </div>
              )}

              {/* Navigation Controls */}
              <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                {attempt.delivery_mode !== "sequential" ? (
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                ) : (
                  <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> No back navigation in sequential delivery mode
                  </div>
                )}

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

        {/* Right Sidebar: Question Palette */}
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

            {/* Questions Grid */}
            <div className="grid grid-cols-5 gap-2 max-h-[420px] overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = !!selectedAnswers[q.question_id];
                const isMarked = !!markedQuestions[q.question_id];

                const isPastInSequential = attempt.delivery_mode === "sequential" && idx < currentIndex;

                return (
                  <button
                    key={q.question_id}
                    type="button"
                    disabled={isPastInSequential}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-10 rounded-xl text-xs font-bold transition-all relative ${
                      isPastInSequential ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
                    } ${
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

          {/* Submit Button */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 mt-6">
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Submit Quiz
            </button>
          </div>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border-4 border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto text-emerald-600">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Ready to submit your quiz?
            </h3>

            <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p>
                <span className="font-bold text-emerald-600">
                  {Object.keys(selectedAnswers).length}
                </span>{" "}
                of {questions.length} questions answered.
              </p>
              {Object.keys(markedQuestions).filter((k) => markedQuestions[Number(k)]).length > 0 && (
                <p className="text-amber-600 font-semibold">
                  You have {Object.keys(markedQuestions).filter((k) => markedQuestions[Number(k)]).length} items marked for review.
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
              >
                Continue Quiz
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitQuiz}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Yes, Submit Now
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
