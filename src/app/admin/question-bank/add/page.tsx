"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createQuestion, ApiError, API_BASE } from "@/lib/api";

type Course = { course_id: number; course_name: string };
type Module = { module_id: number; module_name: string };
type Option = { option_text: string; is_correct: boolean };

const QUESTION_TYPES = [
  { value: "mcq", label: "Multiple Choice" },
  { value: "true_false", label: "True/False" },
  { value: "short_answer", label: "Short Answer" },
];

const DIFFICULTIES = ["easy", "medium", "hard"] as const;

export default function AddQuestionPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [modules, setModules] = useState<Module[]>([]);

  const [courseId, setCourseId] = useState<number | "">("");
  const [category, setCategory] = useState<"modular" | "final">("modular");
  const [moduleId, setModuleId] = useState<number | "">("");
  const [questionType, setQuestionType] = useState<"mcq" | "true_false" | "short_answer">("mcq");
  const [questionText, setQuestionText] = useState("");
  const [marks, setMarks] = useState(1);
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>("medium");
  const [options, setOptions] = useState<Option[]>([
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  // Load courses on mount
  useEffect(() => {
    fetch(`${API_BASE}/courses`)
      .then((r) => r.json())
      .then((json) => setCourses(json.data || []))
      .catch(() => {});
  }, []);

  // Load modules when course changes
  useEffect(() => {
    if (!courseId) {
      setModules([]);
      return;
    }
    fetch(`${API_BASE}/courses/${courseId}/modules`)
      .then((r) => r.json())
      .then((json) => setModules(json.data || []))
      .catch(() => {});
  }, [courseId]);

  function updateOption(index: number, text: string) {
    setOptions((prev) => prev.map((o, i) => (i === index ? { ...o, option_text: text } : o)));
  }

  function setCorrectOption(index: number) {
    setOptions((prev) => prev.map((o, i) => ({ ...o, is_correct: i === index })));
  }

  function addOption() {
    setOptions((prev) => [...prev, { option_text: "", is_correct: false }]);
  }

  function removeOption(index: number) {
    setOptions((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(saveAndAddAnother: boolean) {
    setFieldErrors({});

    if (!courseId) {
      setFieldErrors({ course_id: "Course is required" });
      return;
    }

    setSubmitting(true);
    try {
      await createQuestion({
        course_id: Number(courseId),
        category,
        module_id: category === "modular" ? Number(moduleId) : null,
        question_type: questionType,
        question_text: questionText,
        marks,
        difficulty,
        options: questionType === "mcq" ? options.filter((o) => o.option_text.trim()) : [],
      });

      setToast("Question added successfully");
      setTimeout(() => setToast(null), 3000);

      if (saveAndAddAnother) {
        // Reset the form but keep course/module/category selected for fast entry
        setQuestionText("");
        setOptions([
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
        ]);
        setMarks(1);
      } else {
        router.push("/admin/question-bank");
      }
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const mapped: Record<string, string> = {};
        err.errors.forEach((e) => (mapped[e.field] = e.message));
        setFieldErrors(mapped);
      } else {
        setFieldErrors({ _general: "Something went wrong. Please try again." });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex-1 p-lg md:p-xl bg-background max-w-container-max mx-auto w-full pb-32">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 bg-primary text-on-primary px-md py-sm rounded-lg shadow-lg font-label-md text-label-md z-50">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="mb-xl">
        <nav aria-label="Breadcrumb" className="flex text-label-md font-label-md text-secondary mb-sm">
          <ol className="inline-flex items-center space-x-1 md:space-x-2">
            <li>
              <Link className="hover:text-primary transition-colors" href="/admin/question-bank">
                Question Bank
              </Link>
            </li>
            <li className="flex items-center">
              <span className="material-symbols-outlined text-[16px] mx-1">chevron_right</span>
              <span className="text-on-surface">Add New</span>
            </li>
          </ol>
        </nav>
        <h2 className="font-headline-md text-headline-md text-on-surface">Add New Question</h2>
      </div>

      {fieldErrors._general && (
        <div className="mb-md p-md bg-error-container text-on-error-container rounded-lg text-body-sm">
          {fieldErrors._general}
        </div>
      )}

      {/* Form Card */}
      <div className="bg-surface border border-surface-variant rounded-lg p-lg md:p-xl shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-xl mb-xl">
          {/* Course */}
          <div className="flex flex-col gap-sm">
            <label className="font-label-md text-label-md text-on-surface font-semibold">Course</label>
            <div className="relative">
              <select
                className="w-full appearance-none bg-surface border border-surface-variant rounded-lg px-md py-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value ? Number(e.target.value) : "")}
              >
                <option value="">Select course</option>
                {courses.map((c) => (
                  <option key={c.course_id} value={c.course_id}>
                    {c.course_name}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none">
                expand_more
              </span>
            </div>
            {fieldErrors.course_id && <p className="text-error text-label-sm">{fieldErrors.course_id}</p>}
          </div>

          {/* Category Type */}
          <div className="flex flex-col gap-sm">
            <label className="font-label-md text-label-md text-on-surface font-semibold">Category Type</label>
            <div className="flex bg-surface-container-low p-1 rounded-lg border border-surface-variant h-[42px]">
              <button
                type="button"
                onClick={() => setCategory("modular")}
                className={`flex-1 rounded-md font-label-sm text-label-sm transition-colors ${
                  category === "modular"
                    ? "bg-surface shadow-sm text-primary font-semibold border border-surface-variant"
                    : "text-secondary font-medium hover:bg-surface-container-high"
                }`}
              >
                Modular
              </button>
              <button
                type="button"
                onClick={() => setCategory("final")}
                className={`flex-1 rounded-md font-label-sm text-label-sm transition-colors ${
                  category === "final"
                    ? "bg-surface shadow-sm text-primary font-semibold border border-surface-variant"
                    : "text-secondary font-medium hover:bg-surface-container-high"
                }`}
              >
                Final
              </button>
            </div>
          </div>

          {/* Module — only when category is modular */}
          {category === "modular" && (
            <div className="flex flex-col gap-sm">
              <label className="font-label-md text-label-md text-on-surface font-semibold">Module</label>
              <div className="relative">
                <select
                  className="w-full appearance-none bg-surface border border-surface-variant rounded-lg px-md py-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                >
                  <option value="">Select module</option>
                  {modules.map((m) => (
                    <option key={m.module_id} value={m.module_id}>
                      {m.module_name}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none">
                  expand_more
                </span>
              </div>
              {fieldErrors.module_id && <p className="text-error text-label-sm">{fieldErrors.module_id}</p>}
            </div>
          )}

          {/* Question Type */}
          <div className="flex flex-col gap-sm">
            <label className="font-label-md text-label-md text-on-surface font-semibold">Question Type</label>
            <div className="relative">
              <select
                className="w-full appearance-none bg-surface border border-surface-variant rounded-lg px-md py-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                value={questionType}
                onChange={(e) => setQuestionType(e.target.value as typeof questionType)}
              >
                {QUESTION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none">
                expand_more
              </span>
            </div>
          </div>
        </div>

        <hr className="border-surface-variant my-xl" />

        {/* Question Text */}
        <div className="flex flex-col gap-sm mb-xl">
          <label className="font-label-md text-label-md text-on-surface font-semibold">Question Text</label>
          <textarea
            className="w-full p-md min-h-[120px] font-body-sm text-body-sm text-on-surface resize-y focus:outline-none bg-surface border border-surface-variant rounded-lg focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            placeholder="Enter the question text here..."
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
          />
          {fieldErrors.question_text && (
            <p className="text-error text-label-sm">{fieldErrors.question_text}</p>
          )}
        </div>

        {/* Options — only for MCQ */}
        {questionType === "mcq" && (
          <div className="flex flex-col gap-md mb-xl">
            <label className="font-label-md text-label-md text-on-surface font-semibold">
              Options (Select Correct Answer)
            </label>
            <div className="flex flex-col gap-sm">
              {options.map((opt, i) => (
                <div className="flex items-center gap-md group" key={i}>
                  <input
                    type="radio"
                    name="correct_answer"
                    checked={opt.is_correct}
                    onChange={() => setCorrectOption(i)}
                    className="w-4 h-4 text-primary bg-surface border-surface-variant focus:ring-primary focus:ring-2 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={opt.option_text}
                    onChange={(e) => updateOption(i, e.target.value)}
                    placeholder={`Option ${i + 1}`}
                    className={`flex-1 bg-surface border rounded-lg px-md py-2 font-body-sm text-body-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary transition-all ${
                      opt.is_correct ? "border-primary" : "border-surface-variant"
                    }`}
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(i)}
                      className="text-secondary hover:text-error opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <span className="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
            {fieldErrors.options && <p className="text-error text-label-sm">{fieldErrors.options}</p>}
            <button
              type="button"
              onClick={addOption}
              className="inline-flex items-center gap-xs text-primary font-label-md text-label-md font-semibold hover:text-on-primary-container transition-colors w-fit"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Add Option
            </button>
          </div>
        )}

        <hr className="border-surface-variant my-xl" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-xl">
          {/* Marks */}
          <div className="flex flex-col gap-sm">
            <label className="font-label-md text-label-md text-on-surface font-semibold">Marks</label>
            <input
              type="number"
              min={1}
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value))}
              className="w-full bg-surface border border-surface-variant rounded-lg px-md py-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            />
            {fieldErrors.marks && <p className="text-error text-label-sm">{fieldErrors.marks}</p>}
          </div>

          {/* Difficulty */}
          <div className="flex flex-col gap-sm">
            <label className="font-label-md text-label-md text-on-surface font-semibold">Difficulty Level</label>
            <div className="relative">
              <select
                className="w-full appearance-none bg-surface border border-surface-variant rounded-lg px-md py-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d[0].toUpperCase() + d.slice(1)}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none">
                expand_more
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="fixed bottom-0 left-0 md:left-64 right-0 bg-surface border-t border-surface-variant p-md px-lg md:px-xl flex justify-between items-center z-30 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <Link href="/admin/question-bank" className="font-label-md text-label-md text-secondary hover:text-on-surface font-medium transition-colors">
          Cancel
        </Link>
        <div className="flex gap-md">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit(true)}
            className="font-label-md text-label-md text-on-surface font-semibold border border-surface-variant rounded-lg px-lg py-2 hover:bg-surface-container-low transition-colors bg-surface disabled:opacity-50"
          >
            Save & Add Another
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit(false)}
            className="font-label-md text-label-md text-white font-semibold bg-primary-container rounded-lg px-lg py-2 hover:bg-on-primary-container transition-colors shadow-sm disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save Question"}
          </button>
        </div>
      </div>
    </main>
  );
}
