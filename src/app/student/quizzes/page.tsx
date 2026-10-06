"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getStudentQuizzesApi,
  startQuizAttemptApi,
  StudentQuizItem,
} from "@/lib/studentQuizzes/api";
import { authStorage } from "@/lib/auth-api";
import {
  Calendar,
  Clock,
  ListOrdered,
  Loader2,
  Play,
  HelpCircle,
  ArrowRight,
  Info,
  Lock,
} from "lucide-react";
import { useSystemDateFormat } from "@/lib/date-utils";
import { MedicalDNALoader } from "@/components/common/MedicalDNALoader";

export default function StudentQuizzesPage() {
  const router = useRouter();
  const { formatDateTime } = useSystemDateFormat();
  const [quizzes, setQuizzes] = useState<StudentQuizItem[]>([]);
  const [activeTab, setActiveTab] = useState<"upcoming" | "ongoing" | "completed">("upcoming");
  const [loading, setLoading] = useState(true);
  const [startingQuizId, setStartingQuizId] = useState<number | null>(null);

  useEffect(() => {
    setLoading(true);
    const user = authStorage.getUser();
    const studentId = user?.student?.studentId || user?.userId || 1;
    getStudentQuizzesApi(studentId)
      .then((data) => {
        const list = data || [];
        setQuizzes(list);

        // Auto select tab if upcoming is empty but ongoing exists
        const upcomingCount = list.filter((q) => q.status === "SCHEDULED").length;
        const ongoingCount = list.filter((q) => q.status === "ONGOING" || (q.attempt && q.attempt.status === "IN_PROGRESS")).length;

        if (upcomingCount === 0 && ongoingCount > 0) {
          setActiveTab("ongoing");
        }
      })
      .catch(() => setQuizzes([]))
      .finally(() => setLoading(false));
  }, []);

  const handleStartOrResume = async (quiz: StudentQuizItem) => {
    setStartingQuizId(quiz.quiz_id);
    try {
      const user = authStorage.getUser();
      const studentId = user?.student?.studentId || user?.userId || 1;
      if (quiz.attempt?.status === "IN_PROGRESS") {
        router.push(`/student/quizzes/${quiz.quiz_id}/take`);
      } else {
        await startQuizAttemptApi(quiz.quiz_id, studentId);
        router.push(`/student/quizzes/${quiz.quiz_id}/take`);
      }
    } catch (err: any) {
      alert(err.message || "Failed to start quiz");
      setStartingQuizId(null);
    }
  };

  // Filter quizzes by active tab
  const filteredQuizzes = quizzes.filter((q) => {
    if (activeTab === "upcoming") {
      return q.status === "SCHEDULED";
    }
    if (activeTab === "ongoing") {
      return q.status === "ONGOING" || (q.attempt && q.attempt.status === "IN_PROGRESS");
    }
    if (activeTab === "completed") {
      return q.status === "COMPLETED" || (q.attempt && q.attempt.status === "SUBMITTED");
    }
    return true;
  });

  return (
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <HelpCircle className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Quizzes
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage your scheduled quizzes, test your knowledge, and review past exam performance.
          </p>

          {quizzes.length > 0 && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Total: {quizzes.length}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 mb-8 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("upcoming")}
          className={`px-5 py-3 font-bold text-xs uppercase tracking-wider transition-all border-b-2 cursor-pointer whitespace-nowrap ${
            activeTab === "upcoming"
              ? "text-[#006c49] dark:text-emerald-400 border-[#006c49] dark:border-emerald-400"
              : "text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          Upcoming ({quizzes.filter((q) => q.status === "SCHEDULED").length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("ongoing")}
          className={`px-5 py-3 font-bold text-xs uppercase tracking-wider transition-all border-b-2 cursor-pointer whitespace-nowrap ${
            activeTab === "ongoing"
              ? "text-emerald-600 dark:text-emerald-400 border-emerald-600 dark:border-emerald-400"
              : "text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          Ongoing ({quizzes.filter((q) => q.status === "ONGOING" || (q.attempt && q.attempt.status === "IN_PROGRESS")).length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("completed")}
          className={`px-5 py-3 font-bold text-xs uppercase tracking-wider transition-all border-b-2 cursor-pointer whitespace-nowrap ${
            activeTab === "completed"
              ? "text-teal-700 dark:text-teal-400 border-teal-700 dark:border-teal-400"
              : "text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          Completed ({quizzes.filter((q) => q.status === "COMPLETED" || (q.attempt && q.attempt.status === "SUBMITTED")).length})
        </button>
      </div>

      {/* Quiz List Container */}
      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-14 text-center flex items-center justify-center shadow-2xs">
            <MedicalDNALoader
              size={56}
              speed={2.2}
              text="Loading Diagnostic Quizzes..."
            />
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-400 text-xs">
            No {activeTab} quizzes available right now.
          </div>
        ) : (
          filteredQuizzes.map((quiz) => {
            const isOngoing = quiz.status === "ONGOING" || (quiz.attempt && quiz.attempt.status === "IN_PROGRESS");
            const isUpcoming = quiz.status === "SCHEDULED";
            const startDateObj = quiz.start_at ? new Date(quiz.start_at) : null;

            return (
              <div
                key={quiz.quiz_id}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 md:p-6 flex flex-col md:flex-row gap-4 md:items-center justify-between shadow-xs transition-all ${
                  isOngoing
                    ? "border-emerald-200 dark:border-emerald-800/80 shadow-md shadow-emerald-500/5"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                {/* Left Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {isOngoing ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] border border-emerald-200 dark:border-emerald-800">
                        <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                        Ongoing
                      </span>
                    ) : isUpcoming ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#006c49] dark:text-emerald-300 font-bold text-[11px] border border-emerald-200 dark:border-emerald-800">
                        Upcoming
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-[11px] border border-slate-200 dark:border-slate-700">
                        Completed
                      </span>
                    )}

                    <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {quiz.module_name}
                    </span>
                  </div>

                  <h2 className="text-base md:text-lg font-extrabold text-slate-900 dark:text-white mb-1.5">
                    {quiz.title}
                  </h2>

                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {startDateObj ? formatDateTime(startDateObj) : "TBD"}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {quiz.duration_mins}m
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ListOrdered className="w-3.5 h-3.5 text-slate-400" />
                      {quiz.questions_count} Questions
                    </div>
                  </div>
                </div>

                {/* Right Action */}
                <div className="flex flex-col md:items-end gap-2 shrink-0 mt-2 md:mt-0">
                  {quiz.is_eligible === false ? (
                    <div className="text-right max-w-xs">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-full mb-1">
                        <Lock className="w-3.5 h-3.5" /> Final Exam Locked
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        Score above cutoff on your Final Mock Exam to unlock.
                      </p>
                      <button
                        type="button"
                        disabled
                        className="mt-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 px-5 py-2 rounded-xl font-bold text-xs cursor-not-allowed opacity-60 w-full"
                      >
                        Locked
                      </button>
                    </div>
                  ) : isOngoing ? (
                    <button
                      type="button"
                      disabled={startingQuizId === quiz.quiz_id}
                      onClick={() => handleStartOrResume(quiz)}
                      className="bg-[#006c49] hover:bg-[#005a3c] active:scale-[0.98] text-white w-full md:w-auto px-6 py-2.5 rounded-xl font-bold text-xs shadow-md shadow-emerald-900/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      {startingQuizId === quiz.quiz_id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                      {quiz.attempt?.status === "IN_PROGRESS" ? "Resume Quiz" : "Start Quiz"}
                    </button>
                  ) : isUpcoming ? (
                    <div className="text-right">
                      <p className="text-xs font-semibold text-[#006c49] dark:text-emerald-400 mb-1">
                        {(() => {
                          if (!startDateObj) return "Starts soon";
                          const diffMs = startDateObj.getTime() - Date.now();
                          if (diffMs <= 0) return "Starts now";
                          const diffHours = Math.floor(diffMs / 3600000);
                          const diffDays = Math.floor(diffMs / 86400000);
                          if (diffHours < 24) {
                            return `Starts in ${Math.max(1, diffHours)} ${diffHours === 1 ? "hour" : "hours"}`;
                          }
                          return `Starts in ${diffDays} ${diffDays === 1 ? "day" : "days"}`;
                        })()}
                      </p>
                      <button
                        type="button"
                        disabled
                        className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 w-full md:w-auto px-6 py-2.5 rounded-xl font-bold text-xs cursor-not-allowed opacity-60"
                      >
                        Start Quiz
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-end gap-2">
                      {quiz.attempt?.score !== null && quiz.attempt?.score !== undefined && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-500">Score:</span>
                          <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-lg">
                            {quiz.attempt.score} / {quiz.total_marks} ({Math.round((quiz.attempt.score / quiz.total_marks) * 100)}%)
                          </span>
                        </div>
                      )}
                      <Link
                        href={`/student/quizzes/${quiz.quiz_id}/results`}
                        className="border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 w-full md:w-auto px-5 py-2 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
                      >
                        View Results
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
