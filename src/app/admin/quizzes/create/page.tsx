"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createQuizApi,
  getBatchesApi,
  Batch,
} from "@/lib/quizzes/api";
import { getCourseModules, getPracticeQuestions, CourseModule, PracticeQuestion } from "@/lib/api";
import {
  ArrowLeft,
  ChevronRight,
  Shuffle,
  HelpCircle,
  Search,
  GripVertical,
  RefreshCw,
  Loader2,
  CheckCircle2,
} from "lucide-react";

export default function CreateQuizPage() {
  const router = useRouter();

  // Tab State
  const [setupMode, setSetupMode] = useState<"manual" | "automatic">("manual");

  // Form State: Quiz Details
  const [examType, setExamType] = useState<"MOCK" | "QUIZ">("MOCK");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState<number | "">(15000);
  const [batchId, setBatchId] = useState<number | "">(1);
  const [moduleId, setModuleId] = useState<number | "">("");
  const [category, setCategory] = useState<"modular" | "final">("modular");
  const [durationMins, setDurationMins] = useState<number>(60);
  const [startAt, setStartAt] = useState<string>(() => new Date().toISOString().slice(0, 16));
  const [endAt, setEndAt] = useState<string>(() => new Date(Date.now() + 86400000).toISOString().slice(0, 16));
  const [passMarks, setPassMarks] = useState<number>(20);

  // Manual Mode State: Question Selection
  const [questionBank, setQuestionBank] = useState<PracticeQuestion[]>([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<number[]>([]);
  const [qSearch, setQSearch] = useState("");
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Automatic Mode State: Rules
  const [questionPool, setQuestionPool] = useState<"module" | "final" | "all">("all");
  const [totalAutoQuestions, setTotalAutoQuestions] = useState<number>(50);
  const [easyCount, setEasyCount] = useState<number>(15);
  const [mediumCount, setMediumCount] = useState<number>(25);
  const [hardCount, setHardCount] = useState<number>(10);
  const [randomPerStudent, setRandomPerStudent] = useState<boolean>(true);
  const [previewQuestions, setPreviewQuestions] = useState<PracticeQuestion[]>([]);

  // Loaded Options Data
  const [batches, setBatches] = useState<Batch[]>([]);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // 1. Fetch Batches & Modules
  useEffect(() => {
    getBatchesApi().then((data) => {
      setBatches(data || []);
      if (data && data.length > 0) {
        setBatchId(data[0].batch_id);
      }
    });
    getCourseModules(1).then((data) => setModules(Array.isArray(data) ? data : []));
  }, []);

  // 2. Fetch Question Bank Items
  useEffect(() => {
    setLoadingQuestions(true);
    getPracticeQuestions({ studentId: 1, courseId: 1, limit: 100 })
      .then((res) => {
        const qList = res?.questions || [];
        setQuestionBank(qList);
        setPreviewQuestions(qList.slice(0, 3));
      })
      .catch(() => setQuestionBank([]))
      .finally(() => setLoadingQuestions(false));
  }, []);

  // Filtered Question Bank for Manual list
  const filteredQuestionBank = questionBank.filter((q) => {
    if (!qSearch.trim()) return true;
    const s = qSearch.toLowerCase();
    return (
      q.question_text.toLowerCase().includes(s) ||
      (q.question_type || "").toLowerCase().includes(s)
    );
  });

  // Calculate Total Marks for Manual Selection
  const manualTotalMarks = selectedQuestionIds.reduce((acc) => {
    return acc + 1;
  }, 0);

  const totalMarks = setupMode === "manual" ? manualTotalMarks : totalAutoQuestions * 1;

  // Toggle Question Checkbox in Manual list
  const toggleQuestionSelection = (qId: number) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  // Trigger Random Preview Sampling
  const handleGeneratePreview = () => {
    const shuffled = [...questionBank].sort(() => 0.5 - Math.random());
    setPreviewQuestions(shuffled.slice(0, 3));
  };

  // Submit Handler
  const handleSubmit = async (publishStatus: "DRAFT" | "PUBLISHED") => {
    if (!title.trim()) {
      alert("Please enter a quiz title");
      return;
    }
    if (examType === "MOCK" && (price === "" || Number(price) <= 0)) {
      alert("Please enter a valid price in LKR for the mock exam");
      return;
    }
    if (!batchId) {
      alert("Please select a batch");
      return;
    }
    if (!startAt || isNaN(new Date(startAt).getTime())) {
      alert("Please select a valid Start Date & Time");
      return;
    }
    if (!endAt || isNaN(new Date(endAt).getTime())) {
      alert("Please select a valid End Date & Time");
      return;
    }
    if (new Date(endAt) <= new Date(startAt)) {
      alert("End Date & Time must be after Start Date & Time");
      return;
    }
    if (setupMode === "manual" && selectedQuestionIds.length === 0) {
      alert("Please select at least 1 question for manual setup");
      return;
    }

    setSubmitting(true);
    try {
      await createQuizApi({
        title: title.trim(),
        exam_type: examType,
        price: examType === "MOCK" && price !== "" ? Number(price) : undefined,
        currency_code: "LKR",
        batch_id: Number(batchId),
        module_id: category === "modular" && moduleId ? Number(moduleId) : null,
        category,
        duration_mins: Number(durationMins) || 60,
        start_at: new Date(startAt).toISOString(),
        end_at: new Date(endAt).toISOString(),
        pass_marks: Number(passMarks) || Math.round(totalMarks * 0.5),
        total_marks: totalMarks,
        status: publishStatus,
        selection_mode: setupMode,
        question_ids: setupMode === "manual" ? selectedQuestionIds : undefined,
        question_pool: setupMode === "automatic" ? questionPool : undefined,
        total_questions: setupMode === "automatic" ? totalAutoQuestions : undefined,
        easy_count: setupMode === "automatic" ? easyCount : undefined,
        medium_count: setupMode === "automatic" ? mediumCount : undefined,
        hard_count: setupMode === "automatic" ? hardCount : undefined,
        random_per_student: setupMode === "automatic" ? randomPerStudent : undefined,
      });

      setToast(`${examType === "MOCK" ? "Mock Exam" : "Quiz"} ${publishStatus === "PUBLISHED" ? "published" : "saved as draft"} successfully`);
      setTimeout(() => {
        router.push("/admin/quizzes");
      }, 1200);
    } catch (err: any) {
      alert(err.message || "Failed to save quiz");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full font-sans text-slate-900 dark:text-slate-100 pb-36 space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 flex items-center gap-3 bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50 animate-in fade-in duration-300">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toast}</span>
        </div>
      )}

      {/* Header & Breadcrumbs */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            <Link className="hover:text-[#006c49] dark:hover:text-emerald-400 transition-colors flex items-center gap-1" href="/admin/quizzes">
              <ArrowLeft className="w-3.5 h-3.5" />
              Quizzes
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-900 dark:text-slate-200 font-semibold">Create New</span>
          </nav>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-[#006c49] dark:text-emerald-400">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Create Quiz
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Setup new clinical assessment items manually or configure automatic randomized pool selection.
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 space-y-6">
        {/* Setup Mode Tabs */}
        <div className="flex p-1 bg-slate-200/80 dark:bg-slate-800 rounded-xl w-fit border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setSetupMode("manual")}
            className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              setupMode === "manual"
                ? "bg-white dark:bg-slate-900 text-[#006c49] dark:text-emerald-400 shadow-sm border border-slate-200 dark:border-slate-700"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:white"
            }`}
          >
            Manual Setup
          </button>
          <button
            type="button"
            onClick={() => setSetupMode("automatic")}
            className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              setupMode === "automatic"
                ? "bg-white dark:bg-slate-900 text-[#006c49] dark:text-emerald-400 shadow-sm border border-slate-200 dark:border-slate-700"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:white"
            }`}
          >
            <Shuffle className="w-3.5 h-3.5 text-[#006c49]" />
            Automatic Random Selection
          </button>
        </div>

        {/* Two Column Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Quiz Details Form */}
          <div className="lg:col-span-6 space-y-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 dark:text-white pb-4 mb-6 border-b border-slate-100 dark:border-slate-800">
                Quiz Details
              </h2>
              <form className="space-y-4">
                {/* Exam Type Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Exam Type <span className="text-[#006c49]">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setExamType("MOCK")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        examType === "MOCK"
                          ? "bg-[#006c49] text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      Mock Exam (Website /exams)
                    </button>
                    <button
                      type="button"
                      onClick={() => setExamType("QUIZ")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        examType === "QUIZ"
                          ? "bg-[#006c49] text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      Internal Course Quiz
                    </button>
                  </div>
                  {examType === "MOCK" && (
                    <p className="text-[11px] text-[#006c49] dark:text-emerald-400 mt-1.5 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      Appears on the MedInstitute website (/exams) as a locked mock exam for student registration & payment.
                    </p>
                  )}
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    {examType === "MOCK" ? "Mock Exam Title" : "Quiz Title"} <span className="text-[#006c49]">*</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={examType === "MOCK" ? "e.g., MRCGP AKT Comprehensive Mock Exam 1" : "e.g., Cardiology Final Assessment"}
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#006c49] focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                {/* Price in LKR (Shown for Mock Exams) */}
                {examType === "MOCK" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                      <span>Exam Price (LKR) <span className="text-[#006c49]">*</span></span>
                      <span className="text-[11px] font-normal text-slate-500 lowercase">Shown to students in LKR</span>
                    </label>
                    <div className="relative rounded-xl">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-200/90 dark:bg-slate-700 px-2 py-0.5 rounded-md">
                          LKR
                        </span>
                      </div>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={price}
                        onChange={(e) => setPrice(e.target.value === "" ? "" : Number(e.target.value))}
                        placeholder="e.g. 15000"
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl pl-16 pr-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#006c49] focus:ring-2 focus:ring-emerald-500/20 transition-all"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {price !== "" && Number(price) > 0 ? (
                        <span>Students will be charged <strong className="text-[#006c49] dark:text-emerald-400">LKR {Number(price).toLocaleString()}</strong> to unlock this mock exam.</span>
                      ) : (
                        <span>Enter the registration fee in Sri Lankan Rupees (LKR).</span>
                      )}
                    </p>
                  </div>
                )}

                {/* Batch & Module */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Batch <span className="text-[#006c49]">*</span>
                    </label>
                    <select
                      value={batchId}
                      onChange={(e) => setBatchId(e.target.value ? Number(e.target.value) : "")}
                      className="w-full appearance-none bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 pr-8 focus:outline-none focus:border-[#006c49] transition-all cursor-pointer"
                    >
                      <option value="">Select Batch</option>
                      {batches.map((b) => (
                        <option key={b.batch_id} value={b.batch_id}>
                          {b.batch_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Module
                    </label>
                    <select
                      value={moduleId}
                      onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                      className="w-full appearance-none bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 pr-8 focus:outline-none focus:border-[#006c49] transition-all cursor-pointer"
                    >
                      <option value="">Select Module</option>
                      {modules.map((m) => (
                        <option key={m.module_id} value={m.module_id}>
                          {m.module_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Category & Duration */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Category
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setCategory("modular")}
                        className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          category === "modular"
                            ? "bg-white dark:bg-slate-900 text-[#006c49] dark:text-emerald-400 shadow-xs"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        Modular
                      </button>
                      <button
                        type="button"
                        onClick={() => setCategory("final")}
                        className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          category === "final"
                            ? "bg-white dark:bg-slate-900 text-[#006c49] dark:text-emerald-400 shadow-xs"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        Final
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Duration (minutes)
                    </label>
                    <input
                      type="number"
                      min={5}
                      value={durationMins}
                      onChange={(e) => setDurationMins(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#006c49]"
                    />
                  </div>
                </div>

                {/* Start & End Datetime */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Start Date & Time <span className="text-[#006c49]">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={startAt}
                      onChange={(e) => setStartAt(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#006c49]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      End Date & Time <span className="text-[#006c49]">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={endAt}
                      onChange={(e) => setEndAt(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#006c49]"
                    />
                  </div>
                </div>

                {/* Total Marks & Pass Marks */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Total Marks
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={totalMarks}
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-300 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Pass Marks
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={passMarks}
                      onChange={(e) => setPassMarks(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#006c49]"
                    />
                  </div>
                </div>
              </form>
            </section>
          </div>

          {/* Right Column: Setup Mode Specific UI */}
          <div className="lg:col-span-6">
            {setupMode === "manual" ? (
              /* Manual Mode Question Selector */
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col h-full max-h-[750px]">
                <div className="pb-4 mb-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">Select Questions</h2>
                    <span className="text-xs font-bold text-[#006c49] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                      {selectedQuestionIds.length} questions selected — {manualTotalMarks} marks total
                    </span>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={qSearch}
                      onChange={(e) => setQSearch(e.target.value)}
                      placeholder="Search question bank..."
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl pl-9 pr-3.5 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#006c49]"
                    />
                  </div>
                </div>

                {/* Scrollable Questions List */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                  {loadingQuestions ? (
                    <div className="p-8 text-center text-slate-400">
                      <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#006c49]" />
                      Loading question bank items...
                    </div>
                  ) : filteredQuestionBank.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No questions found in Question Bank.
                    </div>
                  ) : (
                    filteredQuestionBank.map((q) => {
                      const isChecked = selectedQuestionIds.includes(q.question_id);
                      return (
                        <div
                          key={q.question_id}
                          onClick={() => toggleQuestionSelection(q.question_id)}
                          className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer group ${
                            isChecked
                              ? "bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700 shadow-xs"
                              : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                          }`}
                        >
                          <GripVertical className="w-4 h-4 text-slate-300 dark:text-slate-600 mt-1 group-hover:text-[#006c49] transition-colors shrink-0" />
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="w-4 h-4 text-[#006c49] rounded border-slate-300 focus:ring-[#006c49] cursor-pointer mt-1 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2 leading-relaxed">
                              {q.question_text}
                            </p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                {q.question_type}
                              </span>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">
                            1 Mark
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            ) : (
              /* Automatic Mode Selection Rules */
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Automatic Selection Rules</h2>
                  <span className="bg-emerald-50 dark:bg-emerald-950/60 text-[#006c49] dark:text-emerald-400 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border border-emerald-200 dark:border-emerald-800">
                    <Shuffle className="w-3.5 h-3.5" /> Auto Mode
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Pool Selection */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Select question pool from
                    </label>
                    <select
                      value={questionPool}
                      onChange={(e) => setQuestionPool(e.target.value as any)}
                      className="w-full appearance-none bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 pr-8 focus:outline-none focus:border-[#006c49] cursor-pointer"
                    >
                      <option value="module">Module-specific</option>
                      <option value="final">Final category</option>
                      <option value="all">All Questions</option>
                    </select>
                  </div>

                  {/* Total Questions Count */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Total questions to select
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={totalAutoQuestions}
                      onChange={(e) => setTotalAutoQuestions(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-2.5 text-xs font-bold text-[#006c49] dark:text-emerald-400 focus:outline-none focus:border-[#006c49]"
                    />
                  </div>
                </div>

                {/* Difficulty Distribution Box */}
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <label className="block text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Difficulty Distribution
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Easy</label>
                      <input
                        type="number"
                        min={0}
                        value={easyCount}
                        onChange={(e) => setEasyCount(Number(e.target.value))}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-bold text-center text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Medium</label>
                      <input
                        type="number"
                        min={0}
                        value={mediumCount}
                        onChange={(e) => setMediumCount(Number(e.target.value))}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-bold text-center text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Hard</label>
                      <input
                        type="number"
                        min={0}
                        value={hardCount}
                        onChange={(e) => setHardCount(Number(e.target.value))}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-bold text-center text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>

                {/* Randomize Per Student Checkbox */}
                <label className="flex items-start gap-3 p-4 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={randomPerStudent}
                    onChange={(e) => setRandomPerStudent(e.target.checked)}
                    className="w-4 h-4 text-[#006c49] rounded border-slate-300 focus:ring-[#006c49] mt-0.5 shrink-0"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white block">
                      Generate a new random set for each student
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                      Creates unique question sets per student attempt to prevent collusion during assessments.
                    </span>
                  </div>
                </label>

                {/* Preview Generation */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      Preview Generation
                    </h3>
                    <button
                      type="button"
                      onClick={handleGeneratePreview}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Preview Random Set
                    </button>
                  </div>

                  {/* Sample Preview Cards */}
                  <div className="space-y-3">
                    {previewQuestions.map((pq, idx) => (
                      <div
                        key={pq.question_id || idx}
                        className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 p-3.5 rounded-xl relative overflow-hidden"
                      >
                        <div className="absolute top-0 left-0 w-1 h-full bg-[#006c49]" />
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded">
                            Q{idx + 1} • {pq.question_type}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800">
                            Sample Item
                          </span>
                        </div>
                        <p className="text-xs text-slate-900 dark:text-slate-100 line-clamp-2 leading-relaxed font-medium">
                          {pq.question_text}
                        </p>
                      </div>
                    ))}
                    <div className="text-center pt-1">
                      <span className="text-[11px] font-semibold text-slate-400 italic">
                        + {Math.max(0, totalAutoQuestions - previewQuestions.length)} more randomized questions
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 py-4 px-6 shadow-2xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/admin/quizzes"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Cancel
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit("DRAFT")}
              className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 transition-all disabled:opacity-50 cursor-pointer"
            >
              Save as Draft
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit("PUBLISHED")}
              className="inline-flex items-center gap-2 text-xs font-bold text-white bg-[#006c49] hover:bg-[#005a3c] active:scale-[0.98] px-6 py-2.5 rounded-xl shadow-md shadow-emerald-900/20 transition-all disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Publish Quiz
                </>
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
