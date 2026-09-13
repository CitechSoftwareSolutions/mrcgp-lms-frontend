import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Course, CourseSession, BatchItem, ExamItem } from "../../types/course.types";
import { Drawer } from "../ui/Drawer";
import { CourseStatusBadge, Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { formatCurrency } from "../../utils/currency";
import { CourseSessionList } from "./CourseSessionList";
import { CourseScheduleBuilder, ScheduleBuilderValues } from "./CourseScheduleBuilder";
import {
  getCourseById,
  rescheduleSession,
  updateSession,
  generateBatchSchedule,
  createBatchExam,
  deleteExam,
} from "../../services/course.service";
import {
  BookOpenIcon,
  ClockIcon,
  Trash2Icon,
  EditIcon,
  SettingsIcon,
  BarChartIcon,
} from "../ui/Icons";

interface CourseDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  onEditClick: (course: Course) => void;
  onDeleteClick: (course: Course) => void;
  onCourseUpdated?: () => void;
}

type TabType = "overview" | "pricing" | "sessions" | "exams" | "academic";

export function CourseDetailDrawer({
  isOpen,
  onClose,
  course: initialCourse,
  onEditClick,
  onDeleteClick,
  onCourseUpdated,
}: CourseDetailDrawerProps) {
  const [currentTab, setCurrentTab] = useState<TabType>("overview");
  const [course, setCourse] = useState<Course | null>(initialCourse);
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);

  // Generate schedule modal state
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleValues, setScheduleValues] = useState<ScheduleBuilderValues>({
    startDate: new Date().toISOString().split("T")[0],
    academicWeeks: initialCourse?.durationWeeks || 12,
    recurringDay: 6,
    startTime: "18:00",
    endTime: "20:00",
    timezone: "Europe/London",
    liveUrl: "",
  });
  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState(false);

  // Add exam modal state
  const [addExamModalOpen, setAddExamModalOpen] = useState(false);
  const [examTitle, setExamTitle] = useState("");
  const [examType, setExamType] = useState<"MOCK" | "FINAL">("MOCK");
  const [examDate, setExamDate] = useState(new Date().toISOString().split("T")[0]);
  const [examStart, setExamStart] = useState("09:00");
  const [examEnd, setExamEnd] = useState("11:00");
  const [examTotalMarks, setExamTotalMarks] = useState(100);
  const [examPassMarks, setExamPassMarks] = useState(50);
  const [isAddingExam, setIsAddingExam] = useState(false);

  // Reload rich course details when drawer opens
  useEffect(() => {
    let active = true;
    if (isOpen && initialCourse?.courseId) {
      getCourseById(initialCourse.courseId)
        .then((full) => {
          if (active) {
            setCourse(full);
            if (full.batches && full.batches.length > 0) {
              setSelectedBatchId((prev) => (prev ? prev : full.batches![0].batchId));
            }
          }
        })
        .catch(() => {
          if (active) setCourse(initialCourse);
        });
    }
    return () => {
      active = false;
    };
  }, [isOpen, initialCourse]);

  async function refreshCourse(courseId: number) {
    try {
      const full = await getCourseById(courseId);
      setCourse(full);
      if (full.batches && full.batches.length > 0) {
        setSelectedBatchId((prev) => (prev ? prev : full.batches![0].batchId));
      }
    } catch {
      // Keep current course state
    }
  }

  if (!course) return null;

  const batches: BatchItem[] = course.batches || [];
  const selectedBatch = batches.find((b) => b.batchId === selectedBatchId) || batches[0];
  const sessions: CourseSession[] = selectedBatch?.courseSessions || [];
  const exams: ExamItem[] = selectedBatch?.exams || [];

  const createdDate = course.createdAt
    ? new Date(course.createdAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not recorded";

  const currency = course.currencyCode || null;

  async function handleSessionReschedule(
    sessionId: number,
    data: { scheduledStartAt: string; scheduledEndAt: string; rescheduleReason?: string }
  ) {
    await rescheduleSession(sessionId, data);
    if (course) await refreshCourse(course.courseId);
    if (onCourseUpdated) onCourseUpdated();
  }

  async function handleSessionLiveUrl(sessionId: number, liveUrl: string | null) {
    await updateSession(sessionId, { liveUrl });
    if (course) await refreshCourse(course.courseId);
    if (onCourseUpdated) onCourseUpdated();
  }

  async function handleGenerateScheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatch) return;
    setIsGeneratingSchedule(true);
    try {
      await generateBatchSchedule(selectedBatch.batchId, {
        startDate: scheduleValues.startDate,
        academicWeeks: course ? course.durationWeeks : 12,
        recurringDays: [scheduleValues.recurringDay],
        startTime: scheduleValues.startTime,
        endTime: scheduleValues.endTime,
        timezone: scheduleValues.timezone,
        liveUrl: scheduleValues.liveUrl || undefined,
      });
      setScheduleModalOpen(false);
      if (course?.courseId) await refreshCourse(course.courseId);
      if (onCourseUpdated) onCourseUpdated();
    } finally {
      setIsGeneratingSchedule(false);
    }
  }

  async function handleAddExamSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatch) return;
    setIsAddingExam(true);
    try {
      const s = new Date(examDate);
      const [sh, sm] = examStart.split(":").map(Number);
      s.setHours(sh, sm, 0, 0);

      const end = new Date(examDate);
      const [eh, em] = examEnd.split(":").map(Number);
      end.setHours(eh, em, 0, 0);

      await createBatchExam(selectedBatch.batchId, {
        title: examTitle.trim() || (examType === "FINAL" ? "Final Examination" : "Mock Exam"),
        examType,
        startAt: s.toISOString(),
        endAt: end.toISOString(),
        totalMarks: Number(examTotalMarks),
        passMarks: Number(examPassMarks),
      });

      setAddExamModalOpen(false);
      setExamTitle("");
      if (course?.courseId) await refreshCourse(course.courseId);
      if (onCourseUpdated) onCourseUpdated();
    } finally {
      setIsAddingExam(false);
    }
  }

  async function handleDeleteExam(examId: number) {
    await deleteExam(examId);
    if (course?.courseId) await refreshCourse(course.courseId);
    if (onCourseUpdated) onCourseUpdated();
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={course.courseName}
      subtitle={`Course ID: #${course.courseId}`}
      width="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onClose();
              onDeleteClick(course);
            }}
            leftIcon={<Trash2Icon className="w-4 h-4" />}
            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
          >
            Delete Course
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                onEditClick(course);
              }}
              leftIcon={<EditIcon className="w-4 h-4" />}
            >
              Edit Course
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-xl border border-slate-200/70">
          <button
            type="button"
            onClick={() => setCurrentTab("overview")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "overview"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("pricing")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "pricing"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Pricing & Modes
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("sessions")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "sessions"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Live Sessions
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("exams")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "exams"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Exams
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("academic")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "academic"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Analytics & Cutoffs
          </button>
        </div>

        {/* TAB 1: Overview */}
        {currentTab === "overview" && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200/80 p-3.5 rounded-xl">
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Status</span>
                <div className="mt-1">
                  <CourseStatusBadge status={course.status} />
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Academic Weeks</span>
                <div className="mt-1 text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                  {course.durationWeeks} {course.durationWeeks === 1 ? "Week" : "Weeks"}
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Currency</span>
                <div className="mt-1 text-xs font-semibold text-slate-900">
                  {currency ? currency : <span className="text-slate-400 italic">Unconfigured</span>}
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Created</span>
                <div className="mt-1 text-xs font-semibold text-slate-700">{createdDate}</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-xl p-4">
              <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
                <BookOpenIcon className="w-4 h-4 text-emerald-600" />
                Curriculum Description
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                {course.description || "No curriculum description has been provided for this course."}
              </p>
            </div>

            {/* Quick Summary of Associated Cohorts */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-slate-900">Associated Delivery Batches</h4>
                <span className="text-xs text-slate-500 font-medium">
                  {batches.length} {batches.length === 1 ? "Cohort" : "Cohorts"}
                </span>
              </div>
              {batches.length === 0 ? (
                <div className="text-xs text-slate-500 italic">No batches created for this course yet.</div>
              ) : (
                <div className="divide-y divide-slate-200/60">
                  {batches.map((b) => (
                    <div key={b.batchId} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-slate-900">{b.batchName}</span>
                        <span className="text-slate-500 ml-2 text-[11px]">
                          ({b.batchType === "CORE_THEORY" ? "Core Theory" : "Rapid Revision"})
                        </span>
                      </div>
                      <Badge variant={b.status === "ACTIVE" ? "success" : "neutral"} size="sm">
                        {b.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Delivery & Pricing */}
        {currentTab === "pricing" && (
          <div className="flex flex-col gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Tuition Pricing Matrix
              </h4>

              {course.deliveryOptions && course.deliveryOptions.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {course.deliveryOptions.map((opt) => (
                    <div
                      key={opt.mode}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60"
                    >
                      <span className="text-xs text-slate-500 font-medium block">
                        {opt.mode === "INDIVIDUAL" ? "Individual 1-on-1" : "Group Cohort"}
                      </span>
                      <span className="text-lg font-bold text-emerald-800 mt-1 block">
                        {formatCurrency(opt.price, currency)}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Status: {opt.isActive ? "Active enrollment" : "Inactive"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 text-xs text-amber-900">
                  <span className="font-semibold block">Legacy Unconfigured Pricing:</span>
                  Base course price is {formatCurrency(course.price, currency)}. Specific individual and group delivery options have not been set up. Click &quot;Edit Course&quot; to configure.
                </div>
              )}
            </div>

            {/* Payment Options */}
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Accepted Payment Plans
              </h4>
              {course.paymentOptions && course.paymentOptions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {course.paymentOptions.map((po) => (
                    <Badge key={po.paymentType} variant="success" size="md">
                      {po.paymentType === "FULL_PAYMENT"
                        ? "Full Payment (100%)"
                        : po.paymentType === "TWO_INSTALLMENTS"
                        ? "Two Installments (50% + 50%)"
                        : "Monthly Installments"}
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-500 italic">
                  No payment plans explicitly restricted. Default enrollment options apply.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Batches & Sessions */}
        {currentTab === "sessions" && (
          <div className="flex flex-col gap-4">
            {batches.length > 0 ? (
              <div className="flex items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700">Selected Batch:</span>
                  <select
                    value={selectedBatch?.batchId}
                    onChange={(e) => setSelectedBatchId(Number(e.target.value))}
                    className="text-xs font-medium px-2 py-1 rounded border border-slate-300 bg-white"
                  >
                    {batches.map((b) => (
                      <option key={b.batchId} value={b.batchId}>
                        {b.batchName} ({b.batchType === "CORE_THEORY" ? "Core Theory" : "Rapid Revision"})
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setScheduleModalOpen(true)}
                >
                  {sessions.length > 0 ? "Regenerate Schedule" : "Generate Schedule"}
                </Button>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl">
                No delivery batches exist for this course yet. Create a batch first under Batch Management or during Course creation.
              </div>
            )}

            {selectedBatch && (
              <CourseSessionList
                sessions={sessions}
                onReschedule={handleSessionReschedule}
                onUpdateLiveUrl={handleSessionLiveUrl}
              />
            )}
          </div>
        )}

        {/* TAB 4: Exams */}
        {currentTab === "exams" && (
          <div className="flex flex-col gap-4">
            {batches.length > 0 && (
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700">Cohort:</span>
                  <span className="text-xs font-bold text-slate-900">{selectedBatch?.batchName}</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setAddExamModalOpen(true)}
                >
                  + Schedule Exam
                </Button>
              </div>
            )}

            {exams.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl">
                No mock or final exams scheduled for this cohort yet. Click &quot;+ Schedule Exam&quot; to add one.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                {exams.map((exam) => (
                  <div key={exam.examId} className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{exam.title}</span>
                        <Badge variant={exam.examType === "FINAL" ? "warning" : "neutral"} size="sm">
                          {exam.examType === "FINAL" ? "FINAL EXAM" : "MOCK EXAM"}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 font-mono">
                        {new Date(exam.startAt).toLocaleDateString("en-GB", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        •{" "}
                        {new Date(exam.startAt).toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        –{" "}
                        {new Date(exam.endAt).toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteExam(exam.examId)}
                      className="text-rose-500 hover:text-rose-700 text-xs font-medium cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Academic Settings (Teammate features preserved) */}
        {currentTab === "academic" && (
          <div className="space-y-4">
            <div className="p-3.5 bg-emerald-50/50 border border-emerald-200/80 rounded-xl text-xs text-emerald-950">
              <span className="font-bold">Teammate Modules Integration:</span> Pass mark qualifications and cohort telemetry for this course are managed under the following dedicated interfaces.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Link
                href={`/admin/courses/${course.courseId}`}
                className="p-4 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all flex items-start gap-3 group bg-white shadow-xs"
              >
                <div className="p-2.5 rounded-lg bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                  <SettingsIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    Cutoff Settings
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 leading-normal">
                    Configure qualification passing thresholds and grade boundaries for exams.
                  </div>
                </div>
              </Link>

              <Link
                href={`/admin/courses/${course.courseId}/analytics`}
                className="p-4 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all flex items-start gap-3 group bg-white shadow-xs"
              >
                <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                  <BarChartIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    Cohort Analytics
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 leading-normal">
                    Inspect module performance, completion rates, and historical learner benchmarks.
                  </div>
                </div>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Schedule Generator Modal */}
      <Modal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Generate Batch Live Sessions"
        subtitle={`Generate weekly calendar schedule for ${selectedBatch?.batchName}.`}
        maxWidth="lg"
      >
        <form onSubmit={handleGenerateScheduleSubmit} className="flex flex-col gap-4">
          <CourseScheduleBuilder
            values={scheduleValues}
            onChange={(u) => setScheduleValues((p) => ({ ...p, ...u }))}
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setScheduleModalOpen(false)}
              disabled={isGeneratingSchedule}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isGeneratingSchedule}>
              Commit Schedule
            </Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Exam Modal */}
      <Modal
        isOpen={addExamModalOpen}
        onClose={() => setAddExamModalOpen(false)}
        title="Schedule Mock / Final Exam"
        subtitle={`Add an examination event for ${selectedBatch?.batchName}.`}
        maxWidth="md"
      >
        <form onSubmit={handleAddExamSubmit} className="flex flex-col gap-4">
          <Input
            label="Exam Title"
            required
            placeholder="e.g. AKT Mock Exam 1"
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
          />

          <Select
            label="Exam Type"
            value={examType}
            onChange={(e) => setExamType(e.target.value as "MOCK" | "FINAL")}
          >
            <option value="MOCK">Mock Exam — Formative Evaluation</option>
            <option value="FINAL">Final Exam — Board Qualification</option>
          </Select>

          <Input
            label="Exam Date"
            type="date"
            required
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Time"
              type="time"
              required
              value={examStart}
              onChange={(e) => setExamStart(e.target.value)}
            />
            <Input
              label="End Time"
              type="time"
              required
              value={examEnd}
              onChange={(e) => setExamEnd(e.target.value)}
            />
          </div>

          <div className="text-xs text-slate-500 flex items-center justify-between px-1">
            <span>Derived Duration:</span>
            <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
              {(() => {
                const [sh, sm] = examStart.split(":").map(Number);
                const [eh, em] = examEnd.split(":").map(Number);
                const mins = (eh * 60 + em) - (sh * 60 + sm);
                return mins > 0 ? `${mins} minutes (${Math.floor(mins / 60)}h ${mins % 60}m)` : "Invalid duration";
              })()}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Total Marks"
              type="number"
              min={1}
              required
              value={examTotalMarks}
              onChange={(e) => setExamTotalMarks(Number(e.target.value))}
            />
            <Input
              label="Pass Marks"
              type="number"
              min={0}
              max={examTotalMarks}
              required
              value={examPassMarks}
              onChange={(e) => setExamPassMarks(Number(e.target.value))}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddExamModalOpen(false)}
              disabled={isAddingExam}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isAddingExam}>
              Schedule Exam
            </Button>
          </div>
        </form>
      </Modal>
    </Drawer>
  );
}
