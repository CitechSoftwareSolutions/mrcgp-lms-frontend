"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getStudentQuizzesApi,
  startQuizAttemptApi,
  StudentQuizItem,
} from "@/lib/studentQuizzes/api";
import { useAuth } from "@/context/AuthContext";
import {
  Calendar,
  Clock,
  ListOrdered,
  Loader2,
  Play,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  Lock,
  Award,
  CheckCircle2,
  X,
  ShieldCheck,
  CreditCard,
  Building2,
  Receipt,
} from "lucide-react";
import { useSystemDateFormat } from "@/lib/date-utils";
import { MedicalDNALoader } from "@/components/common/MedicalDNALoader";

const EXAM_FEE_AMOUNT = "Rs. 2,500";

interface PaidQuizRecord {
  quizId: number;
  transactionId: string;
  amount: string;
  paidAt: string;
}

export default function StudentQuizzesPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { formatDateTime } = useSystemDateFormat();
  const studentId = user?.student?.studentId || user?.userId || 1;

  const [quizzes, setQuizzes] = useState<StudentQuizItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingQuizId, setStartingQuizId] = useState<number | null>(null);

  // Persisted registered quizzes for the current student
  const [registeredQuizIds, setRegisteredQuizIds] = useState<number[]>([]);
  const [paidRecords, setPaidRecords] = useState<Record<number, PaidQuizRecord>>({});

  // Registration & Payment Modal states
  const [registeringQuiz, setRegisteringQuiz] = useState<StudentQuizItem | null>(null);
  const [modalStep, setModalStep] = useState<"details" | "payment" | "success">("details");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "bank">("card");
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [completedTxnId, setCompletedTxnId] = useState<string>("");

  // Candidate Details Form
  const [regForm, setRegForm] = useState({
    studentName: "",
    registrationNumber: "",
    email: "",
    examName: "",
    examFee: EXAM_FEE_AMOUNT,
  });

  // Card Payment Form
  const [cardForm, setCardForm] = useState({
    cardNumber: "4242 •••• •••• 4242",
    cardHolder: "",
    expiryDate: "12/28",
    cvc: "888",
  });

  // Bank Transfer Form
  const [bankRef, setBankRef] = useState("");

  // Load quizzes
  useEffect(() => {
    setLoading(true);
    getStudentQuizzesApi(studentId)
      .then((data) => {
        setQuizzes(data || []);
      })
      .catch(() => setQuizzes([]))
      .finally(() => setLoading(false));
  }, [studentId]);

  // Load persisted registered quiz IDs and payment records from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const storedReg = localStorage.getItem(`mrcgp_registered_quizzes_${studentId}`);
        if (storedReg) {
          setRegisteredQuizIds(JSON.parse(storedReg));
        }
        const storedPaid = localStorage.getItem(`mrcgp_paid_quizzes_${studentId}`);
        if (storedPaid) {
          setPaidRecords(JSON.parse(storedPaid));
        }
      } catch (err) {
        console.warn("Could not load registration cache:", err);
      }
    }
  }, [studentId]);

  // Open registration modal with autofilled fields
  const handleOpenRegistration = (quiz: StudentQuizItem) => {
    const studentCode =
      user?.student?.studentCode ||
      (user as any)?.studentCode ||
      `STU-2026-${String(user?.userId || studentId).padStart(4, "0")}`;

    const candidateName = user?.fullName || (user as any)?.name || "Student Candidate";

    setRegForm({
      studentName: candidateName,
      registrationNumber: studentCode,
      email: user?.email || "candidate@citech.com",
      examName: quiz.title,
      examFee: EXAM_FEE_AMOUNT,
    });

    setCardForm({
      cardNumber: "4242  4242  4242  4242",
      cardHolder: candidateName,
      expiryDate: "12/28",
      cvc: "888",
    });

    setBankRef(`DEP-${Date.now().toString().slice(-6)}`);
    setModalStep("details");
    setRegisteringQuiz(quiz);
  };

  const handleStartOrResume = async (quiz: StudentQuizItem) => {
    setStartingQuizId(quiz.quiz_id);
    try {
      if (quiz.attempt?.status === "IN_PROGRESS") {
        router.push(`/student/quizzes/${quiz.quiz_id}/take`);
      } else {
        await startQuizAttemptApi(quiz.quiz_id, studentId);
        router.push(`/student/quizzes/${quiz.quiz_id}/take`);
      }
    } catch (err: any) {
      alert(err.message || "Failed to start quiz");
      setStartingQuizId(null);
    }
  };

  // Move from candidate details to payment step
  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setModalStep("payment");
  };

  // Process payment and complete registration
  const handleCompletePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registeringQuiz) return;
    setSubmittingPayment(true);

    // Simulate online gateway processing
    await new Promise((resolve) => setTimeout(resolve, 1000));

    try {
      const txnId = `TXN-2026-${Math.floor(100000 + Math.random() * 900000)}`;
      setCompletedTxnId(txnId);

      const updatedReg = Array.from(new Set([...registeredQuizIds, registeringQuiz.quiz_id]));
      setRegisteredQuizIds(updatedReg);

      const newRecord: PaidQuizRecord = {
        quizId: registeringQuiz.quiz_id,
        transactionId: txnId,
        amount: EXAM_FEE_AMOUNT,
        paidAt: new Date().toISOString(),
      };
      const updatedPaid = { ...paidRecords, [registeringQuiz.quiz_id]: newRecord };
      setPaidRecords(updatedPaid);

      if (typeof window !== "undefined") {
        localStorage.setItem(`mrcgp_registered_quizzes_${studentId}`, JSON.stringify(updatedReg));
        localStorage.setItem(`mrcgp_paid_quizzes_${studentId}`, JSON.stringify(updatedPaid));
      }

      setSubmittingPayment(false);
      setModalStep("success");
    } catch {
      setSubmittingPayment(false);
    }
  };

  const handleEnterExamFromSuccess = async () => {
    if (!registeringQuiz) return;
    const target = registeringQuiz;
    setRegisteringQuiz(null);
    await handleStartOrResume(target);
  };

  // Filter: only show ongoing quizzes or in-progress attempt
  const ongoingQuizzes = quizzes.filter(
    (q) => q.status === "ONGOING" || (q.attempt && q.attempt.status === "IN_PROGRESS")
  );

  return (
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <HelpCircle className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Quizzes & Mock Exams
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Admin-scheduled examination papers. Complete candidate verification and fee payment to register for each examination.
          </p>
        </div>

        {ongoingQuizzes.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {ongoingQuizzes.length} {ongoingQuizzes.length === 1 ? "Quiz Live" : "Quizzes Live"}
            </span>
          </div>
        )}
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-14 text-center flex items-center justify-center shadow-2xs">
          <MedicalDNALoader
            size={56}
            speed={2.2}
            text="Loading Ongoing Quizzes..."
          />
        </div>
      ) : ongoingQuizzes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center shadow-xs flex flex-col items-center justify-center max-w-md mx-auto space-y-4 my-8">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <HelpCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              No Ongoing Quizzes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              There are currently no active quizzes live for your enrolled courses. Check back soon when an admin-scheduled exam begins.
            </p>
          </div>
        </div>
      ) : (
        /* Ongoing Quizzes Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ongoingQuizzes.map((quiz) => {
            const startDateObj = quiz.start_at ? new Date(quiz.start_at) : null;
            const isInProgress = quiz.attempt && quiz.attempt.status === "IN_PROGRESS";
            const isRegistered =
              registeredQuizIds.includes(quiz.quiz_id) ||
              (quiz.attempt && (quiz.attempt.status === "IN_PROGRESS" || quiz.attempt.status === "SUBMITTED"));

            return (
              <div
                key={quiz.quiz_id}
                className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-xs hover:shadow-lg hover:border-emerald-500/50 dark:hover:border-emerald-500/40 transition-all duration-200 flex flex-col justify-between group relative overflow-hidden"
              >
                {/* Decorative Top Accent Line */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />

                <div className="space-y-4">
                  {/* Badge Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-extrabold text-[11px] border border-emerald-200 dark:border-emerald-800 shadow-xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        {isInProgress ? "In Progress" : "Ongoing"}
                      </span>

                      {isRegistered && !isInProgress && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-bold text-[10px] border border-teal-200 dark:border-teal-800">
                          <CheckCircle2 className="w-3 h-3" /> Paid & Registered
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isRegistered && (
                        <span className="bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-lg text-[10px] font-bold">
                          Fee: {EXAM_FEE_AMOUNT}
                        </span>
                      )}
                      {quiz.module_name && (
                        <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[120px]" title={quiz.module_name}>
                          {quiz.module_name}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Batch */}
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug">
                      {quiz.title}
                    </h2>
                    {quiz.batch_name && (
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 font-medium truncate">
                        {quiz.batch_name}
                      </p>
                    )}
                  </div>

                  {/* Metrics Box */}
                  <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50/90 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800/80 text-center">
                    <div className="space-y-0.5">
                      <Clock className="w-3.5 h-3.5 mx-auto text-emerald-600 dark:text-emerald-400" />
                      <p className="font-extrabold text-xs text-slate-800 dark:text-slate-200">
                        {quiz.duration_mins}m
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Duration</p>
                    </div>

                    <div className="space-y-0.5 border-x border-slate-200/60 dark:border-slate-700/60">
                      <ListOrdered className="w-3.5 h-3.5 mx-auto text-emerald-600 dark:text-emerald-400" />
                      <p className="font-extrabold text-xs text-slate-800 dark:text-slate-200">
                        {quiz.questions_count}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Questions</p>
                    </div>

                    <div className="space-y-0.5">
                      <Award className="w-3.5 h-3.5 mx-auto text-emerald-600 dark:text-emerald-400" />
                      <p className="font-extrabold text-xs text-slate-800 dark:text-slate-200">
                        {quiz.total_marks}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Marks</p>
                    </div>
                  </div>

                  {/* Started info */}
                  {startDateObj && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">Active since: {formatDateTime(startDateObj)}</span>
                    </div>
                  )}
                </div>

                {/* Card Action */}
                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  {quiz.is_eligible === false ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                        <Lock className="w-3 h-3" />
                        <span>Eligibility Locked</span>
                      </div>
                      <button
                        type="button"
                        disabled
                        className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 font-bold text-xs rounded-xl cursor-not-allowed opacity-60"
                      >
                        Locked
                      </button>
                    </div>
                  ) : !isRegistered ? (
                    /* Student must register & pay for the mock exam / quiz first */
                    <button
                      type="button"
                      onClick={() => handleOpenRegistration(quiz)}
                      className="w-full py-2.5 px-4 bg-[#006c49] hover:bg-[#005a3c] active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Register & Pay ({EXAM_FEE_AMOUNT})</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-auto" />
                    </button>
                  ) : (
                    /* Already registered & paid -> Launch or Resume Quiz */
                    <button
                      type="button"
                      disabled={startingQuizId === quiz.quiz_id}
                      onClick={() => handleStartOrResume(quiz)}
                      className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {startingQuizId === quiz.quiz_id ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Starting...
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{isInProgress ? "Resume Quiz" : "Start Quiz"}</span>
                          <ArrowRight className="w-3.5 h-3.5 ml-auto" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Candidate Registration & Payment Form Modal */}
      {registeringQuiz && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-2xl border border-emerald-200 dark:border-emerald-800">
                  {modalStep === "payment" ? (
                    <CreditCard className="w-6 h-6" />
                  ) : modalStep === "success" ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  ) : (
                    <ShieldCheck className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {modalStep === "payment"
                      ? "Exam Fee Payment"
                      : modalStep === "success"
                      ? "Registration & Payment Confirmed"
                      : "Exam Registration Form"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {modalStep === "payment"
                      ? "Complete payment to activate candidate entry"
                      : modalStep === "success"
                      ? "Candidate seat reserved. Ready to start"
                      : "Verify details before proceeding to payment"}
                  </p>
                </div>
              </div>

              {modalStep !== "success" && (
                <button
                  type="button"
                  onClick={() => setRegisteringQuiz(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg cursor-pointer transition-colors"
                  aria-label="Close registration modal"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Stepper Indicator */}
            {modalStep !== "success" && (
              <div className="flex items-center justify-between px-2 pt-1 pb-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center ${
                      modalStep === "details"
                        ? "bg-[#006c49] text-white"
                        : "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                    }`}
                  >
                    1
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Candidate Details
                  </span>
                </div>
                <div className="w-12 h-0.5 bg-slate-200 dark:bg-slate-700" />
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center ${
                      modalStep === "payment"
                        ? "bg-[#006c49] text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                    }`}
                  >
                    2
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Fee Payment
                  </span>
                </div>
              </div>
            )}

            {/* Step 1: Candidate Verification Form */}
            {modalStep === "details" && (
              <form onSubmit={handleProceedToPayment} className="space-y-4">
                {/* Field 1: Student Full Name (Autofilled) */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Student Full Name <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={regForm.studentName}
                    onChange={(e) => setRegForm({ ...regForm, studentName: e.target.value })}
                    placeholder="Enter full name"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Field 2 & 3: Registration Number & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Registration Number <span className="text-emerald-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.registrationNumber}
                      onChange={(e) => setRegForm({ ...regForm, registrationNumber: e.target.value })}
                      placeholder="e.g. STU-2026-0001"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Email Address <span className="text-emerald-600">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={regForm.email}
                      onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="candidate@email.com"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Field 4: Exam Name (Autofilled & Non-Editable) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Exam / Quiz Name
                    </label>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 dark:text-slate-500">
                      <Lock className="w-2.5 h-2.5" /> Read-only
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={regForm.examName}
                      className="w-full px-3.5 py-2.5 pr-8 bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 cursor-not-allowed select-none"
                    />
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Field 5: Exam Fee (Autofilled & Non-Editable) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Exam Registration Fee
                    </label>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 dark:text-slate-500">
                      <Lock className="w-2.5 h-2.5" /> Read-only
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={regForm.examFee}
                      className="w-full px-3.5 py-2.5 pr-8 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-xl text-xs font-extrabold text-[#006c49] dark:text-emerald-400 cursor-not-allowed select-none"
                    />
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Modal Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setRegisteringQuiz(null)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-900/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <span>Proceed to Payment ({EXAM_FEE_AMOUNT})</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* Step 2: Payment Checkout Form */}
            {modalStep === "payment" && (
              <form onSubmit={handleCompletePayment} className="space-y-4">
                {/* Fee Summary Card */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 space-y-2 text-xs">
                  <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                    <span>Examination:</span>
                    <span className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]">
                      {registeringQuiz.title}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                    <span>Candidate Name:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {regForm.studentName}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-sm font-extrabold">
                    <span className="text-slate-900 dark:text-white">Total Amount Due:</span>
                    <span className="text-[#006c49] dark:text-emerald-400 text-base">
                      {EXAM_FEE_AMOUNT}
                    </span>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Select Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("card")}
                      className={`p-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                        paymentMethod === "card"
                          ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 shadow-xs"
                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Credit / Debit Card</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod("bank")}
                      className={`p-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                        paymentMethod === "bank"
                          ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 shadow-xs"
                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      <Building2 className="w-4 h-4" />
                      <span>Bank Deposit</span>
                    </button>
                  </div>
                </div>

                {/* Option 1: Card Payment Details */}
                {paymentMethod === "card" && (
                  <div className="space-y-3 p-4 rounded-2xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Card Number
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          value={cardForm.cardNumber}
                          onChange={(e) => setCardForm({ ...cardForm, cardNumber: e.target.value })}
                          placeholder="4242 •••• •••• 4242"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
                        />
                        <CreditCard className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          Expiry Date
                        </label>
                        <input
                          type="text"
                          required
                          value={cardForm.expiryDate}
                          onChange={(e) => setCardForm({ ...cardForm, expiryDate: e.target.value })}
                          placeholder="MM/YY"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          CVC / CVV
                        </label>
                        <input
                          type="password"
                          required
                          maxLength={4}
                          value={cardForm.cvc}
                          onChange={(e) => setCardForm({ ...cardForm, cvc: e.target.value })}
                          placeholder="888"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Option 2: Bank Deposit Details */}
                {paymentMethod === "bank" && (
                  <div className="space-y-3 p-4 rounded-2xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 text-xs">
                    <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                      <p className="font-bold text-slate-800 dark:text-slate-200">MRCGP Examination Account</p>
                      <p>Bank: Standard Chartered Bank</p>
                      <p>Account No: 0184-9382-1002</p>
                      <p>Account Title: MRCGP Examination Division</p>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Deposit Slip / Transaction Reference
                      </label>
                      <input
                        type="text"
                        required
                        value={bankRef}
                        onChange={(e) => setBankRef(e.target.value)}
                        placeholder="e.g. DEP-948201"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}

                {/* Security Reassurance */}
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 px-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>256-bit encrypted secure checkout. Instant examination seat activation.</span>
                </div>

                {/* Modal Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setModalStep("details")}
                    className="py-2.5 px-4 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>

                  <button
                    type="submit"
                    disabled={submittingPayment}
                    className="flex-1 py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-900/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {submittingPayment ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Processing Payment...
                      </>
                    ) : (
                      <>
                        <Receipt className="w-4 h-4" />
                        <span>Pay {EXAM_FEE_AMOUNT} & Confirm Entry</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Step 3: Success Confirmation */}
            {modalStep === "success" && (
              <div className="py-4 space-y-5 text-center">
                <div className="w-16 h-16 rounded-3xl bg-emerald-100 dark:bg-emerald-950/80 border-2 border-emerald-500 flex items-center justify-center mx-auto text-emerald-600 shadow-md shadow-emerald-600/10">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Registration & Payment Successful!
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Your candidate seat for <strong>{registeringQuiz.title}</strong> has been confirmed.
                  </p>
                </div>

                {/* Receipt Card */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-2 text-left max-w-sm mx-auto">
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Transaction ID:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {completedTxnId}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Amount Paid:</span>
                    <span className="font-bold text-[#006c49] dark:text-emerald-400">
                      {EXAM_FEE_AMOUNT}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Registration Code:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {regForm.registrationNumber}
                    </span>
                  </div>
                </div>

                {/* Action to Launch */}
                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setRegisteringQuiz(null)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  >
                    Done
                  </button>

                  <button
                    type="button"
                    onClick={handleEnterExamFromSuccess}
                    className="flex-1 py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-900/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Quiz Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
