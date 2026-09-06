"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fetchStudentById,
  updateStudentEnrollmentAccess,
  deleteStudent,
  StudentRecord,
  EnrollmentDetail,
} from "@/lib/student-api";
import {
  getFinalMockStatusApi,
  resetFinalMockAccessApi,
  FinalMockStatus,
} from "@/lib/mockExams/api";
import {
  User,
  ArrowLeft,
  Edit2,
  Trash2,
  BookOpen,
  Layers,
  Calendar,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  GraduationCap,
  RotateCcw,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  DollarSign,
  FileText,
  Lock,
  Unlock,
  ExternalLink,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";

export default function AdminViewStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const studentId = Number(resolvedParams.id);
  const router = useRouter();

  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Examination / Mock status
  const [mockStatus, setMockStatus] = useState<FinalMockStatus | null>(null);
  const [mockLoading, setMockLoading] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  // LMS Access toggle loading state per enrollment
  const [togglingAccessId, setTogglingAccessId] = useState<number | null>(null);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadStudentData = async () => {
    if (!studentId || isNaN(studentId)) {
      setError("Invalid student ID");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await fetchStudentById(studentId);
      setStudent(data);

      // If student has an enrolled course, load final mock status
      const primaryCourseId = data.enrollments?.[0]?.batch?.courseId || 1;
      loadMockStatus(studentId, primaryCourseId);
    } catch (err: any) {
      console.error("Failed to load student details:", err);
      setError(err.message || "Failed to load student details");
    } finally {
      setLoading(false);
    }
  };

  const loadMockStatus = async (sId: number, cId: number) => {
    try {
      setMockLoading(true);
      const mStatus = await getFinalMockStatusApi(sId, cId);
      setMockStatus(mStatus);
    } catch (err) {
      console.warn("Could not fetch mock status:", err);
    } finally {
      setMockLoading(false);
    }
  };

  useEffect(() => {
    loadStudentData();
  }, [studentId]);

  // Handle Toggle Access Status
  const handleToggleAccess = async (enrollment: EnrollmentDetail) => {
    if (!student) return;
    const newAccess = enrollment.accessStatus === "OPEN" ? "CLOSED" : "OPEN";
    const newStatus = newAccess === "OPEN" ? "ACTIVE" : "SUSPENDED";

    try {
      setTogglingAccessId(enrollment.enrollmentId);
      await updateStudentEnrollmentAccess(student.studentId, enrollment.batchId, {
        accessStatus: newAccess,
        status: newStatus,
      });

      showToast(
        "success",
        `LMS access for batch "${enrollment.batch?.batchName}" set to ${newAccess}`
      );
      // Reload student data
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to update LMS access");
    } finally {
      setTogglingAccessId(null);
    }
  };

  // Handle Mock Attempts Reset
  const handleConfirmResetAttempts = async () => {
    if (!student) return;
    const courseId = student.enrollments?.[0]?.batch?.courseId || 1;
    setResetting(true);

    try {
      const updated = await resetFinalMockAccessApi(student.studentId, courseId);
      setMockStatus(updated);
      setResetModalOpen(false);
      showToast(
        "success",
        "Final mock attempts successfully reset to 0 (3 fresh attempts granted)."
      );
    } catch (err: any) {
      showToast("error", err.message || "Failed to reset final mock attempts");
    } finally {
      setResetting(false);
    }
  };

  // Handle Delete Student
  const handleDeleteStudent = async () => {
    if (!student) return;
    setDeleting(true);

    try {
      await deleteStudent(student.studentId);
      showToast("success", "Student account deleted successfully");
      setTimeout(() => {
        router.push("/admin/students");
      }, 1000);
    } catch (err: any) {
      showToast("error", err.message || "Failed to delete student");
      setDeleting(false);
    }
  };

  // Helper formatting functions
  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "Not provided";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatCurrency = (val?: number | string | null) => {
    if (val === null || val === undefined || val === "") return "$0.00";
    const num = Number(val);
    if (isNaN(num)) return `$${val}`;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(num);
  };

  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full min-h-screen">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-20 text-center shadow-xs space-y-4">
          <Loader2 className="w-10 h-10 animate-spin mx-auto text-[#006c49]" />
          <p className="text-sm font-bold text-slate-700">Loading full student profile...</p>
          <p className="text-xs text-slate-400">Fetching personal details, courses, and financial records</p>
        </div>
      </main>
    );
  }

  if (error || !student) {
    return (
      <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full min-h-screen">
        <div className="bg-white rounded-3xl border border-rose-200 p-12 text-center shadow-xs space-y-4">
          <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-black text-slate-900">Unable to Load Student</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">{error || "Student record not found in the database."}</p>
          <div className="pt-4 flex justify-center gap-3">
            <Link
              href="/admin/students"
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all"
            >
              Back to Students List
            </Link>
            <button
              onClick={loadStudentData}
              className="px-5 py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
            >
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Calculate totals from enrollments & payments
  const allEnrollments = student.enrollments || [];
  const allPayments = allEnrollments.flatMap((e) => e.payments || []);
  const allInstallments = allEnrollments.flatMap((e) => e.paymentInstallments || []);

  const totalCourseFee = allEnrollments.reduce((acc, curr) => {
    const p = Number(curr.batch?.course?.price || 0);
    return acc + (isNaN(p) ? 0 : p);
  }, 0);

  const totalPaid = allPayments.reduce((acc, curr) => {
    if (curr.status === "COMPLETED") {
      const a = Number(curr.amount || 0);
      return acc + (isNaN(a) ? 0 : a);
    }
    return acc;
  }, 0);

  const outstandingBalance = Math.max(totalCourseFee - totalPaid, 0);

  return (
    <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full min-h-screen text-slate-900 font-sans space-y-8">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 p-4 rounded-2xl border shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-rose-50 border-rose-300 text-rose-900"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="text-xs font-bold">{toast.message}</span>
        </div>
      )}

      {/* Navigation & Header */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
          <Link
            href="/admin/students"
            className="hover:text-[#006c49] transition-colors flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Students Directory
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
          <span className="text-slate-700 font-bold">{student.user.fullName}</span>
        </div>

        {/* Hero Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          {/* Subtle decorative glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-emerald-100/40 to-teal-50/0 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-start md:items-center gap-5 relative z-10">
            <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#006c49] to-emerald-700 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-emerald-900/15 shrink-0">
              {student.user.fullName
                ? student.user.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()
                : "ST"}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {student.user.fullName}
                </h1>
                <span className="px-3 py-0.5 rounded-full text-xs font-black tracking-wide bg-emerald-50 text-[#006c49] border border-emerald-200">
                  {student.studentCode}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold border ${
                    student.user.status === "ACTIVE"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : student.user.status === "PENDING"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : "bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {student.user.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium pt-0.5">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {student.user.email}
                </span>
                {student.user.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {student.user.phone}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Registered {formatDate(student.user.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 relative z-10 self-start md:self-auto">
            <Link
              href={`/admin/students/${student.studentId}/edit`}
              className="px-4 py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-900/10 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" /> Edit Profile
            </Link>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="px-4 py-2.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-[#006c49] border border-slate-200 hover:border-emerald-200 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Quick Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Enrolled Batches
            </p>
            <p className="text-2xl font-black text-slate-900">
              {allEnrollments.length}
            </p>
            <p className="text-[11px] text-slate-500 font-medium">
              {allEnrollments.filter((e) => e.accessStatus === "OPEN").length} with LMS Access
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#006c49] flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Total Course Fee
            </p>
            <p className="text-2xl font-black text-slate-900">
              {formatCurrency(totalCourseFee)}
            </p>
            <p className="text-[11px] text-slate-500 font-medium">
              Standard curriculum cost
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#006c49] flex items-center justify-center shrink-0">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Amount Paid
            </p>
            <p className="text-2xl font-black text-emerald-700">
              {formatCurrency(totalPaid)}
            </p>
            <p className="text-[11px] text-slate-500 font-medium">
              {allPayments.length} transactions recorded
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Outstanding Due
            </p>
            <p
              className={`text-2xl font-black ${
                outstandingBalance > 0 ? "text-amber-600" : "text-slate-900"
              }`}
            >
              {formatCurrency(outstandingBalance)}
            </p>
            <p className="text-[11px] text-slate-500 font-medium">
              {outstandingBalance === 0 ? "Account fully settled" : "Pending installment balance"}
            </p>
          </div>
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              outstandingBalance > 0
                ? "bg-amber-50 text-amber-600"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <CreditCard className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Grid Layout: Section 1 (Personal Info) & Section 2 (Courses) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Personal & Account Profile */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 text-[#006c49] rounded-xl">
                  <User className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  Personal Profile
                </h2>
              </div>
              <Link
                href={`/admin/students/${student.studentId}/edit`}
                className="text-xs font-bold text-[#006c49] hover:underline"
              >
                Edit
              </Link>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-slate-400 font-semibold block mb-0.5">Full Name</span>
                <span className="font-bold text-slate-900">{student.user.fullName}</span>
              </div>

              <div>
                <span className="text-slate-400 font-semibold block mb-0.5">Student Code</span>
                <span className="font-bold text-slate-900 font-mono bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200">
                  {student.studentCode}
                </span>
              </div>

              <div>
                <span className="text-slate-400 font-semibold block mb-0.5">Email Address</span>
                <span className="font-bold text-slate-900 break-all">{student.user.email}</span>
              </div>

              <div>
                <span className="text-slate-400 font-semibold block mb-0.5">Phone Number</span>
                <span className="font-bold text-slate-900">
                  {student.user.phone || <span className="text-slate-400 italic">Not provided</span>}
                </span>
              </div>

              <div>
                <span className="text-slate-400 font-semibold block mb-0.5">Date of Birth</span>
                <span className="font-bold text-slate-900">
                  {formatDate(student.dob)}
                </span>
              </div>

              <div>
                <span className="text-slate-400 font-semibold block mb-0.5">Residential Address</span>
                <span className="font-bold text-slate-900">
                  {student.address || <span className="text-slate-400 italic">Not provided</span>}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-semibold">Account Role</span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 font-bold text-slate-700">
                    {student.user.role}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-semibold">Account Status</span>
                  <span
                    className={`font-bold ${
                      student.user.status === "ACTIVE"
                        ? "text-emerald-700"
                        : student.user.status === "PENDING"
                        ? "text-amber-600"
                        : "text-rose-600"
                    }`}
                  >
                    {student.user.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-semibold">Created At</span>
                  <span className="font-medium text-slate-600">
                    {formatDate(student.user.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Course & Batch Enrollments */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 text-[#006c49] rounded-xl">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                    Course & Batch Enrollments
                  </h2>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Assigned training programs and LMS access controls
                  </p>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-bold text-xs">
                {allEnrollments.length} {allEnrollments.length === 1 ? "Course" : "Courses"}
              </span>
            </div>

            {allEnrollments.length === 0 ? (
              <div className="p-10 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl space-y-3">
                <Layers className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-semibold">No active enrollments for this student.</p>
                <Link
                  href={`/admin/students/${student.studentId}/edit`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#006c49] text-white text-xs font-bold rounded-xl"
                >
                  Assign Batch Now
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {allEnrollments.map((enrollment) => {
                  const batch = enrollment.batch;
                  const course = batch?.course;
                  const isAccessOpen = enrollment.accessStatus === "OPEN";

                  return (
                    <div
                      key={enrollment.enrollmentId}
                      className="border border-slate-200/90 rounded-2xl p-5 hover:border-emerald-300 transition-all bg-slate-50/50 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-slate-900 text-sm">
                              {course?.courseName || "General Course"}
                            </h3>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#006c49] border border-emerald-200 font-mono text-[11px] font-bold">
                              {batch?.batchName || `Batch #${enrollment.batchId}`}
                            </span>
                          </div>
                          {course?.description && (
                            <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                              {course.description}
                            </p>
                          )}
                        </div>

                        {/* LMS Access Toggle */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={togglingAccessId === enrollment.enrollmentId}
                            onClick={() => handleToggleAccess(enrollment)}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border ${
                              isAccessOpen
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-xs"
                                : "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300"
                            }`}
                            title={isAccessOpen ? "Click to block access" : "Click to grant access"}
                          >
                            {togglingAccessId === enrollment.enrollmentId ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : isAccessOpen ? (
                              <Unlock className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                            <span>{isAccessOpen ? "LMS Access OPEN" : "LMS Access CLOSED"}</span>
                          </button>
                        </div>
                      </div>

                      {/* Course & Batch Details Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-200/60">
                        <div>
                          <span className="text-slate-400 block text-[11px]">Duration</span>
                          <span className="font-bold text-slate-800">
                            {course?.durationWeeks ? `${course.durationWeeks} Weeks` : "Flexible"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Schedule</span>
                          <span className="font-bold text-slate-800">
                            {batch?.startDate ? formatDate(batch.startDate) : "TBD"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Tuition Fee</span>
                          <span className="font-bold text-[#006c49]">
                            {formatCurrency(course?.price)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Enrolled Date</span>
                          <span className="font-bold text-slate-800">
                            {formatDate(enrollment.enrolledAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 3: Financial Structure & Payment Installments */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-[#006c49] rounded-xl">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 uppercase tracking-wider">
                Payment Schedule & Transaction History
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Milestones, installments, and payment ledger records
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[11px] text-slate-400 font-bold block">TOTAL REVENUE COLLECTED</span>
              <span className="text-base font-black text-emerald-700">
                {formatCurrency(totalPaid)} / {formatCurrency(totalCourseFee)}
              </span>
            </div>
          </div>
        </div>

        {/* Installment Milestones (if any) */}
        {allInstallments.length > 0 ? (
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#006c49]" /> Payment Installments Milestone Schedule
            </h3>

            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Installment #</th>
                    <th className="p-3.5">Plan Reference</th>
                    <th className="p-3.5">Due Date</th>
                    <th className="p-3.5">Amount Due</th>
                    <th className="p-3.5">Payment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {allInstallments.map((inst) => (
                    <tr key={inst.installmentId} className="hover:bg-slate-50/70">
                      <td className="p-3.5 font-bold text-slate-900">
                        Milestone {inst.installmentNo}
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[11px]">
                          {inst.plan?.planName || "Standard Plan"}
                        </span>
                      </td>
                      <td className="p-3.5 font-medium">{formatDate(inst.dueDate)}</td>
                      <td className="p-3.5 font-bold text-slate-900">
                        {formatCurrency(inst.amountDue)}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            inst.status === "PAID"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : inst.status === "OVERDUE"
                              ? "bg-rose-50 text-rose-800 border-rose-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {inst.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500 flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>This student is registered on a <strong>Full Payment</strong> plan (no installment milestones required).</span>
          </div>
        )}

        {/* Transactions Table */}
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-[#006c49]" /> Recorded Transactions Ledger
          </h3>

          {allPayments.length === 0 ? (
            <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">
              <CreditCard className="w-6 h-6 mx-auto mb-2 text-slate-300" />
              <p className="text-xs font-semibold">No payment transactions recorded yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Transaction Ref</th>
                    <th className="p-3.5">Method</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Paid At</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {allPayments.map((p) => (
                    <tr key={p.paymentId} className="hover:bg-slate-50/70">
                      <td className="p-3.5 font-mono text-[11px] font-bold text-slate-900">
                        {p.transactionRef}
                      </td>
                      <td className="p-3.5">
                        <span className="capitalize">{p.paymentMethod.replace("_", " ")}</span>
                      </td>
                      <td className="p-3.5 font-bold text-emerald-700">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="p-3.5 text-slate-500">{formatDate(p.paidAt)}</td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            p.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Section 4: Examination & Final Mock Qualifications */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 text-[#006c49] rounded-2xl">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">
                Examination & Final Mock Qualification
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Monitors candidate qualification and attempt quotas for official MRCGP exams
              </p>
            </div>
          </div>

          {mockStatus?.is_eligible ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Qualified for Final Assessment
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
              <Lock className="w-4 h-4 text-amber-600" /> In Progress / Not Yet Qualified
            </span>
          )}
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/80">
            <p className="text-xs text-slate-500 font-semibold">Attempts Used</p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {mockStatus?.attempts_used ?? 0}{" "}
              <span className="text-sm font-normal text-slate-400">
                / {mockStatus?.max_attempts ?? 3}
              </span>
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              {mockStatus
                ? Math.max(mockStatus.max_attempts - mockStatus.attempts_used, 0)
                : 3}{" "}
              attempts remaining
            </p>
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/80">
            <p className="text-xs text-slate-500 font-semibold">Benchmark Cutoff</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">
              {mockStatus?.cutoff_marks ?? 70}%
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Passing threshold score required
            </p>
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/80">
            <p className="text-xs text-slate-500 font-semibold">Last Attempts Reset</p>
            <p className="text-sm font-bold text-slate-900 mt-2">
              {mockStatus?.last_reset_at ? formatDate(mockStatus.last_reset_at) : "Never reset"}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">Granted by LMS Administrator</p>
          </div>
        </div>

        {/* Reset Action Box */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-500 space-y-0.5">
            <p className="font-bold text-slate-800">Grant Additional Attempt Quota</p>
            <p className="text-[11px]">
              Resetting attempts gives this candidate 3 fresh exam retries without clearing earned eligibility.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="px-5 py-2.5 bg-[#006c49] hover:bg-[#005a3c] active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-900/15 transition-all flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto"
          >
            <RotateCcw className="w-4 h-4" /> Reset Attempts
          </button>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#006c49] border border-emerald-200 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Reset Final Mock Attempts?</h3>
                <p className="text-xs text-slate-500">{student.user.fullName} ({student.studentCode})</p>
              </div>
            </div>

            <div className="p-3.5 bg-emerald-50/60 rounded-2xl border border-emerald-200 text-emerald-950 text-xs leading-relaxed">
              <p className="font-bold text-[#006c49] mb-1">Grant 3 Fresh Attempts</p>
              <p className="text-slate-600">
                This will reset the student&apos;s used attempt counter back to <strong>0 of 3</strong>, granting a fresh set of 3 attempts. Earned exam eligibility and test logs remain preserved.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex gap-3">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleConfirmResetAttempts}
                className="flex-1 py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-900/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {resetting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Resetting...
                  </>
                ) : (
                  "Confirm Reset"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Student Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#006c49] border border-emerald-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Delete Student Account?</h3>
                <p className="text-xs text-slate-500">{student.user.fullName} ({student.studentCode})</p>
              </div>
            </div>

            <div className="p-3.5 bg-emerald-50/60 rounded-2xl border border-emerald-200 text-emerald-950 text-xs leading-relaxed">
              <p className="font-bold text-[#006c49] mb-1">Confirm Permanent Deletion</p>
              <p className="text-slate-600">
                Are you sure you want to permanently delete this student account? This will remove access to courses, enrollments, and associated user credentials.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteStudent}
                className="flex-1 py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-900/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Deleting...
                  </>
                ) : (
                  "Delete Student"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
