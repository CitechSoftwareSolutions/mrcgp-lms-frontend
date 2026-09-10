"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  fetchAdminDashboardApi,
  AdminDashboardResponse,
  ChartSeriesPoint,
  RecentPaymentItem,
  OverdueInstallmentItem,
  DueSoonInstallmentItem,
  TrendingCourseItem,
  BatchOverviewItem,
  UpcomingEventItem,
  RecentActivityItem,
  AttentionRequiredItem,
} from "@/lib/admin-dashboard-api";
import {
  LayoutDashboard,
  DollarSign,
  Users,
  GraduationCap,
  Layers,
  FileCheck2,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  Calendar,
  Clock,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  FileText,
  HelpCircle,
  ShieldAlert,
  ArrowRight,
  CreditCard,
  Building2,
  UserCheck,
} from "lucide-react";

type TimeRangeFilter = "today" | "week" | "month" | "6months" | "year";

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>("month");
  const [hoveredChartPoint, setHoveredChartPoint] = useState<ChartSeriesPoint | null>(null);

  const loadDashboardData = useCallback(
    async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetchAdminDashboardApi(timeRange);
        setData(response);
      } catch (err: any) {
        setError(err.message || "Failed to load dashboard data. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [timeRange]
  );

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Format currency helpers
  const formatCurrency = (val: number | undefined | null) => {
    if (val === undefined || val === null) return "Rs. 0";
    return `Rs. ${Number(val).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  };

  const formatDate = (dateStr: string | undefined | null) => {
    if (!dateStr) return "N/A";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (dateStr: string | undefined | null) => {
    if (!dateStr) return "N/A";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans space-y-8">
      {/* Top Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
              <LayoutDashboard className="w-5 h-5" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Admin Dashboard
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
            Welcome back, <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.fullName || "Administrator"}</span>. Overview of institutional performance, finance & academics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Time Range Selector */}
          <div className="inline-flex p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl border border-slate-300/60 dark:border-slate-700 text-xs font-semibold">
            {(
              [
                { id: "today", label: "Today" },
                { id: "week", label: "Week" },
                { id: "month", label: "Month" },
                { id: "6months", label: "6 Months" },
                { id: "year", label: "Year" },
              ] as const
            ).map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setTimeRange(filter.id)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  timeRange === filter.id
                    ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-xs md:text-sm flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadDashboardData()}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0"
          >
            Try Again
          </button>
        </div>
      )}

      {/* KPI Summary Cards Grid */}
      <section aria-label="KPI Summary Cards">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {/* 1. Total Revenue */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total Revenue
              </span>
              <div className="p-2 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-24 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                  {formatCurrency(data?.summaryMetrics.totalRevenue)}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" /> Collected
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 2. Total Students */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Registered Students
              </span>
              <div className="p-2 bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 rounded-xl">
                <Users className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                  {data?.summaryMetrics.totalStudents ?? 0}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                    {data?.summaryMetrics.activeStudents ?? 0} active accounts
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 3. Active Courses */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Active Courses
              </span>
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 rounded-xl">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                  {data?.summaryMetrics.activeCourses ?? 0}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-slate-500 font-semibold">
                    of {data?.summaryMetrics.totalCourses ?? 0} total curriculum
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 4. Active Batches */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Active Batches
              </span>
              <div className="p-2 bg-purple-50 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 rounded-xl">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                  {data?.summaryMetrics.activeBatches ?? 0}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
                    {data?.summaryMetrics.totalBatches ?? 0} total cohorts
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 5. Total Enrollments */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Enrollments
              </span>
              <div className="p-2 bg-teal-50 dark:bg-teal-950/70 text-teal-600 dark:text-teal-400 rounded-xl">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                  {data?.summaryMetrics.totalEnrollments ?? 0}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
                    {data?.summaryMetrics.activeEnrollments ?? 0} active status
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 6. Overdue / Tasks Required */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Overdue / Tasks
              </span>
              <div className="p-2 bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 rounded-xl">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                  {(data?.summaryMetrics.overdueInstallmentsCount ?? 0) + (data?.summaryMetrics.pendingGradingCount ?? 0)}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className={`text-[11px] font-semibold ${
                      (data?.summaryMetrics.overdueInstallmentsCount ?? 0) > 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-slate-500"
                    }`}
                  >
                    {formatCurrency(data?.summaryMetrics.overduePayments)} overdue
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Grid: Financial Analytics & System Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 Cols: Revenue Chart, Payment Breakdown & Recent Payments */}
        <div className="lg:col-span-7 space-y-8">
          {/* Revenue Analytics Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Revenue & Financial Overview
                  </h2>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Gross revenue collections across the chosen time period ({timeRange.toUpperCase()})
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-400 block font-medium">Period Revenue</span>
                <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(data?.revenueAnalytics.totalPeriodRevenue)}
                </span>
              </div>
            </div>

            {/* SVG Interactive Area / Line Chart */}
            <div className="pt-2">
              {loading ? (
                <div className="h-64 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse flex items-center justify-center">
                  <p className="text-xs font-semibold text-slate-400">Loading revenue chart...</p>
                </div>
              ) : (data?.revenueAnalytics.chartSeries.length ?? 0) === 0 ? (
                <div className="h-64 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center p-6 space-y-2">
                  <DollarSign className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No revenue data for this range</p>
                  <p className="text-[11px] text-slate-400">Payments recorded will display here dynamically.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* SVG Line / Area visualization */}
                  <div className="relative h-56 w-full pt-4">
                    {(() => {
                      const series = data?.revenueAnalytics.chartSeries || [];
                      const maxRevenue = Math.max(...series.map((s) => s.revenue), 1000);
                      const chartHeight = 180;
                      const chartWidth = 600;

                      // Generate polyline points
                      const points = series
                        .map((pt, idx) => {
                          const x = (idx / Math.max(series.length - 1, 1)) * chartWidth;
                          const y = chartHeight - (pt.revenue / maxRevenue) * (chartHeight - 30);
                          return `${x},${y}`;
                        })
                        .join(" ");

                      const areaPoints = `0,${chartHeight} ${points} ${chartWidth},${chartHeight}`;

                      return (
                        <div className="relative w-full h-full">
                          <svg
                            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                            className="w-full h-full overflow-visible"
                            preserveAspectRatio="none"
                          >
                            <defs>
                              <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#059669" stopOpacity="0.35" />
                                <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
                              </linearGradient>
                            </defs>

                            {/* Horizontal Grid lines */}
                            {[0, 0.33, 0.66, 1].map((ratio, i) => {
                              const y = chartHeight - ratio * (chartHeight - 30);
                              return (
                                <line
                                  key={i}
                                  x1="0"
                                  y1={y}
                                  x2={chartWidth}
                                  y2={y}
                                  stroke="currentColor"
                                  className="text-slate-100 dark:text-slate-800"
                                  strokeWidth="1"
                                  strokeDasharray="4 4"
                                />
                              );
                            })}

                            {/* Area Fill */}
                            <polygon points={areaPoints} fill="url(#revGradient)" />

                            {/* Main Stroke Line */}
                            <polyline
                              fill="none"
                              stroke="#059669"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={points}
                            />

                            {/* Interactive Data Points */}
                            {series.map((pt, idx) => {
                              const x = (idx / Math.max(series.length - 1, 1)) * chartWidth;
                              const y = chartHeight - (pt.revenue / maxRevenue) * (chartHeight - 30);
                              const isHovered = hoveredChartPoint?.label === pt.label;

                              return (
                                <g key={idx} className="cursor-pointer">
                                  <circle
                                    cx={x}
                                    cy={y}
                                    r={isHovered ? 6 : 3.5}
                                    className={`transition-all ${
                                      isHovered
                                        ? "fill-emerald-600 stroke-white dark:stroke-slate-900 stroke-2"
                                        : "fill-emerald-500"
                                    }`}
                                    onMouseEnter={() => setHoveredChartPoint(pt)}
                                    onMouseLeave={() => setHoveredChartPoint(null)}
                                  />
                                </g>
                              );
                            })}
                          </svg>

                          {/* Hover tooltip */}
                          {hoveredChartPoint && (
                            <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-slate-900 text-white text-[11px] rounded-lg shadow-lg pointer-events-none z-10 flex items-center gap-2">
                              <span className="font-semibold">{hoveredChartPoint.label}:</span>
                              <span className="font-bold text-emerald-400">
                                {formatCurrency(hoveredChartPoint.revenue)}
                              </span>
                              <span className="text-slate-400">({hoveredChartPoint.count} txns)</span>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Time Range X-Axis Labels */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium px-1">
                    <span>{data?.revenueAnalytics.chartSeries[0]?.label || "Start"}</span>
                    <span>
                      {data?.revenueAnalytics.chartSeries[
                        Math.floor((data?.revenueAnalytics.chartSeries.length || 0) / 2)
                      ]?.label || "Mid"}
                    </span>
                    <span>
                      {data?.revenueAnalytics.chartSeries[
                        (data?.revenueAnalytics.chartSeries.length || 1) - 1
                      ]?.label || "End"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Payment Status Breakdown Cards */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Paid */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Paid
                  </span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {data?.revenueAnalytics.paymentStatusBreakdown.paid.pct}%
                  </span>
                </div>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {formatCurrency(data?.revenueAnalytics.paymentStatusBreakdown.paid.amount)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {data?.revenueAnalytics.paymentStatusBreakdown.paid.count} payments collected
                </p>
              </div>

              {/* Pending */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    Pending
                  </span>
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                    {data?.revenueAnalytics.paymentStatusBreakdown.pending.pct}%
                  </span>
                </div>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {formatCurrency(data?.revenueAnalytics.paymentStatusBreakdown.pending.amount)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {data?.revenueAnalytics.paymentStatusBreakdown.pending.count} installments upcoming
                </p>
              </div>

              {/* Overdue */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Overdue
                  </span>
                  <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                    {data?.revenueAnalytics.paymentStatusBreakdown.overdue.pct}%
                  </span>
                </div>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {formatCurrency(data?.revenueAnalytics.paymentStatusBreakdown.overdue.amount)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {data?.revenueAnalytics.paymentStatusBreakdown.overdue.count} past due payments
                </p>
              </div>
            </div>
          </div>

          {/* Recent Payments Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Payments</h2>
              </div>
              <span className="text-xs font-semibold text-slate-400">
                Latest transactions
              </span>
            </div>

            {loading ? (
              <div className="space-y-2 py-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-12 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (data?.recentPayments.length ?? 0) === 0 ? (
              <div className="py-10 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <CreditCard className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No payment transactions recorded yet</p>
                <p className="text-[11px] text-slate-400">Student course fee payments will be listed here.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="pb-3 pl-1">Student</th>
                      <th className="pb-3">Course / Batch</th>
                      <th className="pb-3">Amount</th>
                      <th className="pb-3">Method</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3 text-right pr-1">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {data?.recentPayments.map((p) => (
                      <tr key={p.paymentId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 pl-1">
                          <p className="font-bold text-slate-900 dark:text-white">{p.student.fullName}</p>
                          <p className="text-[10px] text-slate-400">{p.student.studentCode || p.student.email}</p>
                        </td>
                        <td className="py-3">
                          <p className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
                            {p.course.courseName}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate max-w-[160px]">{p.batch.batchName}</p>
                        </td>
                        <td className="py-3 font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(p.amount)}
                        </td>
                        <td className="py-3 text-slate-600 dark:text-slate-300 font-medium">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px]">
                            {p.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              p.status === "SUCCESS"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800"
                                : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 text-right pr-1 text-slate-400 font-medium">
                          {formatDate(p.paidAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Attention Required & Live Recent Activities */}
        <div className="lg:col-span-5 space-y-8">
          {/* Attention Required Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Attention Required
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800">
                {data?.attentionRequired.length ?? 0} items
              </span>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[1, 2].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (data?.attentionRequired.length ?? 0) === 0 ? (
              <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold">System Status Healthy</p>
                  <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400">
                    No critical administrative alerts or overdue tasks pending.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {data?.attentionRequired.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      alert.severity === "CRITICAL"
                        ? "bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200"
                        : alert.severity === "WARNING"
                        ? "bg-amber-50/60 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200"
                        : "bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/60 text-blue-900 dark:text-blue-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold">{alert.title}</p>
                        <p className="text-[11px] opacity-80 mt-0.5">{alert.description}</p>
                      </div>
                      <Link
                        href={alert.actionHref}
                        className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-xs transition-all shrink-0 cursor-pointer"
                        title={alert.actionLabel}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent System Activity Feed */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Recent LMS Activities
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-400">Live feed</span>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-12 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (data?.recentActivities.length ?? 0) === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Clock className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No recent activities recorded</p>
                <p className="text-[11px] text-slate-400">Actions in the platform will populate here in real time.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 divide-y divide-slate-100 dark:divide-slate-800/60">
                {data?.recentActivities.map((act) => {
                  return (
                    <div key={act.id} className="pt-3 first:pt-0 flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5">
                        {act.iconType === "USER" && <Users className="w-3.5 h-3.5 text-blue-500" />}
                        {act.iconType === "GRADUATION" && <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />}
                        {act.iconType === "PAYMENT" && <DollarSign className="w-3.5 h-3.5 text-emerald-600" />}
                        {act.iconType === "FILE" && <FileText className="w-3.5 h-3.5 text-indigo-500" />}
                        {act.iconType === "EXAM" && <HelpCircle className="w-3.5 h-3.5 text-purple-500" />}
                        {act.iconType === "CHECK" && <CheckCircle2 className="w-3.5 h-3.5 text-teal-500" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {act.title}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">{act.relativeTime}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {act.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Academic & Operational Intelligence Section (2 Columns) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Trending Courses & Batch Overview */}
        <div className="space-y-8">
          {/* Trending / Most Enrolled Courses */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Trending & Popular Courses
                </h2>
              </div>
              <Link
                href="/admin/courses"
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
              >
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (data?.trendingCourses.length ?? 0) === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <BookOpen className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No courses available</p>
              </div>
            ) : (
              <div className="space-y-3">
                {data?.trendingCourses.map((course, idx) => (
                  <div
                    key={course.courseId}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between gap-4 hover:shadow-xs transition-all"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-xs font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {course.courseName}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {course.activeBatchesCount} active {course.activeBatchesCount === 1 ? "batch" : "batches"} · {course.durationWeeks} weeks
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/60 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs">
                        {course.totalEnrollments} students
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Batch Overview & Capacity */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Active Batches & Cohort Fill
                </h2>
              </div>
              <Link
                href="/admin/batches"
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
              >
                Manage <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (data?.batchOverview.length ?? 0) === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Layers className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No active cohorts</p>
              </div>
            ) : (
              <div className="space-y-3">
                {data?.batchOverview.map((batch) => (
                  <div
                    key={batch.batchId}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {batch.batchName}
                          </p>
                          {batch.isStartingSoon && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400">
                              Starts Soon
                            </span>
                          )}
                          {batch.isNearlyFull && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400">
                              Near Full
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">{batch.courseName}</p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                          {batch.enrolledCount} / {batch.capacity}
                        </span>
                        <span className="text-[10px] text-slate-400 block">seats filled ({batch.capacityPct}%)</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          batch.capacityPct >= 90
                            ? "bg-rose-500"
                            : batch.capacityPct >= 75
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                        style={{ width: `${batch.capacityPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Upcoming Events & Platform Health Matrix */}
        <div className="space-y-8">
          {/* Upcoming Events Timeline */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Upcoming Events & Milestones
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-400">Chronological</span>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (data?.upcomingEvents.length ?? 0) === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Calendar className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No scheduled upcoming events</p>
                <p className="text-[11px] text-slate-400">Exams, assignments, and batch dates will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {data?.upcomingEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="p-2 rounded-xl bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-slate-700 shadow-xs shrink-0 mt-0.5">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {evt.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {evt.courseName} {evt.batchName ? `(${evt.batchName})` : ""}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1 font-medium flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(evt.date)}
                        </p>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 shadow-xs shrink-0">
                      {evt.badgeText}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* LMS System Health / Platform Summary Matrix */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  LMS Inventory & System Overview
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-400">Active metrics</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 text-center">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Courses</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                  {data?.summaryMetrics.totalCourses ?? 0}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 text-center">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Batches</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                  {data?.summaryMetrics.totalBatches ?? 0}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 text-center">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Materials</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                  {data?.summaryMetrics.totalMaterials ?? 0}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 text-center">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Exams</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                  {data?.summaryMetrics.totalExams ?? 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
