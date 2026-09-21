"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import {
  getStudentEnrolledCourses,
  getCourseModules,
  getPracticeQuestions,
  Course,
  CourseModule,
  PracticeQuestion,
  ModuleProgress,
} from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import ProgressBar from "@/components/practice-questions/ProgressBar";
import ModuleTabs from "@/components/practice-questions/ModuleTabs";
import PracticeQuestionCard from "@/components/practice-questions/PracticeQuestionCard";
import {
  AlertCircle,
  HelpCircle,
  BookOpen,
  ChevronDown,
  GraduationCap,
  Sparkles,
  Check,
} from "lucide-react";
import { PaymentOverdueBanner } from "@/components/common/PaymentOverdueBanner";

export default function PracticeQuestionsPage() {
  const { user } = useAuth();
  const studentId = user?.student?.studentId || user?.userId || 1;

  // Enrolled Courses state
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [coursesLoading, setCoursesLoading] = useState(true);

  // Custom Course Dropdown state
  const [isCourseDropdownOpen, setIsCourseDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Modules state for selected course
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [activeTab, setActiveTab] = useState<number | "final">("final");
  const [modulesLoading, setModulesLoading] = useState(false);

  // Questions state for selected course & module
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [progress, setProgress] = useState<ModuleProgress>({ reviewed: 0, total: 0 });
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Close course dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCourseDropdownOpen(false);
      }
    }
    if (isCourseDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isCourseDropdownOpen]);

  // 1. Fetch student's enrolled courses on mount
  useEffect(() => {
    let isMounted = true;
    setCoursesLoading(true);

    getStudentEnrolledCourses(studentId)
      .then((data) => {
        if (isMounted) {
          const list = Array.isArray(data) ? data : [];
          setCourses(list);
          if (list.length > 0) {
            setSelectedCourseId(list[0].course_id);
          } else {
            setSelectedCourseId(null);
          }
        }
      })
      .catch((err) => {
        console.error("Failed to load enrolled courses:", err);
        if (isMounted) setCourses([]);
      })
      .finally(() => {
        if (isMounted) setCoursesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [studentId]);

  // 2. Fetch modules whenever selectedCourseId changes
  useEffect(() => {
    if (!selectedCourseId) {
      setModules([]);
      setActiveTab("final");
      setCurrentQuestionIndex(0);
      return;
    }

    let isMounted = true;
    setModulesLoading(true);
    getCourseModules(selectedCourseId)
      .then((data) => {
        if (isMounted) {
          const modArray = Array.isArray(data) ? data : [];
          setModules(modArray);
          if (modArray.length > 0) {
            setActiveTab(modArray[0].module_id);
          } else {
            setActiveTab("final");
          }
          setCurrentQuestionIndex(0);
        }
      })
      .catch((err) => {
        console.warn("Failed to load course modules:", err);
        if (isMounted) {
          setModules([]);
          setActiveTab("final");
          setCurrentQuestionIndex(0);
        }
      })
      .finally(() => {
        if (isMounted) {
          setModulesLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCourseId]);

  // 3. Fetch practice questions for selected course & active module
  const loadQuestions = useCallback(() => {
    if (!selectedCourseId) {
      setQuestions([]);
      setCurrentQuestionIndex(0);
      setProgress({ reviewed: 0, total: 0 });
      return;
    }

    setQuestionsLoading(true);
    setError(null);

    const moduleId = activeTab === "final" ? null : activeTab;

    getPracticeQuestions({
      studentId,
      courseId: selectedCourseId,
      moduleId,
    })
      .then((res) => {
        const fetchedQuestions = res?.questions || [];
        setQuestions(fetchedQuestions);
        setProgress(res?.module_progress || { reviewed: 0, total: fetchedQuestions.length });
        setCurrentQuestionIndex(0);
      })
      .catch((err) => {
        console.error("Failed to load practice questions:", err);
        setError(err.message || "Failed to load practice questions for this course.");
        setQuestions([]);
        setCurrentQuestionIndex(0);
        setProgress({ reviewed: 0, total: 0 });
      })
      .finally(() => {
        setQuestionsLoading(false);
      });
  }, [studentId, selectedCourseId, activeTab]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  // Handle module tab change (resets index to 0)
  const handleModuleTabChange = (newTab: number | "final") => {
    setActiveTab(newTab);
    setCurrentQuestionIndex(0);
  };

  // Handle Next Question
  const handleNextQuestion = useCallback(() => {
    setCurrentQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1));
  }, [questions.length]);

  // Handle Previous Question
  const handlePreviousQuestion = useCallback(() => {
    setCurrentQuestionIndex((prev) => Math.max(0, prev - 1));
  }, []);

  // Handle direct jump to question
  const handleJumpToQuestion = useCallback((index: number) => {
    if (index >= 0 && index < questions.length) {
      setCurrentQuestionIndex(index);
    }
  }, [questions.length]);

  // Keyboard navigation shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const activeElement = document.activeElement;
      const isInput =
        activeElement?.tagName === "INPUT" ||
        activeElement?.tagName === "TEXTAREA" ||
        activeElement?.getAttribute("contenteditable") === "true";

      if (isInput) return;

      if (e.key === "ArrowRight" && currentQuestionIndex < questions.length - 1) {
        e.preventDefault();
        handleNextQuestion();
      } else if (e.key === "ArrowLeft" && currentQuestionIndex > 0) {
        e.preventDefault();
        handlePreviousQuestion();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [currentQuestionIndex, questions.length, handleNextQuestion, handlePreviousQuestion]);

  // Handle progress update when a question is reviewed
  const handleQuestionReviewed = (questionId: number) => {
    setQuestions((prevQuestions) =>
      prevQuestions.map((q) => {
        if (q.question_id === questionId) {
          return { ...q, is_reviewed: true };
        }
        return q;
      })
    );

    const moduleId = activeTab === "final" ? null : activeTab;
    if (selectedCourseId) {
      getPracticeQuestions({ studentId, courseId: selectedCourseId, moduleId })
        .then((res) => {
          if (res?.module_progress) {
            setProgress(res.module_progress);
          }
        })
        .catch(() => {
          setProgress((prev) => ({
            ...prev,
            reviewed: Math.min(prev.total, prev.reviewed + 1),
          }));
        });
    }
  };

  const selectedCourse = useMemo(() => {
    return courses.find((c) => c.course_id === selectedCourseId) || null;
  }, [courses, selectedCourseId]);

  const currentQuestion = questions[currentQuestionIndex] || null;

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 sm:py-8 space-y-6">
      {/* Universal Payment Overdue Banner */}
      <PaymentOverdueBanner />

      {/* Page Header & Enrolled Course Selector */}
      <header className="space-y-4 border-b border-outline-variant/60 pb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
                <Sparkles className="w-5 h-5" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
                Practice Questions
              </h1>
            </div>
            <p className="text-sm font-body-md text-on-surface-variant">
              Select your enrolled course and module to practice self-study revision questions one by one.
            </p>
          </div>

          {/* Premium Custom Enrolled Course Selector */}
          {courses.length > 0 && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                disabled={coursesLoading}
                onClick={() => {
                  if (courses.length > 1) {
                    setIsCourseDropdownOpen(!isCourseDropdownOpen);
                  }
                }}
                className={`w-full sm:min-w-[320px] max-w-md bg-white dark:bg-slate-900 border rounded-2xl p-3 shadow-xs flex items-center justify-between gap-3 text-left transition-all duration-200 ${
                  courses.length > 1
                    ? "cursor-pointer hover:border-primary hover:shadow-md active:scale-[0.99]"
                    : "cursor-default"
                } ${
                  isCourseDropdownOpen
                    ? "border-primary ring-4 ring-primary/10 shadow-md"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/10 to-teal-500/20 dark:from-emerald-500/20 dark:to-teal-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Enrolled Course
                      </span>
                      <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        Active
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate leading-tight">
                      {selectedCourse?.course_name || "Select Course"}
                    </h3>
                  </div>
                </div>

                {courses.length > 1 && (
                  <div className="flex items-center gap-1 pl-2 border-l border-slate-200 dark:border-slate-800 text-slate-400 shrink-0">
                    <span className="text-[11px] font-medium hidden sm:inline text-slate-500 dark:text-slate-400">
                      Switch
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isCourseDropdownOpen ? "rotate-180 text-primary" : ""
                      }`}
                    />
                  </div>
                )}
              </button>

              {/* Floating Dropdown List of Enrolled Courses */}
              {isCourseDropdownOpen && courses.length > 1 && (
                <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-full sm:w-[360px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 animate-in fade-in-0 zoom-in-95 duration-150 backdrop-blur-md">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800/80 mb-1 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Your Enrolled Courses
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {courses.length} Available
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-1 pr-0.5">
                    {courses.map((c) => {
                      const isSelected = c.course_id === selectedCourseId;
                      return (
                        <button
                          key={c.course_id}
                          type="button"
                          onClick={() => {
                            setSelectedCourseId(c.course_id);
                            setIsCourseDropdownOpen(false);
                          }}
                          className={`w-full p-2.5 rounded-xl text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                            isSelected
                              ? "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 text-emerald-900 dark:text-emerald-100 font-semibold"
                              : "hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? "bg-emerald-600 text-white shadow-xs"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                              }`}
                            >
                              <BookOpen className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs sm:text-sm font-bold truncate leading-tight">
                                {c.course_name}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                {c.durationWeeks
                                  ? `${c.durationWeeks} Weeks • Active Batch`
                                  : "Complete Exam Curriculum"}
                              </p>
                            </div>
                          </div>

                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* No Enrolled Courses State */}
      {!coursesLoading && courses.length === 0 ? (
        <div className="bg-surface border border-outline-variant rounded-2xl p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto">
            <GraduationCap className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-on-surface">No Enrolled Courses Found</h3>
            <p className="text-sm text-on-surface-variant max-w-md mx-auto mt-1">
              You are not currently enrolled in any active courses. Once you are enrolled in a batch or course, your practice questions will appear here.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Progress Card */}
          <ProgressBar reviewed={progress.reviewed} total={progress.total} />

          {/* Module Tabs & Questions for Selected Course */}
          <section className="space-y-5">
            <ModuleTabs
              modules={modules}
              activeTab={activeTab}
              onChange={handleModuleTabChange}
              loading={questionsLoading || modulesLoading}
            />

            {/* Error Banner */}
            {error && (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl flex items-center gap-3 text-rose-700 dark:text-rose-300 text-sm font-medium">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Loading Skeletons */}
            {questionsLoading ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 animate-pulse">
                <div className="flex items-center justify-between">
                  <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded-xl w-36" />
                  <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl w-24" />
                </div>
                <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded-2xl w-full" />
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-14 bg-slate-100 dark:bg-slate-800/60 rounded-2xl w-full" />
                  ))}
                </div>
              </div>
            ) : questions.length === 0 ? (
              /* Empty State */
              <div className="bg-surface border border-outline-variant rounded-2xl p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-surface-variant flex items-center justify-center mx-auto text-on-surface-variant">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-on-surface">No Questions Found</h3>
                <p className="text-sm text-on-surface-variant max-w-sm mx-auto">
                  There are currently no practice questions for this module in{" "}
                  <span className="font-semibold text-on-surface">
                    {selectedCourse?.course_name || "this course"}
                  </span>
                  . Please select another module tab.
                </p>
              </div>
            ) : (
              /* Step-by-Step Question Card with Next/Previous Controls */
              currentQuestion && (
                <PracticeQuestionCard
                  question={currentQuestion}
                  currentIndex={currentQuestionIndex}
                  totalQuestions={questions.length}
                  studentId={studentId}
                  onQuestionReviewed={handleQuestionReviewed}
                  onNext={handleNextQuestion}
                  onPrevious={handlePreviousQuestion}
                  hasNext={currentQuestionIndex < questions.length - 1}
                  hasPrevious={currentQuestionIndex > 0}
                  questions={questions}
                  onJumpToQuestion={handleJumpToQuestion}
                />
              )
            )}
          </section>
        </>
      )}
    </main>
  );
}
