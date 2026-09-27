"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  getQuizzesApi,
  getBatchesApi,
  rescheduleQuizApi,
  deleteQuizApi,
  QuizItem,
  Batch,
} from "@/lib/quizzes/api";
import { getCourseModules, CourseModule } from "@/lib/api";
import {
  Plus,
  Search,
  Calendar,
  Clock,
  HelpCircle,
  Eye,
  Edit,
  Trash2,
  X,
  AlertTriangle,
  Info,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  Layers,
} from "lucide-react";
import { useSystemDateFormat } from "@/lib/date-utils";

export default function QuizzesManagementPage() {
  const { formatDate } = useSystemDateFormat();
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // Filter state
  const [selectedBatch, setSelectedBatch] = useState<string>("");
  const [selectedModule, setSelectedModule] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState(1);
  const limit = 10;

  // Modal State: Reschedule
  const [rescheduleQuizItem, setRescheduleQuizItem] = useState<QuizItem | null>(null);
  const [newStart, setNewStart] = useState("");
  const [newEnd, setNewEnd] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [rescheduling, setRescheduling] = useState(false);

  // Modal State: Delete
  const [deleteQuizItem, setDeleteQuizItem] = useState<QuizItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast
  const [toast, setToast] = useState<string | null>(null);

  // Load Batches & Modules
  useEffect(() => {
    getBatchesApi().then(setBatches);
    getCourseModules(1).then((data) => setModules(Array.isArray(data) ? data : []));
  }, []);

  // Fetch Quizzes
  const fetchQuizzes = useCallback(() => {
    setLoading(true);
    getQuizzesApi({
      batch_id: selectedBatch ? Number(selectedBatch) : undefined,
      module_id: selectedModule ? Number(selectedModule) : undefined,
      status: selectedStatus || undefined,
      search: searchQuery || undefined,
      page,
      limit,
    })
      .then((res) => {
        setQuizzes(res.quizzes || []);
        setTotal(res.total || 0);
      })
      .catch(() => setQuizzes([]))
      .finally(() => setLoading(false));
  }, [selectedBatch, selectedModule, selectedStatus, searchQuery, page]);

  useEffect(() => {
    fetchQuizzes();
  }, [fetchQuizzes]);

  // Open Reschedule Modal
  const handleOpenReschedule = (quiz: QuizItem) => {
    setRescheduleQuizItem(quiz);
    setNewStart(quiz.start_at ? new Date(quiz.start_at).toISOString().slice(0, 16) : "");
    setNewEnd(quiz.end_at ? new Date(quiz.end_at).toISOString().slice(0, 16) : "");
    setRescheduleReason("");
    setNotifyStudents(true);
  };

  // Submit Reschedule
  const handleConfirmReschedule = async () => {
    if (!rescheduleQuizItem || !newStart || !newEnd) return;
    setRescheduling(true);
    try {
      await rescheduleQuizApi(rescheduleQuizItem.quiz_id, {
        start_at: new Date(newStart).toISOString(),
        end_at: new Date(newEnd).toISOString(),
        reschedule_reason: rescheduleReason,
        notify_students: notifyStudents,
      });

      setToast("Quiz rescheduled successfully");
      setTimeout(() => setToast(null), 3000);
      setRescheduleQuizItem(null);
      fetchQuizzes();
    } catch (err: any) {
      alert(err.message || "Failed to reschedule quiz");
    } finally {
      setRescheduling(false);
    }
  };

  // Submit Delete
  const handleConfirmDelete = async () => {
    if (!deleteQuizItem) return;
    setDeleting(true);
    try {
      await deleteQuizApi(deleteQuizItem.quiz_id);
      setToast("Quiz deleted successfully");
      setTimeout(() => setToast(null), 3000);
      setDeleteQuizItem(null);
      fetchQuizzes();
    } catch (err: any) {
      alert(err.message || "Failed to delete quiz");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full font-sans text-slate-900 dark:text-slate-100 space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 right-6 flex items-center gap-3 bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toast}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Quizzes Management
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage clinical assessments, random selection rules, and track batch exam performance.
          </p>

          {total > 0 && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Total: {total}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <Link
            href="/admin/quizzes/create"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:opacity-90 text-on-primary rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create Quiz</span>
          </Link>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-2xs">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {/* Batch Filter */}
            <div className="relative min-w-[160px]">
              <select
                value={selectedBatch}
                onChange={(e) => {
                  setSelectedBatch(e.target.value);
                  setPage(1);
                }}
                className="w-full appearance-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 pr-8 focus:outline-none focus:border-primary transition-all cursor-pointer"
              >
                <option value="">All Batches</option>
                {batches.map((b) => (
                  <option key={b.batch_id} value={b.batch_id}>
                    {b.batch_name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* Module Filter */}
            <div className="relative min-w-[160px]">
              <select
                value={selectedModule}
                onChange={(e) => {
                  setSelectedModule(e.target.value);
                  setPage(1);
                }}
                className="w-full appearance-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 pr-8 focus:outline-none focus:border-primary transition-all cursor-pointer"
              >
                <option value="">All Modules</option>
                {modules.map((m) => (
                  <option key={m.module_id} value={m.module_id}>
                    {m.module_name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* Status Filter */}
            <div className="relative min-w-[140px]">
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full appearance-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 pr-8 focus:outline-none focus:border-primary transition-all cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="draft">Draft</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search quizzes..."
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary transition-all"
            />
          </div>
        </div>
      </div>

      {/* Main Content Area: Data Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold text-[11px]">
                  <th className="py-3.5 px-4">Quiz Title</th>
                  <th className="py-3.5 px-4">Batch / Module</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-center">Questions</th>
                  <th className="py-3.5 px-4 text-center">Duration</th>
                  <th className="py-3.5 px-4">Scheduled Date</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin text-[#006c49]" />
                        <span>Loading quizzes data...</span>
                      </div>
                    </td>
                  </tr>
                ) : quizzes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No quizzes found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  quizzes.map((q) => {
                    const isSelectedForReschedule = rescheduleQuizItem?.quiz_id === q.quiz_id;
                    const startDateObj = q.start_at ? new Date(q.start_at) : null;

                    return (
                      <tr
                        key={q.quiz_id}
                        className={`transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/40 ${
                          isSelectedForReschedule ? "bg-emerald-50/60 dark:bg-emerald-950/30 font-medium" : ""
                        }`}
                      >
                        {/* Title & Code */}
                        <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                          <p className="line-clamp-1">{q.title}</p>
                          <p className="text-[11px] font-normal text-slate-400 dark:text-slate-500 mt-0.5">
                            ID: {q.quiz_code}
                          </p>
                        </td>

                        {/* Batch & Module */}
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">{q.batch_name}</p>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500">{q.module_name}</p>
                        </td>

                        {/* Category Tag */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                              q.category === "final"
                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {q.category}
                          </span>
                        </td>

                        {/* Questions Count */}
                        <td className="py-3.5 px-4 text-center font-bold text-slate-900 dark:text-white">
                          {q.questions_count}
                        </td>

                        {/* Duration */}
                        <td className="py-3.5 px-4 text-center text-slate-500 dark:text-slate-400">
                          {q.duration_mins}m
                        </td>

                        {/* Scheduled Date */}
                        <td className="py-3.5 px-4">
                          {startDateObj ? (
                            <div>
                              <p className="font-medium text-slate-800 dark:text-slate-200">
                                {formatDate(startDateObj)}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {startDateObj.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="py-3.5 px-4 text-center">
                          {q.status === "ONGOING" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                              Ongoing
                            </span>
                          ) : q.status === "SCHEDULED" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-[#006c49] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#006c49]" />
                              Scheduled
                            </span>
                          ) : q.status === "COMPLETED" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              Completed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50/50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              Draft
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenReschedule(q)}
                              className="p-1.5 text-slate-500 hover:text-[#006c49] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-all cursor-pointer"
                              title="Reschedule Quiz"
                            >
                              <Calendar className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteQuizItem(q)}
                              className="p-1.5 text-slate-500 hover:text-[#006c49] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-all cursor-pointer"
                              title="Delete Quiz"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-6 py-4 bg-slate-50/50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Showing {Math.min(total, (page - 1) * limit + 1)} to {Math.min(total, page * limit)} of {total} entries
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold px-2 py-1 bg-[#006c49] text-white rounded-lg">
                {page}
              </span>
              <button
                type="button"
                disabled={page * limit >= total}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

      {/* Reschedule Quiz Modal */}
      {rescheduleQuizItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Reschedule Quiz</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{rescheduleQuizItem.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleQuizItem(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              {/* Alert Banner */}
              <div className="bg-emerald-50/80 dark:bg-emerald-950/40 border-l-4 border-[#006c49] p-3.5 rounded-r-xl flex items-start gap-3">
                <Info className="w-5 h-5 text-[#006c49] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-emerald-950 dark:text-emerald-200">Current Schedule</p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                    {rescheduleQuizItem.start_at
                      ? new Date(rescheduleQuizItem.start_at).toLocaleString("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "Not set"}
                  </p>
                </div>
              </div>

              {/* Start & End Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">New Start</label>
                  <input
                    type="datetime-local"
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#006c49]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">New End</label>
                  <input
                    type="datetime-local"
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#006c49]"
                  />
                </div>
              </div>

              {/* Reschedule Reason */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Reason for rescheduling (Optional)</label>
                <textarea
                  rows={2}
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  placeholder="Provide context for the batch..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#006c49] resize-none"
                />
              </div>

              {/* Notify Checkbox */}
              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={notifyStudents}
                  onChange={(e) => setNotifyStudents(e.target.checked)}
                  className="w-4 h-4 text-[#006c49] rounded border-slate-300 focus:ring-[#006c49] mt-0.5"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                  Notify enrolled students about this change.
                </span>
              </label>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setRescheduleQuizItem(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={rescheduling}
                onClick={handleConfirmReschedule}
                className="px-5 py-2 text-xs font-bold text-white bg-[#006c49] hover:bg-[#005a3c] rounded-xl shadow-md shadow-emerald-900/20 transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
              >
                {rescheduling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Reschedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Quiz Confirmation Modal */}
      {deleteQuizItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden text-center p-6 sm:p-8">
            {/* Warning Icon Container */}
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border-4 border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto mb-4 text-[#006c49] dark:text-emerald-400">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-2">
              Delete this quiz?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto mb-4 leading-relaxed">
              This will permanently delete the quiz, its questions association, and all related files. Student attempts and results tied to this quiz will also be removed. This cannot be undone.
            </p>

            {/* Affected Student Notice Badge */}
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-xl p-3 mb-6">
              <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-1.5">
                <Info className="w-4 h-4 text-[#006c49]" />
                This affects {deleteQuizItem.attempts_count} student records.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <button
                type="button"
                onClick={() => setDeleteQuizItem(null)}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-white bg-[#006c49] hover:bg-[#005a3c] rounded-xl shadow-md shadow-emerald-900/20 transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
