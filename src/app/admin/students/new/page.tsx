"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fetchCoursesAndBatches,
  createStudent,
  CourseWithBatches,
} from "@/lib/student-api";
import { UISelect } from "@/components/common/UISelect";
import { UIDatePicker } from "@/components/common/UIDatePicker";
import { useCurrencySymbol } from "@/components/payments/useCurrencySymbol";
import { formatMoney } from "@/utils/paymentAnalytics";
import { useSystemDateFormat } from "@/lib/date-utils";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Globe,
  Lock,
  Eye,
  EyeOff,
  Calendar,
  Layers,
  BookOpen,
  CreditCard,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  Users,
  Clock,
  DollarSign,
  Building,
  Info,
  Send,
} from "lucide-react";

interface InstallmentRow {
  id: string;
  installmentNo: number;
  amount: string;
  dueDate: string;
  periodLabel: string;
}

const COMMON_COUNTRIES = [
  "United Kingdom",
  "Sri Lanka",
  "United Arab Emirates",
  "India",
  "Australia",
  "Ireland",
  "Pakistan",
  "Saudi Arabia",
  "Qatar",
  "Oman",
  "Kuwait",
  "Bahrain",
  "Singapore",
  "Malaysia",
  "New Zealand",
  "Canada",
  "United States",
  "South Africa",
  "Nigeria",
  "Egypt",
];

function generateRandomCode() {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(10000 + Math.random() * 90000);
  return `STU-${year}-${randomNum}`;
}

function generateRandomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
  let pass = "";
  for (let i = 0; i < 10; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass + "1!";
}

