"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getQuizResultsApi,
  QuizResultsData,
  QuestionReviewItem,
} from "@/lib/studentQuizzes/api";
import { authStorage } from "@/lib/auth-api";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Award,
  Clock,
  Printer,
  RotateCcw,
  Loader2,
  Check,
  X,
  HelpCircle,
} from "lucide-react";

export default function QuizResultsPage({ params }: { params: Promise<{ quizId: string }> }) {
  const resolvedParams = use(params);
  const quizId = Number(resolvedParams.quizId);
  const router = useRouter();

  const [results, setResults] = useState<QuizResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<"all" | "incorrect">("all");

  useEffect(() => {
    setLoading(true);
    const user = authStorage.getUser();
    const studentId = user?.student?.studentId || user?.userId || 1;
    getQuizResultsApi(quizId, studentId)
      .then(setResults)
      .catch((err) => {
        alert(err.message || "Failed to load quiz results");
        router.push("/student/quizzes");
      })
      .finally(() => setLoading(false));
  }, [quizId, router]);

  if (loading || !results) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Calculating examination results...</p>
        </div>
      </main>
    );
  }

  const scorePct = Math.round((results.score / results.total_marks) * 100);
  const passThresholdPct = Math.round((results.pass_marks / results.total_marks) * 100);
  const isPassed = results.passed;

  const minutes = Math.floor(results.time_taken_secs / 60);
  const seconds = results.time_taken_secs % 60;

  const displayedQuestions = filterType === "incorrect"
    ? results.questions.filter((q) => q.is_correct === false)
    : results.questions;

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <ArrowLeft className="w-4 h-4 text-slate-400" />
              <Link href="/student/quizzes" className="text-xs font-semibold text-slate-500 hover:text-emerald-600">
                Back to Quizzes
              </Link>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
              {results.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5" />
              Submitted: {new Date(results.submitted_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4" /> Print Results
          </button>
        </div>

        {/* Bento Grid Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Score Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center relative col-span-1 shadow-xs">
            <div
              className={`absolute top-4 right-4 px-3 py-1 rounded-full flex items-center gap-1.5 text-xs font-bold ${
                isPassed
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                  : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
              }`}
            >
              {isPassed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
              {isPassed ? "Passed" : "Failed"}
            </div>

            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 w-full text-left">
              Overall Score
            </h2>

            {/* Circular Gauge */}
            <div className="relative w-36 h-36 flex items-center justify-center my-2">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="3.8"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className={isPassed ? "text-emerald-500" : "text-rose-500"}
                  strokeWidth="3.8"
                  strokeDasharray={`${scorePct}, 100`}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {scorePct}%
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 text-center">
              Passing threshold: {passThresholdPct}% ({results.pass_marks} marks)
            </p>
          </div>

          {/* Stats Cards (2x2 Grid) */}
          <div className="col-span-1 md:col-span-2 grid grid-cols-2 gap-4">
            {/* Correct */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-center shadow-xs">
              <div className="flex items-center gap-2 mb-2 text-emerald-600">
                <CheckCircle2 className="w-5 h-5" />
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Correct</h3>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {results.correct_count} <span className="text-xs font-normal text-slate-400">questions</span>
              </p>
            </div>

            {/* Incorrect */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-center shadow-xs">
              <div className="flex items-center gap-2 mb-2 text-rose-500">
                <XCircle className="w-5 h-5" />
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Incorrect</h3>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {results.incorrect_count} <span className="text-xs font-normal text-slate-400">questions</span>
              </p>
            </div>

            {/* Total Marks */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-center shadow-xs">
              <div className="flex items-center gap-2 mb-2 text-[#006c49]">
                <Award className="w-5 h-5" />
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Marks</h3>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {results.score} <span className="text-slate-400 font-normal text-base">/ {results.total_marks}</span>
              </p>
            </div>

            {/* Time Taken */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-center shadow-xs">
              <div className="flex items-center gap-2 mb-2 text-teal-700">
                <Clock className="w-5 h-5" />
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Time Taken</h3>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {minutes}<span className="text-xs font-normal text-slate-400 mr-1">m</span>
                {seconds}<span className="text-xs font-normal text-slate-400">s</span>
              </p>
            </div>
          </div>
        </div>

        {/* Review Section */}
        <div className="space-y-6 pt-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Question Review
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFilterType("all")}
                className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                  filterType === "all"
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800"
                }`}
              >
                All ({results.total_questions})
              </button>
              <button
                type="button"
                onClick={() => setFilterType("incorrect")}
                className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                  filterType === "incorrect"
                    ? "bg-rose-600 text-white border-transparent"
                    : "bg-white dark:bg-slate-900 text-rose-600 border-rose-200 dark:border-rose-800/60"
                }`}
              >
                Incorrect ({results.incorrect_count})
              </button>
            </div>
          </div>

          {/* Question List */}
          <div className="space-y-4">
            {displayedQuestions.map((q, idx) => (
              <div
                key={q.question_id}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-6 shadow-xs space-y-4 ${
                  q.is_correct === false
                    ? "border-rose-200 dark:border-rose-800/80"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                {/* Header */}
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        q.is_correct === true
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : q.is_correct === false
                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                          : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-md text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      {q.module_name}
                    </span>
                  </div>

                  <span
                    className={`text-xs font-bold flex items-center gap-1 ${
                      q.is_correct === true
                        ? "text-emerald-600"
                        : q.is_correct === false
                        ? "text-rose-500"
                        : "text-slate-500"
                    }`}
                  >
                    {q.is_correct === true ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> {q.marks_awarded}/{q.marks} marks
                      </>
                    ) : (
                      <>
                        <X className="w-3.5 h-3.5" /> 0/{q.marks} marks
                      </>
                    )}
                  </span>
                </div>

                {/* Question Stem */}
                <p className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                  {q.question_text}
                </p>

                {/* Answer Display */}
                {q.is_correct === true ? (
                  <div className="pl-4 border-l-2 border-emerald-500 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500">Your Answer:</p>
                    <div className="bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-xl p-3 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {q.selected_option?.option_text || "Answered"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* User Answer (Incorrect) */}
                    <div className="pl-4 border-l-2 border-rose-500 space-y-1.5">
                      <p className="text-xs font-bold text-rose-600 flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Your Answer (Incorrect)
                      </p>
                      <div className="bg-rose-50/60 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 rounded-xl p-3 flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white line-through decoration-rose-400">
                          {q.selected_option?.option_text || "No Option Selected"}
                        </span>
                      </div>
                    </div>

                    {/* Correct Answer */}
                    <div className="pl-4 border-l-2 border-emerald-500 space-y-1.5">
                      <p className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Correct Answer
                      </p>
                      <div className="bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-xl p-3 flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white">
                          {q.correct_option?.option_text || "Correct Option"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
          <button
            type="button"
            onClick={() => alert("Recorrection request submitted to module instructor.")}
            className="w-full md:w-auto px-6 py-3 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Request Recorrection
          </button>

          <Link
            href="/student/quizzes"
            className="w-full md:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white rounded-xl font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            Back to Quizzes
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </main>
  );
}
