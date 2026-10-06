"use client";

import { useEffect, useState } from "react";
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
  Lock,
  Award,
} from "lucide-react";
import { useSystemDateFormat } from "@/lib/date-utils";
import { MedicalDNALoader } from "@/components/common/MedicalDNALoader";

export default function StudentQuizzesPage() {
  const router = useRouter();
  const { formatDateTime } = useSystemDateFormat();
  const [quizzes, setQuizzes] = useState<StudentQuizItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingQuizId, setStartingQuizId] = useState<number | null>(null);

  useEffect(() => {
    setLoading(true);
    const user = authStorage.getUser();
    const studentId = user?.student?.studentId || user?.userId || 1;
    getStudentQuizzesApi(studentId)
      .then((data) => {
        setQuizzes(data || []);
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

  // Only show ongoing quizzes or quizzes with in-progress attempt
  const ongoingQuizzes = quizzes.filter(
    (q) => q.status === "ONGOING" || (q.attempt && q.attempt.status === "IN_PROGRESS")
  );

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
            Active and ongoing quizzes available for your enrolled modules. Test your knowledge in real-time.
          </p>
        </div>

        {ongoingQuizzes.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {ongoingQuizzes.length} {ongoingQuizzes.length === 1 ? "Quiz Live" : "Quizzes Live"}
            </span>
          </div>
        )}
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-14 text-center flex items-center justify-center shadow-2xs">
          <MedicalDNALoader
            size={56}
            speed={2.2}
            text="Loading Ongoing Quizzes..."
          />
        </div>
      ) : ongoingQuizzes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center shadow-xs flex flex-col items-center justify-center max-w-md mx-auto space-y-4 my-8">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <HelpCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              No Ongoing Quizzes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              There are currently no active quizzes live for your enrolled courses. Check back soon.
            </p>
          </div>
        </div>
      ) : (
        /* Ongoing Quizzes Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ongoingQuizzes.map((quiz) => {
            const startDateObj = quiz.start_at ? new Date(quiz.start_at) : null;
            const isInProgress = quiz.attempt && quiz.attempt.status === "IN_PROGRESS";

            return (
              <div
                key={quiz.quiz_id}
                className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-xs hover:shadow-lg hover:border-emerald-500/50 dark:hover:border-emerald-500/40 transition-all duration-200 flex flex-col justify-between group relative overflow-hidden"
              >
                {/* Decorative Top Accent Line */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />

                <div className="space-y-4">
                  {/* Badge Row */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-extrabold text-[11px] border border-emerald-200 dark:border-emerald-800 shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      {isInProgress ? "In Progress" : "Ongoing"}
                    </span>

                    {quiz.module_name && (
                      <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[150px]" title={quiz.module_name}>
                        {quiz.module_name}
                      </span>
                    )}
                  </div>

                  {/* Title & Batch */}
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug">
                      {quiz.title}
                    </h2>
                    {quiz.batch_name && (
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 font-medium truncate">
                        {quiz.batch_name}
                      </p>
                    )}
                  </div>

                  {/* Metrics Box */}
                  <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50/90 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800/80 text-center">
                    <div className="space-y-0.5">
                      <Clock className="w-3.5 h-3.5 mx-auto text-emerald-600 dark:text-emerald-400" />
                      <p className="font-extrabold text-xs text-slate-800 dark:text-slate-200">
                        {quiz.duration_mins}m
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Duration</p>
                    </div>

                    <div className="space-y-0.5 border-x border-slate-200/60 dark:border-slate-700/60">
                      <ListOrdered className="w-3.5 h-3.5 mx-auto text-emerald-600 dark:text-emerald-400" />
                      <p className="font-extrabold text-xs text-slate-800 dark:text-slate-200">
                        {quiz.questions_count}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Questions</p>
                    </div>

                    <div className="space-y-0.5">
                      <Award className="w-3.5 h-3.5 mx-auto text-emerald-600 dark:text-emerald-400" />
                      <p className="font-extrabold text-xs text-slate-800 dark:text-slate-200">
                        {quiz.total_marks}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Marks</p>
                    </div>
                  </div>

                  {/* Scheduled / Started info */}
                  {startDateObj && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">Active since: {formatDateTime(startDateObj)}</span>
                    </div>
                  )}
                </div>

                {/* Card Action */}
                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  {quiz.is_eligible === false ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                        <Lock className="w-3 h-3" />
                        <span>Eligibility Locked</span>
                      </div>
                      <button
                        type="button"
                        disabled
                        className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 font-bold text-xs rounded-xl cursor-not-allowed opacity-60"
                      >
                        Locked
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={startingQuizId === quiz.quiz_id}
                      onClick={() => handleStartOrResume(quiz)}
                      className="w-full py-2.5 px-4 bg-[#006c49] hover:bg-[#005a3c] active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {startingQuizId === quiz.quiz_id ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Starting...
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{isInProgress ? "Resume Quiz" : "Start Quiz"}</span>
                          <ArrowRight className="w-3.5 h-3.5 ml-auto" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
