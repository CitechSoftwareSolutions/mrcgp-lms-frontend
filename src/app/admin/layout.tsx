import React from "react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AdminThemeSync } from "@/components/admin/AdminThemeSync";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <AdminThemeSync />
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <AdminSidebar />
        <div className="lg:pl-64 flex flex-col min-h-screen">
          {children}
        </div>
      </div>
    </ProtectedRoute>
  );
}

