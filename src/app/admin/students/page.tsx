"use client";

import Link from "next/link";
import { User, ArrowRight, UserCheck } from "lucide-react";

export default function AdminStudentsListPage() {
  const students = [
    { student_id: 1, name: "Dr. Alex Taylor", code: "STU-1001", email: "alex.taylor@medlms.uk" },
    { student_id: 2, name: "Dr. Sarah Jenkins", code: "STU-1002", email: "sarah.j@medlms.uk" },
    { student_id: 3, name: "Dr. David Patel", code: "STU-1003", email: "david.patel@medlms.uk" },
  ];

  return (
    <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      <div className="mb-8">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
            <UserCheck className="w-5 h-5" />
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Student Management & Profiles
          </h1>
        </div>
        <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
          View enrolled trainee profiles, final mock eligibility, and manage assessment access attempts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {students.map((stu) => (
          <div
            key={stu.student_id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-5 hover:shadow-md transition-all"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center font-bold text-sm">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{stu.name}</h2>
                <p className="text-xs text-slate-400">{stu.code}</p>
                <p className="text-xs text-slate-500 mt-0.5">{stu.email}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <Link
                href={`/admin/students/${stu.student_id}`}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                Inspect & Manage Mock Access <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
