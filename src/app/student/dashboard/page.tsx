"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  GraduationCap,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Clock3,
  CreditCard,
  Bell,
  Check,
  ChevronRight,
  ArrowRight,
  TrendingUp,
  FileText,
  Layers,
  Award,
  UserCheck,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import {
  fetchStudentDashboardApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
  StudentDashboardResponse,
} from "@/lib/student-dashboard-api";
import { useAuth } from "@/context/AuthContext";
import { useSystemDateFormat } from "@/lib/date-utils";

export default function StudentDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Notification dropdown popover state
  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // Upcoming section active tab: 'all' | 'assignments' | 'exams'
  const [upcomingTab, setUpcomingTab] = useState<"all" | "assignments" | "exams">("all");

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStudentDashboardApi();
      setData(res);
    } catch (err: any) {
      console.error("Dashboard load error:", err);
      setError(err.message || "Failed to load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Close notification popover on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [notifOpen]);

  const handleMarkNotification = async (notifId: number) => {
    try {
      await markNotificationReadApi(notifId);
      setData((prev) => {
        if (!prev) return prev;
        const updated = prev.notifications.map((n) =>
          n.id === notifId ? { ...n, isRead: true } : n
        );
        const unreadCount = Math.max(0, prev.unreadNotificationCount - 1);
        return { ...prev, notifications: updated, unreadNotificationCount: unreadCount };
      });
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const handleMarkAllNotifications = async () => {
    try {
      await markAllNotificationsReadApi();
      setData((prev) => {
        if (!prev) return prev;
        const updated = prev.notifications.map((n) => ({ ...n, isRead: true }));
        return { ...prev, notifications: updated, unreadNotificationCount: 0 };
      });
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
    }
  };

  const { formatDate, formatDateTime } = useSystemDateFormat();

  const formatCurrency = (amount: number) => {
    return `Rs. ${amount.toLocaleString()}`;
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="flex-1 min-h-screen bg-[#f8f9fa] flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full p-8 rounded-2xl border border-slate-200 shadow-sm text-center">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-1">Dashboard Unavailable</h2>
          <p className="text-sm text-slate-500 mb-6">{error || "Unable to retrieve dashboard information."}</p>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#006c49] hover:bg-[#005237] text-white font-medium text-sm rounded-xl transition-colors shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const {
    studentProfile,
    summaryMetrics,
    continueLearning,
    courses,
    upcomingAssignments,
    upcomingExams,
    paymentSummary,
    attendance,
    recentResults,
    notifications,
    unreadNotificationCount,
  } = data;

  const combinedUpcomingCount = upcomingAssignments.length + upcomingExams.length;

  return (
    <div className="flex-1 bg-[#f8f9fa] min-h-screen text-[#191c1d]">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-4 transition-all">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 font-sans">
                Dashboard
              </h1>
              {studentProfile.studentCode && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-[#006c49] border border-emerald-200">
                  {studentProfile.studentCode}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Welcome back, <span className="font-semibold text-slate-800">{studentProfile.fullName}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Popover Button */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                className={`relative p-2.5 rounded-xl border transition-all cursor-pointer ${
                  notifOpen
                    ? "bg-slate-100 dark:bg-slate-800 border-emerald-600 text-emerald-600 dark:text-emerald-400"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex items-center justify-center px-1 h-4 min-w-4 rounded-full bg-rose-600 text-white text-[10px] font-extrabold shadow-xs">
                      {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                    </span>
                  </span>
                )}
              </button>

              {/* Notification Dropdown Popover */}
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  {/* Header */}
                  <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-800/60">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                      <span className="font-bold text-xs text-slate-900 dark:text-white">Notifications</span>
                      {unreadNotificationCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/60 dark:border-rose-900/40">
                          {unreadNotificationCount} unread
                        </span>
                      )}
                    </div>
                    {unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllNotifications}
                        className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-1 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Mark all as read</span>
                      </button>
                    )}
                  </div>

                  {/* Notification List */}
                  <div className="max-h-84 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center space-y-2">
                        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                          <Bell className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          No notifications right now
                        </p>
                        <p className="text-[11px] text-slate-400">
                          When course updates, exams, or fee alerts arrive, you will see them here.
                        </p>
                      </div>
                    ) : (
                      notifications.map((notif) => {
                        const isUnread = !notif.isRead;
                        return (
                          <div
                            key={notif.id}
                            onClick={() => isUnread && handleMarkNotification(notif.id)}
                            className={`p-3.5 transition-colors cursor-pointer group flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                              isUnread
                                ? "bg-emerald-50/40 dark:bg-emerald-950/20"
                                : "bg-white dark:bg-slate-900"
                            }`}
                          >
                            {/* Category Icon */}
                            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700 shrink-0 mt-0.5">
                              {notif.targetType?.startsWith("ASSIGNMENT") ? (
                                <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              ) : notif.targetType?.startsWith("EXAM") ? (
                                <Award className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                              ) : notif.targetType?.startsWith("PAYMENT") ? (
                                <CreditCard className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                              ) : notif.targetType?.startsWith("COURSE") ? (
                                <Layers className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              )}
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <p
                                  className={`text-xs leading-snug truncate ${
                                    isUnread
                                      ? "font-bold text-slate-900 dark:text-white"
                                      : "font-semibold text-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  {notif.title}
                                </p>
                                {isUnread && (
                                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-0.5" />
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                                {notif.message}
                              </p>
                              <div className="flex items-center justify-between mt-1">
                                <span className="text-[10px] text-slate-400">
                                  {formatDateTime(notif.createdAt)}
                                </span>
                                {isUnread && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleMarkNotification(notif.id);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 px-1.5 py-0.5 rounded-md hover:bg-emerald-100 dark:hover:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold transition-all flex items-center gap-0.5 cursor-pointer"
                                    title="Mark as read"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>Read</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Popover Footer */}
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-100 dark:border-slate-800 text-center">
                    <Link
                      href="/student/settings"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1"
                    >
                      <span>Notification Preferences</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar / Mini Pill */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-[#006c49] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                {studentProfile.fullName.charAt(0)}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-slate-800 leading-tight">
                  {studentProfile.fullName}
                </p>
                <p className="text-[10px] text-slate-400 leading-none mt-0.5">Student</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Payment Alert Banner (If Applicable) */}
        {paymentSummary.alert && (
          <div
            className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              paymentSummary.alert.type === "OVERDUE"
                ? "bg-rose-50/80 border-rose-200 text-rose-900"
                : "bg-amber-50/80 border-amber-200 text-amber-900"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  paymentSummary.alert.type === "OVERDUE"
                    ? "bg-rose-100 text-rose-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">
                  {paymentSummary.alert.type === "OVERDUE" ? "Payment Overdue" : "Payment Due Soon"}
                </p>
                <p className="text-xs sm:text-sm mt-0.5">{paymentSummary.alert.message}</p>
              </div>
            </div>
            <Link
              href="/student/payments"
              className={`px-4 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors text-center ${
                paymentSummary.alert.type === "OVERDUE"
                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                  : "bg-amber-600 hover:bg-amber-700 text-white"
              }`}
            >
              View Payment Details
            </Link>
          </div>
        )}

        {/* Top Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: My Courses */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                My Courses
              </span>
              <div className="p-2 bg-emerald-50 text-[#006c49] rounded-xl">
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-slate-900 font-sans">
                {summaryMetrics.enrolledCoursesCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {summaryMetrics.enrolledCoursesCount === 1 ? "Active enrollment" : "Active enrollments"}
              </p>
            </div>
          </div>

          {/* Card 2: Learning Progress */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Learning Progress
              </span>
              <div className="p-2 bg-sky-50 text-sky-600 rounded-xl">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline justify-between">
                <p className="text-2xl font-bold text-slate-900 font-sans">
                  {summaryMetrics.overallProgressPct}%
                </p>
                <span className="text-[11px] font-semibold text-slate-400">Completed</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-[#006c49] h-full rounded-full transition-all duration-500"
                  style={{ width: `${summaryMetrics.overallProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Card 3: Upcoming Deadlines */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Upcoming
              </span>
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-slate-900 font-sans">
                {summaryMetrics.upcomingTasksCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {summaryMetrics.upcomingTasksCount === 0
                  ? "No pending tasks"
                  : `${summaryMetrics.upcomingTasksCount} assessment(s) & exam(s)`}
              </p>
            </div>
          </div>

          {/* Card 4: Payment Status */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Payment Status
              </span>
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-center gap-2">
                {summaryMetrics.paymentStatus === "PAID" && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-[#006c49] border border-emerald-200">
                    Paid
                  </span>
                )}
                {summaryMetrics.paymentStatus === "DUE_SOON" && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    Due Soon
                  </span>
                )}
                {summaryMetrics.paymentStatus === "OVERDUE" && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    Overdue
                  </span>
                )}
                {(summaryMetrics.paymentStatus === "PENDING" || summaryMetrics.paymentStatus === "NONE") && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                    Active
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1.5 truncate">
                {summaryMetrics.nextPaymentAmount > 0
                  ? `Next: ${formatCurrency(summaryMetrics.nextPaymentAmount)}`
                  : "All settled"}
              </p>
            </div>
          </div>
        </section>

        {/* Continue Learning Banner */}
        {continueLearning && (
          <section className="bg-gradient-to-r from-[#006c49] to-[#084c37] rounded-3xl p-6 sm:p-7 text-white shadow-md relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-semibold backdrop-blur-xs">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Continue Learning</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white leading-tight">
                  {continueLearning.materialTitle}
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-100">
                  <span>
                    <strong className="text-white">Course:</strong> {continueLearning.courseName}
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="text-white">Module:</strong> {continueLearning.moduleName}
                  </span>
                  {continueLearning.durationSecs > 0 && (
                    <>
                      <span>•</span>
                      <span>
                        {Math.round(continueLearning.durationSecs / 60)} mins
                      </span>
                    </>
                  )}
                </div>
              </div>

              <Link
                href={`/student/learn/${continueLearning.materialId}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-[#006c49] hover:bg-emerald-50 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm shrink-0 active:scale-98"
              >
                <span>Resume Lesson</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>
        )}

        {/* Main Grid: 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column (Span 2): Courses & Upcoming */}
          <div className="lg:col-span-2 space-y-6">
            {/* My Courses Section */}
            <section className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">My Enrolled Courses</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your active curriculum and postgraduate modules
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {courses.length} {courses.length === 1 ? "Course" : "Courses"}
                </span>
              </div>

              {courses.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-slate-50/60 border border-dashed border-slate-200">
                  <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No active course enrollments</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    You are not currently enrolled in any courses. Please contact administration for enrollment.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {courses.map((course) => (
                    <div
                      key={course.enrollmentId}
                      className="p-5 rounded-2xl border border-slate-200 hover:border-emerald-200 transition-all bg-[#fafdfb] hover:bg-white flex flex-col justify-between gap-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-[#006c49] border border-emerald-100">
                              {course.batchName}
                            </span>
                            {course.durationWeeks > 0 && (
                              <span className="text-[11px] text-slate-400 font-medium">
                                {course.durationWeeks} Weeks Duration
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                            {course.courseName}
                          </h3>
                          {course.description && (
                            <p className="text-xs text-slate-500 line-clamp-2">
                              {course.description}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 text-right sm:text-right">
                          <span className="text-sm font-bold text-slate-800">
                            {course.progressPct}%
                          </span>
                          <span className="text-[10px] text-slate-400 block">Course Progress</span>
                        </div>
                      </div>

                      {/* Course Progress Bar */}
                      <div>
                        <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#006c49] h-full rounded-full transition-all duration-500"
                            style={{ width: `${course.progressPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Footer Actions & Next Lesson */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                        <div className="text-xs text-slate-600 truncate">
                          {course.nextMaterial ? (
                            <span>
                              <strong className="text-slate-700">Next:</strong>{" "}
                              {course.nextMaterial.title}
                            </span>
                          ) : (
                            <span className="text-slate-400">All materials up to date</span>
                          )}
                        </div>

                        <Link
                          href={
                            course.nextMaterial
                              ? `/student/learn/${course.nextMaterial.materialId}`
                              : `/student/learn`
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#006c49] hover:bg-[#005237] text-white rounded-xl text-xs font-semibold transition-colors shrink-0"
                        >
                          <span>Continue Learning</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Upcoming / What's Next Section */}
            <section className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Upcoming & Deadlines</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Keep track of nearest assignment deadlines and scheduled assessments
                  </p>
                </div>

                {/* Filter Tabs */}
                <div className="inline-flex p-1 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setUpcomingTab("all")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      upcomingTab === "all" ? "bg-white text-slate-900 shadow-2xs" : "hover:text-slate-900"
                    }`}
                  >
                    All ({combinedUpcomingCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpcomingTab("assignments")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      upcomingTab === "assignments"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "hover:text-slate-900"
                    }`}
                  >
                    Assignments ({upcomingAssignments.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpcomingTab("exams")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      upcomingTab === "exams"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "hover:text-slate-900"
                    }`}
                  >
                    Exams ({upcomingExams.length})
                  </button>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3 pt-2">
                {/* Empty State */}
                {((upcomingTab === "all" && combinedUpcomingCount === 0) ||
                  (upcomingTab === "assignments" && upcomingAssignments.length === 0) ||
                  (upcomingTab === "exams" && upcomingExams.length === 0)) && (
                  <div className="p-8 text-center rounded-xl bg-slate-50/60 border border-dashed border-slate-200">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">You&apos;re all caught up!</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      No upcoming assignments or assessments scheduled at this time.
                    </p>
                  </div>
                )}

                {/* Assignments Items */}
                {(upcomingTab === "all" || upcomingTab === "assignments") &&
                  upcomingAssignments.map((assignment) => (
                    <div
                      key={assignment.assignmentId}
                      className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700 shrink-0 mt-0.5">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded">
                              Assignment
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium">
                              {assignment.courseName}
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                            {assignment.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                            <Clock3 className="w-3.5 h-3.5 text-slate-400" />
                            <span>Due: {formatDateTime(assignment.deadlineAt)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        {assignment.isSubmitted ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#006c49] border border-emerald-200 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Submitted</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            Pending
                          </span>
                        )}
                        <Link
                          href="/student/assessments"
                          className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
                          title="View Details"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  ))}

                {/* Exams Items */}
                {(upcomingTab === "all" || upcomingTab === "exams") &&
                  upcomingExams.map((exam) => (
                    <div
                      key={exam.examId}
                      className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-purple-50 text-purple-700 shrink-0 mt-0.5">
                          <Award className="w-4 h-4" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider bg-purple-50 px-2 py-0.5 rounded">
                              {exam.examType || "Exam"}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium">
                              {exam.courseName}
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900">{exam.title}</h4>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>Scheduled: {formatDateTime(exam.startAt)}</span>
                            {exam.durationMins > 0 && <span>• {exam.durationMins} mins</span>}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        {exam.attemptStatus === "SUBMITTED" || exam.attemptStatus === "GRADED" ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#006c49] border border-emerald-200 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Completed</span>
                          </span>
                        ) : exam.isEligible ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#006c49] border border-emerald-200">
                            Eligible
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            Eligibility Pending
                          </span>
                        )}
                        <Link
                          href="/student/mock-exams"
                          className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
                          title="View Exam"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          </div>

          {/* Right Column (Span 1): Payments, Attendance, Recent Results */}
          <div className="space-y-6">
            {/* Payment Overview Card */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-amber-50 text-amber-700 rounded-lg">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Payment Overview</h3>
                </div>
                <Link
                  href="/student/payments"
                  className="text-xs font-semibold text-[#006c49] hover:underline"
                >
                  View Details
                </Link>
              </div>

              <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Total Course Fee</span>
                  <span className="font-semibold text-slate-800">
                    {formatCurrency(paymentSummary.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Total Paid</span>
                  <span className="font-semibold text-emerald-700">
                    {formatCurrency(paymentSummary.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-xs pt-2 border-t border-slate-200/80">
                  <span className="font-semibold text-slate-700">Remaining Balance</span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(paymentSummary.remainingAmount)}
                  </span>
                </div>
              </div>

              {paymentSummary.nextInstallment ? (
                <div className="p-3.5 rounded-xl border border-amber-200/70 bg-amber-50/40 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-900">
                      Next Installment #{paymentSummary.nextInstallment.installmentNo}
                    </span>
                    <span className="font-bold text-amber-900">
                      {formatCurrency(paymentSummary.nextInstallment.amountDue)}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-700">
                    Due: {formatDate(paymentSummary.nextInstallment.dueDate)}
                  </p>
                </div>
              ) : (
                <div className="text-center py-2 text-xs text-emerald-700 font-semibold bg-emerald-50/60 rounded-xl border border-emerald-100">
                  ✓ No outstanding payments due
                </div>
              )}
            </section>

            {/* Attendance Overview Card */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-emerald-50 text-[#006c49] rounded-lg">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Attendance</h3>
                </div>
                <span className="text-xs font-bold text-slate-800">
                  {attendance.attendanceRate}% Rate
                </span>
              </div>

              <div className="space-y-2">
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#006c49] h-full rounded-full transition-all"
                    style={{ width: `${attendance.attendanceRate}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                  <span>Attended {attendance.attendedSessions} sessions</span>
                  <span>Total {attendance.totalSessions} sessions</span>
                </div>
              </div>
            </section>

            {/* Recent Results Section */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-sky-50 text-sky-700 rounded-lg">
                    <Award className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Recent Results</h3>
                </div>
                <Link
                  href="/student/analytics"
                  className="text-xs font-semibold text-[#006c49] hover:underline"
                >
                  View All
                </Link>
              </div>

              {recentResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
                  No completed assessment records yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentResults.map((res) => (
                    <div key={res.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{res.title}</p>
                        <p className="text-[10px] text-slate-400 truncate">{res.courseName}</p>
                      </div>

                      <div className="text-right shrink-0">
                        {res.score !== null && res.score !== undefined ? (
                          <span className="text-xs font-bold text-slate-800">
                            {res.score} {res.totalMarks ? `/ ${res.totalMarks}` : "%"}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">Graded</span>
                        )}
                        <span
                          className={`block text-[10px] font-semibold ${
                            res.isPassed ? "text-emerald-600" : "text-slate-500"
                          }`}
                        >
                          {res.isPassed ? "Passed" : "Completed"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

/**
 * High-fidelity Skeleton Loader for Dashboard State
 */
function DashboardSkeleton() {
  return (
    <div className="flex-1 min-h-screen bg-[#f8f9fa] p-4 sm:p-6 lg:p-8 space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-200">
        <div className="space-y-2">
          <div className="h-6 w-32 bg-slate-200 rounded-md" />
          <div className="h-4 w-48 bg-slate-200 rounded-md" />
        </div>
        <div className="h-9 w-24 bg-slate-200 rounded-full" />
      </div>

      {/* KPI Skeleton Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 h-28 space-y-3">
            <div className="h-4 w-20 bg-slate-200 rounded" />
            <div className="h-7 w-14 bg-slate-200 rounded" />
          </div>
        ))}
      </div>

      {/* Continue Learning Skeleton */}
      <div className="h-32 bg-slate-200 rounded-3xl" />

      {/* Main Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="h-64 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="h-5 w-40 bg-slate-200 rounded" />
            <div className="h-36 bg-slate-100 rounded-xl" />
          </div>
          <div className="h-56 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="h-5 w-40 bg-slate-200 rounded" />
            <div className="h-28 bg-slate-100 rounded-xl" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-44 bg-white rounded-2xl border border-slate-200" />
          <div className="h-44 bg-white rounded-2xl border border-slate-200" />
        </div>
      </div>
    </div>
  );
}
