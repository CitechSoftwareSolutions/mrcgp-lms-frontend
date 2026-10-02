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
  Check,
} from "lucide-react";
import { MedicalDNALoader } from "@/components/common/MedicalDNALoader";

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
    const moduleId = activeTab === "final" ? null : activeTab;
    if (selectedCourseId) {
      getPracticeQuestions({ studentId, courseId: selectedCourseId, moduleId })
        .then((res) => {
          if (res?.questions && res.questions.length > 0) {
            setQuestions(res.questions);
          } else {
            setQuestions((prevQuestions) =>
              prevQuestions.map((q) => {
                if (q.question_id === questionId) {
                  return { ...q, is_reviewed: true };
                }
                return q;
              })
            );
          }
          if (res?.module_progress) {
            setProgress(res.module_progress);
          }
        })
        .catch(() => {
          setQuestions((prevQuestions) =>
            prevQuestions.map((q) => {
              if (q.question_id === questionId) {
                return { ...q, is_reviewed: true };
              }
              return q;
            })
          );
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
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Page Header & Enrolled Course Selector */}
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
            Select your enrolled course and module to practice self-study revision questions one by one.
          </p>

          {progress.total > 0 && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Total: {progress.total}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary/10 dark:bg-primary/20 text-primary dark:text-emerald-300 border border-primary/20 dark:border-primary/40">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Reviewed: {progress.reviewed}
              </span>
            </div>
          )}
        </div>

        {/* Actions & Course Selector in Top Right */}
        <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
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
                  className={`w-full sm:min-w-[280px] max-w-md bg-white dark:bg-slate-900 border rounded-2xl p-2.5 sm:p-3 shadow-xs flex items-center justify-between gap-3 text-left transition-all duration-200 ${
                    courses.length > 1
                      ? "cursor-pointer hover:border-primary hover:shadow-md active:scale-[0.99]"
                      : "cursor-default"
                  } ${
                    isCourseDropdownOpen
                      ? "border-primary ring-4 ring-primary/10 shadow-md"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 dark:text-slate-500 leading-none">
                        Active Curriculum
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                        {selectedCourse?.course_name || "Select Course"}
                      </p>
                    </div>
                  </div>

                  {courses.length > 1 && (
                    <div className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isCourseDropdownOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  )}
                </button>

                {/* Dropdown Menu */}
                {isCourseDropdownOpen && courses.length > 1 && (
                  <div className="absolute right-0 mt-2 w-full min-w-[300px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-2 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 mb-1">
                      Switch Active Course
                    </div>
                    <div className="space-y-1 max-h-60 overflow-y-auto">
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
      </div>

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

          {/* Module Cards & Questions for Selected Course */}
          <section className="space-y-6">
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

            {/* Loading State */}
            {questionsLoading ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 flex items-center justify-center shadow-2xs">
                <MedicalDNALoader
                  size={56}
                  speed={2.2}
                  text="Loading Practice Questions..."
                />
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
                  . Please select another module card.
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
    </div>
  );
}