export default function AddNewStudentPage() {
  const router = useRouter();

  // Loading & Course Data
  const [courses, setCourses] = useState<CourseWithBatches[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [successModalData, setSuccessModalData] = useState<{
    fullName: string;
    email: string;
    studentCode: string;
    password: string;
    /** What became of the payment plan chosen in step 3 */
    planNote: { saved: boolean; text: string } | null;
  } | null>(null);
  const currencySymbol = useCurrencySymbol();
  const { formatDate } = useSystemDateFormat();

  // Section 1: Course (First) & Enrollment Mode
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [enrollmentType, setEnrollmentType] = useState<"INDIVIDUAL" | "BATCH">("BATCH");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState<string>("");

  // Section 2: Personal Details
  const [fullName, setFullName] = useState("");
  const [studentCode, setStudentCode] = useState(generateRandomCode());
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("United Kingdom");
  const [password, setPassword] = useState(generateRandomPassword());
  const [showPassword, setShowPassword] = useState(false);

  // Section 3: Payment Plan
  const [paymentPlanType, setPaymentPlanType] = useState<"FULL" | "INSTALLMENTS">("FULL");
  const [paymentDeadlinePreset, setPaymentDeadlinePreset] = useState("7_DAYS");
  const [customDeadlineDate, setCustomDeadlineDate] = useState("");
  const [paymentScope, setPaymentScope] = useState<"INDIVIDUAL" | "BATCH" | "COURSE">("INDIVIDUAL");
  
  // Installment rows state
  const [installments, setInstallments] = useState<InstallmentRow[]>([
    {
      id: "inst-1",
      installmentNo: 1,
      amount: "",
      dueDate: "",
      periodLabel: "Initial Deposit / 1st Installment",
    },
    {
      id: "inst-2",
      installmentNo: 2,
      amount: "",
      dueDate: "",
      periodLabel: "2nd Installment (Month 2)",
    },
  ]);

  // Toast Helper
  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 5000);
  };

  // Load real courses and active batches from database
  useEffect(() => {
    async function loadData() {
      try {
        setLoadingCourses(true);
        const data = await fetchCoursesAndBatches();
        const effectiveCourses = data && Array.isArray(data) ? data : [];
        setCourses(effectiveCourses);
        if (effectiveCourses.length > 0) {
          const firstCourse = effectiveCourses[0];
          setSelectedCourseId(String(firstCourse.courseId));
          const firstBatch = firstCourse.batches?.find(
            (b) => b.status === "ACTIVE" || b.accessStatus === "OPEN"
          ) || firstCourse.batches?.[0];
          if (firstBatch) {
            setSelectedBatchId(String(firstBatch.batchId));
          }
        }
      } catch (err: any) {
        console.error("Failed to load courses for registration:", err);
        showToast("error", err.message || "Failed to load courses from database");
      } finally {
        setLoadingCourses(false);
      }
    }
    loadData();
  }, []);

  // Selected Course details
  const selectedCourse = courses.find((c) => String(c.courseId) === String(selectedCourseId));

  // The installments must add up to the course fee exactly (the server enforces the same rule)
  const feeCents = selectedCourse ? Math.round(Number(selectedCourse.price) * 100) || 0 : 0;
  const installmentTotalCents = installments.reduce(
    (sum, row) => sum + (Math.round(Number(row.amount) * 100) || 0),
    0
  );
  const installmentGapCents = feeCents - installmentTotalCents;

  // Filter available batches specifically for the selected course
  const batchesForSelectedCourse = React.useMemo(() => {
    if (!selectedCourse || !selectedCourse.batches) return [];
    return selectedCourse.batches.filter(
      (b) => b.status === "ACTIVE" || b.accessStatus === "OPEN"
    );
  }, [selectedCourse]);

  // Handle Course Selection Change
  const handleCourseChange = (courseIdStr: string) => {
    setSelectedCourseId(courseIdStr);
    const targetCourse = courses.find((c) => String(c.courseId) === courseIdStr);
    const firstActiveBatch = targetCourse?.batches?.find(
      (b) => b.status === "ACTIVE" || b.accessStatus === "OPEN"
    ) || targetCourse?.batches?.[0];
    if (firstActiveBatch) {
      setSelectedBatchId(String(firstActiveBatch.batchId));
    } else {
      setSelectedBatchId("");
    }
  };

  // Dynamic Installment Handlers
  const addInstallmentRow = () => {
    const nextNo = installments.length + 1;
    setInstallments([
      ...installments,
      {
        id: `inst-${Date.now()}`,
        installmentNo: nextNo,
        amount: "",
        dueDate: "",
        periodLabel: `${nextNo}${nextNo === 3 ? "rd" : "th"} Installment`,
      },
    ]);
  };

  const removeInstallmentRow = (id: string) => {
    if (installments.length <= 1) return;
    const updated = installments
      .filter((row) => row.id !== id)
      .map((row, idx) => ({
        ...row,
        installmentNo: idx + 1,
      }));
    setInstallments(updated);
  };

  const updateInstallment = (id: string, field: keyof InstallmentRow, value: string) => {
    setInstallments((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  // Form Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCourseId) {
      showToast("error", "Please select a course first");
      return;
    }
    if (!fullName.trim()) {
      showToast("error", "Please enter the student's full name");
      return;
    }
    if (!email.trim()) {
      showToast("error", "Please enter a valid email address");
      return;
    }
    if (!password || password.length < 8) {
      showToast("error", "Password must be at least 8 characters");
      return;
    }
    if (enrollmentType === "INDIVIDUAL" && (!startDate || !endDate)) {
      showToast("error", "Please select both Start Date and End Date for individual student access period");
      return;
    }
    if (enrollmentType === "BATCH" && !selectedBatchId) {
      showToast("error", "Please select an ongoing batch for the chosen course");
      return;
    }

    if (paymentPlanType === "FULL" && paymentDeadlinePreset === "CUSTOM" && !customDeadlineDate) {
      showToast("error", "Please pick the custom payment deadline date");
      return;
    }
    if (paymentPlanType === "INSTALLMENTS") {
      if (installments.some((row) => !(Number(row.amount) > 0) || !row.dueDate)) {
        showToast("error", "Every installment needs an amount and a due date");
        return;
      }
      if (feeCents > 0 && installmentGapCents !== 0) {
        showToast(
          "error",
          `The installments add up to ${formatMoney(installmentTotalCents / 100, currencySymbol)} but the course fee is ${formatMoney(feeCents / 100, currencySymbol)}`
        );
        return;
      }
    }

    try {
      setSubmitting(true);

      // Determine payment deadline string (for Full payment only)
      let calculatedDeadline: string | undefined = undefined;
      if (enrollmentType === "BATCH" && (!selectedBatchId || isNaN(Number(selectedBatchId)))) {
        showToast("error", "Please select a valid ongoing cohort batch for this course");
        setSubmitting(false);
        return;
      }

      if (paymentPlanType === "FULL") {
        calculatedDeadline = paymentDeadlinePreset;
        if (paymentDeadlinePreset === "CUSTOM" && customDeadlineDate) {
          calculatedDeadline = customDeadlineDate;
        }
      }

      const result = await createStudent({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        studentCode: studentCode.trim(),
        phone: phone.trim() || undefined,
        dob: dob || undefined,
        address: address.trim() || undefined,
        country: country.trim() || undefined,
        courseId: selectedCourseId,
        batchId: enrollmentType === "BATCH" ? selectedBatchId : undefined,
        enrollmentType,
        startDate: enrollmentType === "INDIVIDUAL" ? startDate : undefined,
        endDate: enrollmentType === "INDIVIDUAL" ? endDate : undefined,
        paymentPlan: {
          type: paymentPlanType,
          deadline: calculatedDeadline,
          applyScope: paymentScope,
          installments:
            paymentPlanType === "INSTALLMENTS"
              ? installments.map((i) => ({
                  installmentNo: i.installmentNo,
                  amount: i.amount,
                  dueDate: i.dueDate,
                  periodLabel: i.periodLabel,
                }))
              : undefined,
        },
      });

      const plan = result?.paymentPlan as
        | { saved: true; planName: string; installments: number; firstDueDate: string }
        | { saved: false; reason: string }
        | undefined;
      let planNote: { saved: boolean; text: string } | null = null;
      if (plan?.saved) {
        planNote = {
          saved: true,
          text: `${plan.planName}: ${plan.installments} ${plan.installments === 1 ? "payment" : "payments"}, first due ${formatDate(plan.firstDueDate)}`,
        };
      } else if (plan) {
        planNote = { saved: false, text: `Payment plan was NOT saved. ${plan.reason}.` };
      }

      showToast(
        plan && !plan.saved ? "error" : "success",
        plan && !plan.saved
          ? "Student registered, but the payment plan was not saved"
          : "Student registered and credentials emailed successfully!"
      );
      setSuccessModalData({
        fullName: fullName.trim(),
        email: email.trim(),
        studentCode: studentCode.trim(),
        password,
        planNote,
      });
    } catch (err: any) {
      showToast("error", err.message || "Failed to register student");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 p-6 md:p-8 max-w-5xl mx-auto w-full min-h-screen bg-[#f8f9fa] text-slate-800 font-sans pb-20">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold ${
              toast.type === "success"
                ? "bg-emerald-900 text-white border-emerald-700"
                : "bg-rose-900 text-white border-rose-700"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-300" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Top Header & Breadcrumb */}
      <div className="mb-6">
        <Link
          href="/admin/students"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#006c49] transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Student Directory</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Add New Student
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Select course & enrollment cohort first, then enter personal details and customize payment plan.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ==================================================================== */}
        {/* SECTION 1: COURSE & ENROLLMENT COHORT (COURSE FIRST) */}
        {/* ==================================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-emerald-100 text-[#006c49] flex items-center justify-center font-bold text-xs">
                1
              </div>
              <h2 className="text-sm font-bold text-slate-900">
                Course & Enrollment Cohort
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              Step 1 of 3
            </span>
          </div>

          <div className="p-6 space-y-6">
            {/* 1. First: Course Selection */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-slate-500">
                  Select the main course track for the student
                </span>
                {selectedCourse && (
                  <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    Fee: {formatMoney(Number(selectedCourse.price), currencySymbol)} • {selectedCourse.durationWeeks} Weeks
                  </span>
                )}
              </div>

              <UISelect
                label="Select Course"
                required
                icon={<BookOpen className="w-4 h-4 text-[#006c49]" />}
                value={selectedCourseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="font-semibold"
              >
                <option value="">-- Choose Course to Enroll In --</option>
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.courseName} — {formatMoney(Number(c.price), currencySymbol)} ({c.durationWeeks} weeks)
                  </option>
                ))}
              </UISelect>

              {selectedCourse?.description && (
                <p className="text-[11px] text-slate-500 mt-1.5 line-clamp-2">
                  {selectedCourse.description}
                </p>
              )}
            </div>

            {/* 2. Second: Enrollment Type Selector (Individual vs Mass Batch for this course) */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <label className="block font-bold text-slate-900 text-xs">
                Select Enrollment Mode for {selectedCourse ? `"${selectedCourse.courseName}"` : "Course"}
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Individual Student Card */}
                {/* Individual Student Card */}
                <label
                  onClick={() => setEnrollmentType("INDIVIDUAL")}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                    enrollmentType === "INDIVIDUAL"
                      ? "border-[#006c49] bg-emerald-50/40 ring-2 ring-emerald-50"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`p-2 rounded-xl ${
                          enrollmentType === "INDIVIDUAL"
                            ? "bg-[#006c49] text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <User className="w-4 h-4" />
                      </div>
                      <h3 className="text-xs font-bold text-slate-900">
                        Individual Student
                      </h3>
                    </div>
                    <input
                      type="radio"
                      name="enrollmentType"
                      checked={enrollmentType === "INDIVIDUAL"}
                      onChange={() => setEnrollmentType("INDIVIDUAL")}
                      className="accent-[#006c49]"
                    />
                  </div>
                </label>

                {/* Mass Batch Card */}
                <label
                  onClick={() => setEnrollmentType("BATCH")}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                    enrollmentType === "BATCH"
                      ? "border-[#006c49] bg-emerald-50/40 ring-2 ring-emerald-50"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`p-2 rounded-xl ${
                          enrollmentType === "BATCH"
                            ? "bg-[#006c49] text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Users className="w-4 h-4" />
                      </div>
                      <h3 className="text-xs font-bold text-slate-900">
                        Mass Batch (Ongoing)
                      </h3>
                    </div>
                    <input
                      type="radio"
                      name="enrollmentType"
                      checked={enrollmentType === "BATCH"}
                      onChange={() => setEnrollmentType("BATCH")}
                      className="accent-[#006c49]"
                    />
                  </div>
                </label>
              </div>

              {/* Individual Student Custom Date Pickers */}
              {enrollmentType === "INDIVIDUAL" && (
                <div className="p-4 rounded-xl bg-[#FAFDFB] border border-emerald-100 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#006c49]">
                    <Clock className="w-4 h-4" />
                    <span>Select Individual Time Period for {selectedCourse?.courseName || "Course"}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <UIDatePicker
                      label="Start Date"
                      required={enrollmentType === "INDIVIDUAL"}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />

                    <UIDatePicker
                      label="End Date"
                      required={enrollmentType === "INDIVIDUAL"}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* Mass Batch Dropdown for the Selected Course */}
              {enrollmentType === "BATCH" && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Layers className="w-4 h-4 text-[#006c49]" />
                    <span>Active Ongoing Batches for {selectedCourse?.courseName || "Selected Course"}</span>
                  </div>
                  <div>
                    {batchesForSelectedCourse.length > 0 ? (
                      <>
                        <UISelect
                          label="Select Ongoing Batch"
                          required={enrollmentType === "BATCH"}
                          icon={<Layers className="w-3.5 h-3.5 text-[#006c49]" />}
                          value={selectedBatchId}
                          onChange={(e) => setSelectedBatchId(e.target.value)}
                        >
                          <option value="">-- Choose an Ongoing Batch --</option>
                          {batchesForSelectedCourse.map((b) => (
                            <option key={b.batchId} value={b.batchId}>
                              {b.batchName} (Capacity: {b.capacity} | Status: {b.status})
                            </option>
                          ))}
                        </UISelect>
                        <p className="text-[11px] text-slate-400 mt-1.5">
                          The student will be automatically assigned to this ongoing cohort schedule.
                        </p>
                      </>
                    ) : (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-amber-800">
                        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold">No active ongoing batches found for this course</p>
                          <p className="text-amber-700 mt-0.5">
                            You can enroll as an <strong>Individual Student</strong> with custom dates or create a new batch in Course Management.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* SECTION 2: PERSONAL DETAILS */}
        {/* ==================================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-emerald-100 text-[#006c49] flex items-center justify-center font-bold text-xs">
                2
              </div>
              <h2 className="text-sm font-bold text-slate-900">
                Student Personal Details
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              Step 2 of 3
            </span>
          </div>

          <div className="p-6 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Student Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="e.g. Alexander Wright"
                    className="w-full bg-[#FAFDFB] border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-800 focus:outline-none focus:border-[#006c49] shadow-2xs"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Student Code / ID */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Student ID <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="STU-2026-XXXXX"
                    className="flex-1 bg-[#FAFDFB] font-mono font-bold text-emerald-800 border border-slate-200 rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#006c49] shadow-2xs"
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setStudentCode(generateRandomCode())}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-semibold text-[11px] transition-colors cursor-pointer"
                    title="Generate New ID"
                  >
                    Generate
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Email Address */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    placeholder="alexander.wright@mrcgp.com"
                    className="w-full bg-[#FAFDFB] border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-800 focus:outline-none focus:border-[#006c49] shadow-2xs"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    placeholder="+44 7700 900123"
                    className="w-full bg-[#FAFDFB] border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-800 focus:outline-none focus:border-[#006c49] shadow-2xs"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Date of Birth */}
              <UIDatePicker
                label="Date of Birth"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
              />

              {/* Country */}
              <UISelect
                label="Country"
                required
                icon={<Globe className="w-3.5 h-3.5 text-slate-400" />}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                {COMMON_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </UISelect>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Address / Location */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Residential Address
                </label>
                <div className="relative">
                  <Building className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="e.g. Royal Free Hospital, London"
                    className="w-full bg-[#FAFDFB] border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-800 focus:outline-none focus:border-[#006c49] shadow-2xs"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </div>

              {/* Initial Password */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Initial Login Password <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? "text" : "password"}
                      className="w-full bg-[#FAFDFB] border border-slate-200 rounded-xl py-2.5 pl-9 pr-9 text-xs text-slate-800 focus:outline-none focus:border-[#006c49] shadow-2xs"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPassword(generateRandomPassword())}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-semibold text-[11px] transition-colors cursor-pointer shrink-0"
                    title="Generate Password"
                  >
                    Randomize
                  </button>
                </div>
              </div>
            </div>

            {/* Email Dispatch Notice */}
            <div className="mt-2 p-3 bg-emerald-50/60 border border-emerald-200/80 rounded-xl flex items-start gap-2.5">
              <div className="w-5 h-5 rounded-full bg-emerald-100 text-[#006c49] flex items-center justify-center shrink-0 mt-0.5">
                <Send className="w-3 h-3" />
              </div>
              <div className="text-[11px] text-emerald-900 leading-relaxed">
                <span className="font-bold">Automated Onboarding Email:</span> Upon submission, an official welcome email containing the student&apos;s login email (<span className="font-mono font-semibold">{email || "student email"}</span>), initial password, and sign-in portal link will be dispatched to the candidate immediately.
              </div>
            </div>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* SECTION 3: PAYMENT PLAN & STRUCTURE */}
        {/* ==================================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-emerald-100 text-[#006c49] flex items-center justify-center font-bold text-xs">
                3
              </div>
              <h2 className="text-sm font-bold text-slate-900">
                Payment Plan & Structure
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              Step 3 of 3
            </span>
          </div>

          <div className="p-6 space-y-6 text-xs">
            {/* Payment Plan Type Selection */}
            <div>
              <label className="block font-bold text-slate-800 mb-2">
                Choose Payment Structure {selectedCourse && `(Total: ${formatMoney(Number(selectedCourse.price), currencySymbol)})`}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  onClick={() => setPaymentPlanType("FULL")}
                  className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                    paymentPlanType === "FULL"
                      ? "border-[#006c49] bg-emerald-50/40"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="w-4 h-4 text-[#006c49]" />
                    <div>
                      <span className="font-bold text-slate-900 block">Full Payment</span>
                      <span className="text-[11px] text-slate-500">
                        100% upfront fee payment
                      </span>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="paymentPlanType"
                    checked={paymentPlanType === "FULL"}
                    onChange={() => setPaymentPlanType("FULL")}
                    className="accent-[#006c49]"
                  />
                </label>

                <label
                  onClick={() => setPaymentPlanType("INSTALLMENTS")}
                  className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                    paymentPlanType === "INSTALLMENTS"
                      ? "border-[#006c49] bg-emerald-50/40"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <DollarSign className="w-4 h-4 text-[#006c49]" />
                    <div>
                      <span className="font-bold text-slate-900 block">Installments</span>
                      <span className="text-[11px] text-slate-500">
                        Multi-part payment schedule
                      </span>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="paymentPlanType"
                    checked={paymentPlanType === "INSTALLMENTS"}
                    onChange={() => setPaymentPlanType("INSTALLMENTS")}
                    className="accent-[#006c49]"
                  />
                </label>
              </div>
            </div>

            {/* Payment Deadline Selector (Only for Full Payment) */}
            {paymentPlanType === "FULL" && (
              <div>
                <label className="block font-bold text-slate-800 mb-2">
                  Payment Deadline
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-2">
                  {[
                    { key: "7_DAYS", label: "Within 7 Days" },
                    { key: "14_DAYS", label: "Within 14 Days" },
                    { key: "30_DAYS", label: "Within 30 Days" },
                    { key: "CUSTOM", label: "Custom Date" },
                  ].map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => setPaymentDeadlinePreset(preset.key)}
                      className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-colors cursor-pointer ${
                        paymentDeadlinePreset === preset.key
                          ? "bg-[#006c49] text-white border-[#006c49]"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {paymentDeadlinePreset === "CUSTOM" && (
                  <div className="mt-2 animate-in fade-in duration-150">
                    <UIDatePicker
                      value={customDeadlineDate}
                      onChange={(e) => setCustomDeadlineDate(e.target.value)}
                      required={paymentDeadlinePreset === "CUSTOM"}
                      wrapperClassName="w-full sm:w-1/2"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Installments Builder Section */}
            {paymentPlanType === "INSTALLMENTS" && (
              <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3.5 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <Layers className="w-4 h-4 text-[#006c49]" />
                    <span>Installment Milestone Schedule</span>
                  </div>
                  <button
                    type="button"
                    onClick={addInstallmentRow}
                    className="px-3 py-1.5 rounded-xl bg-[#006c49] hover:bg-[#00563a] text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Installment</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {installments.map((inst) => (
                    <div
                      key={inst.id}
                      className="p-3 bg-white rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center shadow-2xs"
                    >
                      <div className="sm:col-span-3">
                        <span className="font-bold text-slate-900 block text-xs">
                          Installment {inst.installmentNo}
                        </span>
                        <input
                          type="text"
                          placeholder="e.g. Month 1 Deposit"
                          className="text-[11px] text-slate-500 bg-transparent border-0 p-0 focus:outline-none w-full"
                          value={inst.periodLabel}
                          onChange={(e) =>
                            updateInstallment(inst.id, "periodLabel", e.target.value)
                          }
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-0.5">
                          Amount ({currencySymbol})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="e.g. 250.00"
                          className="w-full bg-[#FAFDFB] border border-slate-200 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-[#006c49]"
                          value={inst.amount}
                          onChange={(e) =>
                            updateInstallment(inst.id, "amount", e.target.value)
                          }
                          required
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <UIDatePicker
                          value={inst.dueDate}
                          onChange={(e) =>
                            updateInstallment(inst.id, "dueDate", e.target.value)
                          }
                          required
                          className="p-2"
                        />
                      </div>

                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          disabled={installments.length <= 1}
                          onClick={() => removeInstallmentRow(inst.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          title="Remove installment"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {feeCents > 0 && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[11px] font-semibold ${
                      installmentGapCents === 0
                        ? "border-green-200 bg-green-50 text-green-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {installmentGapCents === 0 ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {installmentGapCents === 0
                        ? "The installments match the course fee"
                        : installmentGapCents > 0
                          ? `${formatMoney(installmentGapCents / 100, currencySymbol)} still to allocate`
                          : `${formatMoney(-installmentGapCents / 100, currencySymbol)} over the course fee`}
                    </span>
                    <span>
                      {formatMoney(installmentTotalCents / 100, currencySymbol)} of {formatMoney(feeCents / 100, currencySymbol)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Payment Scope Radio Buttons */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block font-bold text-slate-800 mb-2">
                Payment Plan Application Scope
              </label>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-6">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                  <input
                    type="radio"
                    name="paymentScope"
                    value="INDIVIDUAL"
                    checked={paymentScope === "INDIVIDUAL"}
                    onChange={() => setPaymentScope("INDIVIDUAL")}
                    className="accent-[#006c49] w-4 h-4"
                  />
                  <span>Apply for individual student</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                  <input
                    type="radio"
                    name="paymentScope"
                    value="BATCH"
                    checked={paymentScope === "BATCH"}
                    onChange={() => setPaymentScope("BATCH")}
                    className="accent-[#006c49] w-4 h-4"
                  />
                  <span>Apply for whole batch</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                  <input
                    type="radio"
                    name="paymentScope"
                    value="COURSE"
                    checked={paymentScope === "COURSE"}
                    onChange={() => setPaymentScope("COURSE")}
                    className="accent-[#006c49] w-4 h-4"
                  />
                  <span>Apply for whole course</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* ACTIONS & SUBMISSION */}
        {/* ==================================================================== */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3">
          <Link
            href="/admin/students"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors text-center cursor-pointer shadow-2xs"
          >
            Cancel & Return
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#006c49] hover:bg-[#00563a] text-white text-xs font-bold transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Registering Student...</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Submit & Enroll Student</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* ==================================================================== */}
      {/* SUCCESS CREDENTIALS & ONBOARDING MODAL */}
      {/* ==================================================================== */}
      {successModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 sm:p-7 relative text-slate-800 animate-in zoom-in-95 duration-200">
            
            {/* Success Icon */}
            <div className="flex flex-col items-center text-center mb-5">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#006c49] flex items-center justify-center mb-3 shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Student Account Created!</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Welcome onboarding email with sign-in credentials has been dispatched to the candidate.
              </p>
            </div>

            {/* Credentials Card */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 mb-5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                <span className="text-slate-500 font-medium">Candidate Name</span>
                <span className="font-bold text-slate-900">{successModalData.fullName}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                <span className="text-slate-500 font-medium">Student ID</span>
                <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">{successModalData.studentCode}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                <span className="text-slate-500 font-medium">Sign-in Email</span>
                <span className="font-mono font-bold text-slate-900">{successModalData.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Initial Password</span>
                <span className="font-mono font-bold text-[#006c49] bg-white border border-emerald-200 px-2 py-0.5 rounded-md select-all">{successModalData.password}</span>
              </div>
            </div>

            {successModalData.planNote && (
              <p
                className={`mb-5 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                  successModalData.planNote.saved
                    ? "border-green-200 bg-green-50 text-green-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {successModalData.planNote.saved ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{successModalData.planNote.text}</span>
              </p>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSuccessModalData(null);
                  setFullName("");
                  setEmail("");
                  setPhone("");
                  setDob("");
                  setAddress("");
                  setStudentCode(generateRandomCode());
                  setPassword(generateRandomPassword());
                }}
                className="w-full py-2.5 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors text-center cursor-pointer"
              >
                Register Another
              </button>
              <Link
                href="/admin/students"
                className="w-full py-2.5 px-3 rounded-xl bg-[#006c49] hover:bg-[#00563a] text-white text-xs font-bold transition-colors text-center cursor-pointer flex items-center justify-center"
              >
                Go to Students &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
