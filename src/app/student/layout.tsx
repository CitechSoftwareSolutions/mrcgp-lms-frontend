import React from "react";
import StudentSidebar from "@/components/student/Sidebar";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <StudentSidebar />
      <div className="lg:pl-64 flex flex-col min-h-screen transition-all">
        {children}
      </div>
    </div>
  );
}
