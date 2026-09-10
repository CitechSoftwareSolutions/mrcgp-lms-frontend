"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  Video,
  HelpCircle,
  CheckSquare,
  UserCheck,
  Settings,
  LogOut,
  Menu,
  X,
  Cross,
  User,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const ADMIN_NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/courses", label: "Courses", icon: GraduationCap },
  { href: "/admin/batches", label: "Batches", icon: Users },
  { href: "/admin/recordings", label: "Recordings", icon: Video },
  { href: "/admin/question-bank", label: "Question Bank", icon: HelpCircle },
  { href: "/admin/quizzes", label: "Quizzes", icon: CheckSquare },
  { href: "/admin/students", label: "Students", icon: UserCheck },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export const AdminSidebar: React.FC = () => {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  React.useEffect(() => {
    const updateLogo = () => {
      try {
        const saved = localStorage.getItem("mrcgp_lms_logo");
        setLogoUrl(saved || null);
      } catch (e) {}
    };
    updateLogo();
    window.addEventListener("mrcgp_logo_updated", updateLogo);
    return () => window.removeEventListener("mrcgp_logo_updated", updateLogo);
  }, []);

  const getInitials = (name?: string) => {
    if (!name) return "AD";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <>
      {/* Mobile Hamburger Toggle Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white shadow-md cursor-pointer"
          aria-label="Toggle Admin Sidebar"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Backdrop for mobile view */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-xs z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Admin Sidebar Navigation */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div className="p-5 space-y-6">
          {/* Admin Portal Branding */}
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-3 px-2 pt-2"
            onClick={() => setMobileOpen(false)}
          >
            {logoUrl ? (
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-1 shadow-xs shrink-0">
                <img src={logoUrl} alt="LMS Logo" className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-md shadow-emerald-600/20 shrink-0">
                <Cross className="w-5 h-5 rotate-45" />
              </div>
            )}
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white block leading-snug">
                MedLMS Admin
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                Clinical Portal
              </span>
            </div>
          </Link>

          {/* Sidebar Nav Links */}
          <nav aria-label="Admin Navigation" className="space-y-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-emerald-600 dark:text-emerald-400" : ""}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer: Admin Profile Card & Logout */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          {/* Admin Profile Quick Glance */}
          <Link
            href="/admin/settings"
            onClick={() => setMobileOpen(false)}
            className="group flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700/80 transition-all cursor-pointer"
          >
            <div className="relative w-9 h-9 shrink-0 rounded-xl overflow-hidden bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {user?.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={user.fullName || "Admin"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{getInitials(user?.fullName)}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                {user?.fullName || "Administrator"}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Admin Active
                </span>
              </div>
            </div>
            <Settings className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
          </Link>

          {/* Logout Button */}
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all text-left cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
