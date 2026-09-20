"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fetchStudentById,
  updateStudent,
  updateStudentEnrollmentAccess,
  assignStudentBatch,
  transferStudentBatch,
  removeStudentBatch,
  fetchCoursesAndBatches,
  StudentRecord,
  CourseWithBatches,
  EnrollmentDetail,
} from "@/lib/student-api";
import { UISelect } from "@/components/common/UISelect";
import { UIDatePicker } from "@/components/common/UIDatePicker";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import {
  User,
  ArrowLeft,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BookOpen,
  Layers,
  ChevronRight,
  MapPin,
  Calendar,
  Lock,
  Unlock,
  Mail,
  Phone,
  Globe,
  Eye,
  EyeOff,
  Building,
  Plus,
  Trash2,
  RotateCcw,
  Clock,
  DollarSign,
  Info,
  Shield,
  CreditCard,
} from "lucide-react";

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

function generateRandomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
  let pass = "";
  for (let i = 0; i < 10; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass + "1!";
}

export default function AdminEditStudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const studentId = Number(resolvedParams.id);
  const router = useRouter();

  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [courses, setCourses] = useState<CourseWithBatches[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form fields - Personal Details
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [country, setCountry] = useState("United Kingdom");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE" | "PENDING">("ACTIVE");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // New Enrollment Form State
  const [showAddEnrollment, setShowAddEnrollment] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [enrollmentType, setEnrollmentType] = useState<"INDIVIDUAL" | "BATCH">("BATCH");
  const [newBatchId, setNewBatchId] = useState<string>("");
  const [newAccessStatus, setNewAccessStatus] = useState<"OPEN" | "CLOSED">("OPEN");
  const [addingEnrollment, setAddingEnrollment] = useState(false);

  // Batch transfer modal state
  const [transferModalEnrollment, setTransferModalEnrollment] = useState<EnrollmentDetail | null>(null);
  const [transferTargetBatchId, setTransferTargetBatchId] = useState<string>("");
  const [transferring, setTransferring] = useState(false);

  // Batch removal state
  const [removingEnrollmentId, setRemovingEnrollmentId] = useState<number | null>(null);
  const [togglingAccessEnrollmentId, setTogglingAccessEnrollmentId] = useState<number | null>(null);

  // Toast
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    if (!studentId || isNaN(studentId)) {
      setError("Invalid student ID");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [studentData, coursesData] = await Promise.all([
        fetchStudentById(studentId),
        fetchCoursesAndBatches().catch(() => []),
      ]);

      setStudent(studentData);
      setCourses(coursesData);

      // Pre-fill student info
      setFullName(studentData.user?.fullName || "");
      setEmail(studentData.user?.email || "");
      setPhone(studentData.user?.phone || "");
      setDob(
        studentData.dob
          ? new Date(studentData.dob).toISOString().split("T")[0]
          : ""
      );

      // Extract address & country
      if (studentData.address) {
        const parts = studentData.address.split(", ");
        if (parts.length > 1) {
          const matchedCountry = COMMON_COUNTRIES.find(
            (c) => c.toLowerCase() === parts[parts.length - 1].trim().toLowerCase()
          );
          if (matchedCountry) {
            setCountry(matchedCountry);
            setAddress(parts.slice(0, -1).join(", "));
          } else {
            setAddress(studentData.address);
          }
        } else {
          setAddress(studentData.address);
        }
      }

      setStatus(studentData.user?.status || "ACTIVE");

      if (coursesData.length > 0) {
        setSelectedCourseId(String(coursesData[0].courseId));
      }
    } catch (err: any) {
      console.error("Failed to load student for editing:", err);
      setError(err.message || "Failed to load student details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [studentId]);

  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [enrollmentToRemove, setEnrollmentToRemove] = useState<EnrollmentDetail | null>(null);

  // Handle Main Form Submit (Personal & Account Profile)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    if (!fullName.trim()) {
      showToast("error", "Full name is required");
      return;
    }

    if (!email.trim()) {
      showToast("error", "Email is required");
      return;
    }

    setConfirmSaveOpen(true);
  };

  const executeSaveStudent = async () => {
    if (!student) return;
    setConfirmSaveOpen(false);
    setSaving(true);
    try {
      const fullAddress = address.trim()
        ? `${address.trim()}${country ? `, ${country}` : ""}`
        : country || undefined;

      await updateStudent(student.studentId, {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        dob: dob || undefined,
        address: fullAddress,
        status: status,
      });

      showToast("success", "Student personal & account details saved successfully!");
      setTimeout(() => {
        router.push(`/admin/students/${student.studentId}`);
      }, 1000);
    } catch (err: any) {
      console.error("Failed to save student details:", err);
      showToast("error", err.message || "Failed to update student profile");
      setSaving(false);
    }
  };

  // Toggle LMS Access on an Enrollment
  const handleToggleAccess = async (enrollment: EnrollmentDetail) => {
    if (!student) return;
    const newAccess = enrollment.accessStatus === "OPEN" ? "CLOSED" : "OPEN";
    const newStatus = newAccess === "OPEN" ? "ACTIVE" : "SUSPENDED";

    try {
      setTogglingAccessEnrollmentId(enrollment.enrollmentId);
      await updateStudentEnrollmentAccess(student.studentId, enrollment.batchId, {
        accessStatus: newAccess,
        status: newStatus,
      });
      showToast(
        "success",
        `LMS access for "${enrollment.batch?.batchName}" set to ${newAccess}`
      );
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to update LMS access");
    } finally {
      setTogglingAccessEnrollmentId(null);
    }
  };

  // Add New Enrollment
  const handleAddNewEnrollment = async () => {
    if (!student) return;
    const batchIdNum = Number(newBatchId);
    if (!batchIdNum || isNaN(batchIdNum)) {
      showToast("error", "Please select a valid course batch to enroll");
      return;
    }

    setAddingEnrollment(true);
    try {
      await assignStudentBatch(student.studentId, {
        batchId: batchIdNum,
        accessStatus: newAccessStatus,
      });

      showToast("success", "Student successfully enrolled in new cohort batch!");
      setShowAddEnrollment(false);
      setNewBatchId("");
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to add enrollment");
    } finally {
      setAddingEnrollment(false);
    }
  };

  // Transfer Student to Different Batch
  const handleConfirmTransfer = async () => {
    if (!student || !transferModalEnrollment) return;
    const targetBatchNum = Number(transferTargetBatchId);
    if (!targetBatchNum || isNaN(targetBatchNum)) {
      showToast("error", "Please select a target batch to transfer into");
      return;
    }

    setTransferring(true);
    try {
      await transferStudentBatch(student.studentId, {
        fromBatchId: transferModalEnrollment.batchId,
        toBatchId: targetBatchNum,
      });

      showToast("success", "Student transferred to new cohort batch successfully!");
      setTransferModalEnrollment(null);
      setTransferTargetBatchId("");
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to transfer student batch");
    } finally {
      setTransferring(false);
    }
  };

  // Remove Enrollment
  const handleRemoveEnrollment = (enrollment: EnrollmentDetail) => {
    setEnrollmentToRemove(enrollment);
  };

  const executeRemoveEnrollment = async () => {
    if (!student || !enrollmentToRemove) return;
    const target = enrollmentToRemove;
    setEnrollmentToRemove(null);

    setRemovingEnrollmentId(target.enrollmentId);
    try {
      await removeStudentBatch(student.studentId, target.batchId);
      showToast("success", "Enrollment removed successfully");
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to remove enrollment");
    } finally {
      setRemovingEnrollmentId(null);
    }
  };

  // Helper getters for course/batches
  const selectedCourse = courses.find((c) => String(c.courseId) === selectedCourseId);
  const batchesForSelectedCourse = selectedCourse?.batches || [];

  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full min-h-screen">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-20 text-center shadow-xs space-y-4">
          <Loader2 className="w-10 h-10 animate-spin mx-auto text-[#006c49]" />
          <p className="text-sm font-bold text-slate-700">Loading student details editor...</p>
        </div>
      </main>
    );
  }

  if (error || !student) {
    return (
      <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full min-h-screen">
        <div className="bg-white rounded-3xl border border-rose-200 p-12 text-center shadow-xs space-y-4">
          <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-black text-slate-900">Failed to Load Student</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">{error || "Student record not found."}</p>
          <div className="pt-4 flex justify-center gap-3">
            <Link
              href="/admin/students"
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
            >
              Back to Directory
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const allEnrollments = student.enrollments || [];

  return (
    <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full min-h-screen text-slate-900 font-sans space-y-8">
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
          <Link
            href={`/admin/students/${student.studentId}`}
            className="hover:text-[#006c49] transition-colors"
          >
            {student.user.fullName}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
          <span className="text-slate-700 font-bold">Edit Student Details</span>
        </div>

        {/* Top Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Edit Student Profile
              </h1>
              <span className="px-3 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-50 text-[#006c49] border border-emerald-200">
                {student.studentCode}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              Manage personal credentials, cohort curriculum assignments, and LMS access controls.
            </p>
          </div>

          <Link
            href={`/admin/students/${student.studentId}`}
            className="px-4 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl transition-all self-start sm:self-auto"
          >
            Cancel & View Profile
          </Link>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* SECTION 1: COURSE & BATCH ENROLLMENTS MANAGEMENT */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-50 text-[#006c49] rounded-2xl">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 uppercase tracking-wider">
                Course & Batch Enrollments
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                Active student cohorts, schedule duration, and LMS platform permissions
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddEnrollment(!showAddEnrollment)}
            className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#006c49] border border-emerald-200 font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            {showAddEnrollment ? "Cancel Enrollment" : "Add Course Enrollment"}
          </button>
        </div>

        {/* Add New Enrollment Drawer / Card */}
        {showAddEnrollment && (
          <div className="p-5 sm:p-6 bg-slate-50 rounded-2xl border border-emerald-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase text-[#006c49] tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4" /> Enroll Student into a Course Cohort
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                Assigns curriculum access and schedule
              </span>
            </div>

            {/* Course Selector */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Target Course Curriculum <span className="text-rose-500">*</span>
                </label>
                <UISelect
                  value={selectedCourseId}
                  onChange={(e) => {
                    setSelectedCourseId(e.target.value);
                    setNewBatchId("");
                  }}
                  icon={<BookOpen className="w-3.5 h-3.5 text-[#006c49]" />}
                >
                  {courses.map((c) => (
                    <option key={c.courseId} value={c.courseId}>
                      {c.courseName} (${Number(c.price).toFixed(2)})
                    </option>
                  ))}
                </UISelect>
              </div>

              {/* Batch Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Select Cohort Batch <span className="text-rose-500">*</span>
                </label>
                <UISelect
                  value={newBatchId}
                  onChange={(e) => setNewBatchId(e.target.value)}
                  icon={<Layers className="w-3.5 h-3.5 text-[#006c49]" />}
                >
                  <option value="">-- Choose an Ongoing Batch --</option>
                  {batchesForSelectedCourse.map((b) => (
                    <option key={b.batchId} value={b.batchId}>
                      {b.batchName} (Capacity: {b.capacity} | Access: {b.accessStatus})
                    </option>
                  ))}
                </UISelect>
                {batchesForSelectedCourse.length === 0 && (
                  <p className="text-[11px] text-amber-600 mt-1">
                    No active batches found for this course.
                  </p>
                )}
              </div>

              {/* Initial LMS Access */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Initial LMS Access Status
                </label>
                <UISelect
                  value={newAccessStatus}
                  onChange={(e) => setNewAccessStatus(e.target.value as any)}
                  options={[
                    { value: "OPEN", label: "OPEN - Full LMS Platform Access" },
                    { value: "CLOSED", label: "CLOSED - Block Portal & Content Access" },
                  ]}
                />
              </div>

              {/* Actions */}
              <div className="flex items-end">
                <button
                  type="button"
                  disabled={addingEnrollment || !newBatchId}
                  onClick={handleAddNewEnrollment}
                  className="w-full py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-900/10 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {addingEnrollment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Enrolling...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Confirm Cohort Enrollment
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Existing Enrollments List */}
        {allEnrollments.length === 0 ? (
          <div className="p-10 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl space-y-3">
            <Layers className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs font-semibold">No active enrollments for this student yet.</p>
            <p className="text-[11px] text-slate-400">
              Click &quot;Add Course Enrollment&quot; above to assign this student to a cohort.
            </p>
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
                  className="border border-slate-200 rounded-2xl p-5 hover:border-emerald-300 transition-all bg-white shadow-2xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-bold text-slate-900 text-sm">
                          {course?.courseName || "Medical Curriculum"}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-[#006c49] border border-emerald-200 font-mono text-[11px] font-bold">
                          {batch?.batchName || `Batch #${enrollment.batchId}`}
                        </span>
                      </div>
                      {course?.description && (
                        <p className="text-xs text-slate-500 line-clamp-1">
                          {course.description}
                        </p>
                      )}
                    </div>

                    {/* Controls: LMS Toggle, Transfer, Delete */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* LMS Access Toggle */}
                      <button
                        type="button"
                        disabled={togglingAccessEnrollmentId === enrollment.enrollmentId}
                        onClick={() => handleToggleAccess(enrollment)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border ${
                          isAccessOpen
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-xs"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                        }`}
                        title={isAccessOpen ? "Lock access" : "Grant access"}
                      >
                        {togglingAccessEnrollmentId === enrollment.enrollmentId ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : isAccessOpen ? (
                          <Unlock className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                        <span>{isAccessOpen ? "LMS Access OPEN" : "LMS Access CLOSED"}</span>
                      </button>

                      {/* Transfer Batch */}
                      <button
                        type="button"
                        onClick={() => {
                          setTransferModalEnrollment(enrollment);
                          setTransferTargetBatchId("");
                        }}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-[#006c49] border border-slate-200 hover:border-emerald-200 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Transfer to another cohort"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Transfer Batch
                      </button>

                      {/* Remove Enrollment */}
                      <button
                        type="button"
                        disabled={removingEnrollmentId === enrollment.enrollmentId}
                        onClick={() => handleRemoveEnrollment(enrollment)}
                        className="p-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-[#006c49] border border-slate-200 hover:border-emerald-200 rounded-xl transition-all cursor-pointer inline-flex items-center justify-center"
                        title="Remove Enrollment"
                      >
                        {removingEnrollmentId === enrollment.enrollmentId ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Enrollment Details Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-3 border-t border-slate-100">
                    <div>
                      <span className="text-slate-400 block text-[11px] font-semibold">Duration</span>
                      <span className="font-bold text-slate-800">
                        {course?.durationWeeks ? `${course.durationWeeks} Weeks` : "12 Weeks"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px] font-semibold">Start Schedule</span>
                      <span className="font-bold text-slate-800">
                        {batch?.startDate
                          ? new Date(batch.startDate).toLocaleDateString()
                          : "Flexible"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px] font-semibold">Tuition Fee</span>
                      <span className="font-bold text-[#006c49]">
                        ${Number(course?.price || 0).toFixed(2)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px] font-semibold">Enrolled On</span>
                      <span className="font-bold text-slate-800">
                        {enrollment.enrolledAt
                          ? new Date(enrollment.enrolledAt).toLocaleDateString()
                          : "N/A"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* SECTION 2: PERSONAL & ACCOUNT PROFILE FORM */}
      {/* ==================================================================== */}
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xs space-y-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <div className="p-2.5 bg-emerald-50 text-[#006c49] rounded-2xl">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 uppercase tracking-wider">
                Personal Credentials & Communication Coordinates
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                Primary candidate identity, geographic details, and account authorization
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {/* Full Name */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dr. John Doe"
                  className="w-full bg-[#FAFDFB] border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#006c49] focus:bg-white transition-all shadow-2xs"
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. doctor@mrcgp.com"
                  className="w-full bg-[#FAFDFB] border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#006c49] focus:bg-white transition-all shadow-2xs"
                />
              </div>
            </div>

            {/* Phone Number */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +44 7911 123456"
                  className="w-full bg-[#FAFDFB] border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#006c49] focus:bg-white transition-all shadow-2xs"
                />
              </div>
            </div>

            {/* Date of Birth (UIDatePicker) */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Date of Birth
              </label>
              <UIDatePicker
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                placeholder="YYYY-MM-DD"
              />
            </div>

            {/* Country (UISelect) */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Country
              </label>
              <UISelect
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                icon={<Globe className="w-3.5 h-3.5 text-slate-400" />}
              >
                {COMMON_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </UISelect>
            </div>

            {/* Account Status (UISelect) */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Account Status
              </label>
              <UISelect
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                options={[
                  { value: "ACTIVE", label: "Active (Normal Access)" },
                  { value: "PENDING", label: "Pending (Under Review)" },
                  { value: "INACTIVE", label: "Inactive (Account Disabled)" },
                ]}
                placeholder="Select Account Status"
              />
            </div>

            {/* Residential Address */}
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 mb-1.5">
                Residential / Clinic Address
              </label>
              <div className="relative">
                <Building className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 10 Harley Street, London, W1G 9PF"
                  className="w-full bg-[#FAFDFB] border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#006c49] focus:bg-white transition-all shadow-2xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Form Action Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href={`/admin/students/${student.studentId}`}
            className="px-5 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition-all"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#006c49] hover:bg-[#005a3c] active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-900/15 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Changes...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Student Details
              </>
            )}
          </button>
        </div>
      </form>

      {/* Transfer Batch Modal */}
      {transferModalEnrollment && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-[#006c49] rounded-2xl">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Transfer to Another Cohort Batch
                </h3>
                <p className="text-xs text-slate-500">
                  {student.user.fullName} ({student.studentCode})
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-slate-400 block text-[11px] font-semibold">Current Batch</span>
                <span className="font-bold text-slate-900">
                  {transferModalEnrollment.batch?.batchName}
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Select Target Cohort Batch <span className="text-rose-500">*</span>
                </label>
                <UISelect
                  value={transferTargetBatchId}
                  onChange={(e) => setTransferTargetBatchId(e.target.value)}
                  icon={<Layers className="w-3.5 h-3.5 text-[#006c49]" />}
                >
                  <option value="">-- Choose Target Batch --</option>
                  {courses
                    .flatMap((c) => c.batches || [])
                    .filter((b) => b.batchId !== transferModalEnrollment.batchId)
                    .map((b) => (
                      <option key={b.batchId} value={b.batchId}>
                        {b.batchName} (Capacity: {b.capacity})
                      </option>
                    ))}
                </UISelect>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex gap-3">
              <button
                type="button"
                onClick={() => setTransferModalEnrollment(null)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={transferring || !transferTargetBatchId}
                onClick={handleConfirmTransfer}
                className="flex-1 py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-900/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {transferring ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Transferring...
                  </>
                ) : (
                  "Confirm Transfer"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation for Saving Student Profile */}
      <ConfirmationModal
        isOpen={confirmSaveOpen}
        title="Save Student Changes?"
        message={`Are you sure you want to save changes to student "${fullName}"?`}
        confirmLabel="Yes, Save"
        cancelLabel="Cancel"
        variant="primary"
        isLoading={saving}
        onConfirm={executeSaveStudent}
        onCancel={() => setConfirmSaveOpen(false)}
      />

      {/* Confirmation for Removing Enrollment */}
      <ConfirmationModal
        isOpen={Boolean(enrollmentToRemove)}
        title="Remove Student Enrollment?"
        message={`Are you sure you want to remove the enrollment for "${enrollmentToRemove?.batch?.batchName || 'this batch'}"? The student will lose access to its materials and sessions.`}
        confirmLabel="Yes, Remove"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={Boolean(removingEnrollmentId)}
        onConfirm={executeRemoveEnrollment}
        onCancel={() => setEnrollmentToRemove(null)}
      />
    </main>
  );
}
