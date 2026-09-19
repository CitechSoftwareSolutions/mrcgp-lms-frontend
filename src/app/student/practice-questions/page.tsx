"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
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
import QuestionAccordionItem from "@/components/practice-questions/QuestionAccordionItem";
import {
  AlertCircle,
  HelpCircle,
  BookOpen,
  ChevronRight,
  GraduationCap,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

export default function PracticeQuestionsPage() {
  const { user } = useAuth();
  const studentId = user?.student?.studentId || user?.userId || 1;

  // Enrolled Courses state
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [coursesLoading, setCoursesLoading] = useState(true);

  // Modules state for selected course
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [activeTab, setActiveTab] = useState<number | "final">("final");
  const [modulesLoading, setModulesLoading] = useState(false);

  // Questions state for selected course & module
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [progress, setProgress] = useState<ModuleProgress>({ reviewed: 0, total: 0 });
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Single expanded question accordion state
  const [expandedQuestionId, setExpandedQuestionId] = useState<number | null>(null);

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
        }
      })
      .catch((err) => {
        console.warn("Failed to load course modules:", err);
        if (isMounted) {
          setModules([]);
          setActiveTab("final");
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

        // Auto-expand the first question by default
        if (fetchedQuestions.length > 0) {
          setExpandedQuestionId(fetchedQuestions[0].question_id);
        } else {
          setExpandedQuestionId(null);
        }
      })
      .catch((err) => {
        console.error("Failed to load practice questions:", err);
        setError(err.message || "Failed to load practice questions for this course.");
        setQuestions([]);
        setProgress({ reviewed: 0, total: 0 });
      })
      .finally(() => {
        setQuestionsLoading(false);
      });
  }, [studentId, selectedCourseId, activeTab]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  // Handle accordion expansion
  const handleAccordionToggle = (questionId: number) => {
    setExpandedQuestionId((prev) => (prev === questionId ? null : questionId));
  };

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

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 sm:py-8 space-y-6">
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
              Select your enrolled course and module to practice self-study revision questions.
            </p>
          </div>

          {/* Enrolled Course Dropdown Selector */}
          {courses.length > 0 && (
            <div className="bg-surface border border-outline-variant rounded-2xl p-3 shadow-xs flex items-center gap-3 min-w-[280px]">
              <div className="p-2.5 bg-primary/10 text-primary rounded-xl shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  Enrolled Course
                </label>
                <div className="relative">
                  <select
                    disabled={coursesLoading}
                    value={selectedCourseId || ""}
                    onChange={(e) => setSelectedCourseId(Number(e.target.value))}
                    className="w-full appearance-none bg-transparent text-sm font-bold text-on-surface pr-6 focus:outline-none cursor-pointer truncate"
                  >
                    {courses.map((c) => (
                      <option key={c.course_id} value={c.course_id}>
                        {c.course_name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">
                    <ChevronRight className="w-4 h-4 rotate-90" />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Multi-Course Selection Pills if student is enrolled in multiple courses */}
        {courses.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1">
            <span className="text-xs font-semibold text-on-surface-variant shrink-0">
              Your Enrolled Courses:
            </span>
            {courses.map((c) => {
              const isSelected = c.course_id === selectedCourseId;
              return (
                <button
                  key={c.course_id}
                  type="button"
                  onClick={() => setSelectedCourseId(c.course_id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? "bg-primary text-on-primary shadow-xs"
                      : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{c.course_name}</span>
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 ml-0.5" />}
                </button>
              );
            })}
          </div>
        )}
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
          <section className="space-y-4">
            <ModuleTabs
              modules={modules}
              activeTab={activeTab}
              onChange={(newTab) => {
                setActiveTab(newTab);
              }}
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
              <div className="space-y-4 pt-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-surface border border-outline-variant rounded-2xl p-lg space-y-3 animate-pulse"
                  >
                    <div className="h-4 bg-surface-variant rounded-md w-1/4" />
                    <div className="h-4 bg-surface-variant rounded-md w-3/4" />
                  </div>
                ))}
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
              /* Vertical Accordion List of Course-Specific Questions */
              <div className="space-y-4 pt-2">
                {questions.map((question, idx) => (
                  <QuestionAccordionItem
                    key={question.question_id}
                    question={question}
                    index={idx + 1}
                    isExpanded={expandedQuestionId === question.question_id}
                    onToggle={() => handleAccordionToggle(question.question_id)}
                    studentId={studentId}
                    onQuestionReviewed={handleQuestionReviewed}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
