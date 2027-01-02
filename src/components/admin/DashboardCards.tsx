import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BellRing, BookOpen, CalendarCheck, CreditCard, GraduationCap, Presentation, Wallet } from "lucide-react";
import type { DashboardOverview, IncomeTotal, RegistrationCount } from "@/lib/admin-dashboard-api";

const rupees = (n: number) => `Rs. ${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const plural = (n: number, noun: string, many = `${noun}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? noun : many}`;

interface CardProps {
  label: string;
  value: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  /** Makes the whole card a link */
  href?: string;
}

function Card({ label, value, detail, icon: Icon, tone, href }: CardProps) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
        <span className={`p-2 rounded-xl shrink-0 ${tone}`}>
          <Icon className="w-4 h-4" />
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums break-words">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between gap-2">
          {detail}
          {href && <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
        </p>
      </div>
    </>
  );
  const box =
    "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3";
  if (!href) return <div className={box}>{body}</div>;
  return (
    <Link href={href} className={`${box} hover:border-emerald-400 dark:hover:border-emerald-600 transition-colors`}>
      {body}
    </Link>
  );
}

const TONE = {
  indigo: "bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400",
  emerald: "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400",
  sky: "bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400",
};

interface DashboardCardsProps {
  overview: DashboardOverview;
  /** e.g. "30 Days", for the figures that follow the Period buttons */
  periodLabel: string;
}

/**
 * The figures at the top of the dashboard. The super admin sees the LMS side (charges and
 * overdues); the institute's admins and managers see their income and today's registrations.
 * The API only sends `systemCharges` to a super admin.
 */
export function DashboardCards({ overview, periodLabel }: DashboardCardsProps) {
  const { courses, batches, revenue, registrationsToday: today, unpaidRegistrations, overdue, systemCharges } = overview;
  const inPeriod = (income: IncomeTotal) => `${rupees(income.period)} in ${periodLabel}`;

  const coursesCard = (
    <Card
      label="Total courses and batches"
      value={`${plural(courses.total, "course")}, ${plural(batches.total, "batch", "batches")}`}
      detail={`${plural(courses.active, "active course")}, ${plural(batches.active, "active batch", "active batches")}`}
      icon={GraduationCap}
      tone={TONE.indigo}
    />
  );

  const unpaidCard = (
    <Card
      label="Unpaid registrations"
      value={unpaidRegistrations.toLocaleString("en-US")}
      detail="Registered but not paid. Send reminders"
      icon={BellRing}
      tone={unpaidRegistrations > 0 ? TONE.rose : TONE.amber}
      href="/admin/unpaid-registrations"
    />
  );

  if (systemCharges) {
    return (
      <section aria-label="Key figures" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 sm:gap-5">
        {coursesCard}
        <Card
          label="System charges"
          value={rupees(systemCharges.total.lkr)}
          detail={`$${systemCharges.total.usd.toLocaleString("en-US")} from ${plural(systemCharges.total.count, "registration")}, ${systemCharges.addedByStaff.count.toLocaleString("en-US")} added by staff (${rupees(systemCharges.staffOwed.lkr)} not received yet). ${rupees(systemCharges.period.lkr)} in ${periodLabel}`}
          icon={CreditCard}
          tone={TONE.emerald}
          href="/admin/lms-earnings"
        />
        <Card label="Total revenue (course fees)" value={rupees(revenue.courses.total)} detail={inPeriod(revenue.courses)} icon={Wallet} tone={TONE.sky} />
        <Card
          label="Overdues"
          value={rupees(overdue.amount)}
          detail={`${plural(overdue.students, "student")}, ${plural(overdue.installments, "installment")}`}
          icon={AlertTriangle}
          tone={overdue.installments > 0 ? TONE.rose : TONE.amber}
          href="/admin/payments/overdue"
        />
        {unpaidCard}
      </section>
    );
  }

  const todayCard = (label: string, count: RegistrationCount, icon: CardProps["icon"]) => (
    <Card label={label} value={count.registered.toLocaleString("en-US")} detail={`${count.confirmed} confirmed today`} icon={icon} tone={TONE.amber} />
  );
  return (
    <div className="space-y-6">
      <section aria-label="Key figures" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {coursesCard}
        <Card label="Course registration revenue" value={rupees(revenue.courses.total)} detail={inPeriod(revenue.courses)} icon={Wallet} tone={TONE.emerald} />
        <Card label="Mock exam revenue" value={rupees(revenue.mockExams.total)} detail={inPeriod(revenue.mockExams)} icon={CalendarCheck} tone={TONE.sky} />
        <Card label="Workshop registration revenue" value={rupees(revenue.workshops.total)} detail={inPeriod(revenue.workshops)} icon={Presentation} tone={TONE.sky} />
      </section>
      <section aria-labelledby="today-heading" className="space-y-3">
        <h2 id="today-heading" className="text-base font-bold text-slate-900 dark:text-white">
          Registrations
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {todayCard("Courses today", today.courses, BookOpen)}
          {todayCard("Workshops today", today.workshops, Presentation)}
          {todayCard("Mock exams today", today.mockExams, CalendarCheck)}
          {unpaidCard}
        </div>
      </section>
    </div>
  );
}
