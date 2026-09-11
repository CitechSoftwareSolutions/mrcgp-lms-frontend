"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  HelpCircle,
  Award,
  GraduationCap,
  Settings,
  LogOut,
  Menu,
  X,
  Sparkles,
  Layers,
  BarChart3,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

const STUDENT_NAV_ITEMS = [
  { href: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/student/learn", label: "Learn", icon: BookOpen },
  { href: "/student/practice-questions", label: "Practice Questions", icon: GraduationCap },
  { href: "/student/mock-exams", label: "Mock Exams", icon: Layers },
  { href: "/student/quizzes", label: "Quizzes", icon: HelpCircle },
  { href: "/student/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/student/assessments", label: "Assessments", icon: Award },
];

export const StudentSidebar: React.FC = () => {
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

  return (
    <>
      {/* Mobile Hamburger Toggle Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white shadow-md"
          aria-label="Toggle Navigation Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-xs z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Student Sidebar Navigation */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full py-6">
          {/* Header Branding */}
          <div className="px-6 mb-6">
            <Link
              href="/student/practice-questions"
              className="flex items-center gap-3"
              onClick={() => setMobileOpen(false)}
            >
              {logoUrl ? (
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-1 shadow-xs shrink-0">
                  <img src={logoUrl} alt="LMS Logo" className="w-full h-full object-contain" />
                </div>
              ) : (
                <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-md shadow-emerald-600/20 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
              )}
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-snug">
                  MedLMS Student
                </h1>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Clinical Portal
                </p>
              </div>
            </Link>
          </div>

          {/* Navigation Links */}
          <ul className="flex-1 px-3 space-y-1 overflow-y-auto">
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? "text-emerald-700 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/60 border-r-4 border-emerald-600 dark:border-emerald-500 shadow-2xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? "text-emerald-600 dark:text-emerald-400" : ""}`} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Footer Items */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            {user && (
              <Link
                href="/student/settings"
                onClick={() => setMobileOpen(false)}
                className="group flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700/80 transition-all cursor-pointer"
              >
                <div className="relative w-9 h-9 shrink-0 rounded-xl overflow-hidden bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                  {user.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={user.fullName || "Candidate"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>
                      {user.fullName
                        ? user.fullName
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()
                        : "ST"}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {user.fullName || "Candidate Doctor"}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-400 truncate">
                    {user.student?.studentCode || user.email}
                  </p>
                </div>
                <Settings className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => logout()}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all text-left cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-500 dark:text-rose-400" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default StudentSidebar;
