"use client";

import { useEffect, useState, useCallback } from "react";
import {
  getCourses,
  getCourseModules,
  getPracticeQuestions,
  Course,
  CourseModule,
  PracticeQuestion,
  ModuleProgress,
} from "@/lib/api";
import ProgressBar from "@/components/practice-questions/ProgressBar";
import ModuleTabs from "@/components/practice-questions/ModuleTabs";
import QuestionAccordionItem from "@/components/practice-questions/QuestionAccordionItem";
import { AlertCircle, HelpCircle, BookOpen, ChevronRight } from "lucide-react";

const DEFAULT_STUDENT_ID = 1;

export default function PracticeQuestionsPage() {
  const [studentId] = useState<number>(DEFAULT_STUDENT_ID);

  // Courses state
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number>(1);
  const [coursesLoading, setCoursesLoading] = useState(true);

  // Modules state
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [activeTab, setActiveTab] = useState<number | "final">("final");
  const [modulesLoading, setModulesLoading] = useState(true);

  // Questions state
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [progress, setProgress] = useState<ModuleProgress>({ reviewed: 0, total: 0 });
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Single expanded question state
  const [expandedQuestionId, setExpandedQuestionId] = useState<number | null>(null);

  // 1. Fetch available courses on mount
  useEffect(() => {
    let isMounted = true;
    setCoursesLoading(true);
    getCourses()
      .then((data) => {
        if (isMounted) {
          const list = Array.isArray(data) ? data : [];
          setCourses(list);
          if (list.length > 0) {
            setSelectedCourseId(list[0].course_id);
          }
        }
      })
      .catch(() => {
        if (isMounted) setCourses([]);
      })
      .finally(() => {
        if (isMounted) setCoursesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Fetch modules whenever selectedCourseId changes
  useEffect(() => {
    if (!selectedCourseId) return;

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
      .catch(() => {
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

  // 3. Fetch practice questions whenever activeTab or selectedCourseId changes
  const loadQuestions = useCallback(() => {
    if (!selectedCourseId) return;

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

        // Auto-expand the first question by default if none expanded
        if (fetchedQuestions.length > 0) {
          setExpandedQuestionId(fetchedQuestions[0].question_id);
        } else {
          setExpandedQuestionId(null);
        }
      })
      .catch((err) => {
        setError(err.message || "Failed to load practice questions. Please try again.");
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

  // Handle accordion expansion (only one open at a time)
  const handleAccordionToggle = (questionId: number) => {
    setExpandedQuestionId((prev) => (prev === questionId ? null : questionId));
  };

  // Handle progress update when a question is checked
  const handleQuestionReviewed = (questionId: number) => {
    setQuestions((prevQuestions) =>
      prevQuestions.map((q) => {
        if (q.question_id === questionId) {
          return { ...q, is_reviewed: true };
        }
        return q;
      })
    );

    // Refetch updated module progress from backend
    const moduleId = activeTab === "final" ? null : activeTab;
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
  };

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 sm:py-8 space-y-6">
      {/* Page Header & Course Selector */}
      <header className="space-y-4 border-b border-outline-variant/60 pb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
              Practice Questions
            </h1>
            <p className="text-sm font-body-md text-on-surface-variant mt-1">
              Select your course and module to practice self-study revision questions.
            </p>
          </div>

          {/* Course Selector Dropdown */}
          <div className="bg-surface border border-outline-variant rounded-2xl p-3 shadow-xs flex items-center gap-3 min-w-[280px]">
            <div className="p-2.5 bg-primary/10 text-primary rounded-xl shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                Select Course
              </label>
              <div className="relative">
                <select
                  disabled={coursesLoading}
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(Number(e.target.value))}
                  className="w-full appearance-none bg-transparent text-sm font-bold text-on-surface pr-6 focus:outline-none cursor-pointer"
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
        </div>
      </header>

      {/* Progress Card */}
      <ProgressBar reviewed={progress.reviewed} total={progress.total} />

      {/* Module Tabs & Questions */}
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
            <h3 className="text-base font-bold text-on-surface">No Practice Questions Found</h3>
            <p className="text-sm text-on-surface-variant max-w-sm mx-auto">
              There are currently no practice questions available for this module. Please select another module tab or course.
            </p>
          </div>
        ) : (
          /* Vertical Accordion List of Questions */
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
    </main>
  );
}
