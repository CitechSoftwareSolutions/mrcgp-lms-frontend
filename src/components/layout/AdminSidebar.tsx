"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV_SECTIONS, NavItem } from "../../config/adminNavigation";
import { GraduationCapIcon, ChevronRightIcon, LogOutIcon } from "../ui/Icons";
import { useAuth } from "@/context/AuthContext";

interface AdminSidebarProps {
  mobileMenuOpen: boolean;
  onCloseMobileMenu: () => void;
}

export function AdminSidebar({ mobileMenuOpen, onCloseMobileMenu }: AdminSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  // Close mobile drawer on Escape key press
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && mobileMenuOpen) {
        onCloseMobileMenu();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen, onCloseMobileMenu]);

  function isItemActive(itemHref: string): boolean {
    if (pathname === itemHref) return true;
    if (itemHref !== "/admin" && pathname.startsWith(itemHref + "/")) return true;
    return false;
  }

  function renderNavItem(item: NavItem, isMobile = false) {
    const isActive = isItemActive(item.href);
    const Icon = item.icon;

    if (!item.isImplemented) {
      return (
        <div
          key={item.label}
          role="link"
          aria-disabled="true"
          title={`${item.label} module is upcoming`}
          className={`flex items-center justify-between px-3 py-2.5 rounded-lg font-medium text-slate-400 cursor-not-allowed select-none transition-colors ${
            isMobile ? "text-sm" : "text-xs"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Icon className={`w-4 h-4 text-slate-300 ${isMobile ? "w-4.5 h-4.5" : ""}`} />
            <span>{item.label}</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-slate-100 text-slate-400">
            {item.badge || "Upcoming"}
          </span>
        </div>
      );
    }

    return (
      <Link
        key={item.label}
        href={item.href}
        onClick={() => {
          if (isMobile) onCloseMobileMenu();
        }}
        className={`flex items-center justify-between px-3 py-2.5 rounded-lg font-medium transition-all ${
          isMobile ? "text-sm" : "text-xs"
        } ${
          isActive
            ? `bg-emerald-50 text-emerald-900 font-semibold shadow-2xs border-l-3 border-emerald-700 ${
                isMobile ? "" : "rounded-l-none"
              }`
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <Icon
            className={`w-4 h-4 ${isMobile ? "w-4.5 h-4.5" : ""} ${
              isActive ? "text-emerald-700" : "text-slate-400"
            }`}
          />
          <span>{item.label}</span>
        </div>
        {item.badge && (
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
              isActive ? "bg-emerald-200/70 text-emerald-900" : "bg-slate-100 text-slate-500"
            }`}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  }

  return (
    <>
      {/* Desktop Sidebar - Left-docked, sticky, full height below header */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-white border-r border-slate-200/90 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
        <nav className="p-4 space-y-4 flex-1">
          {ADMIN_NAV_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {section.title}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => renderNavItem(item, false))}
              </div>
            </div>
          ))}
        </nav>

        {/* Desktop Sidebar Footer with Admin Profile & Sign Out */}
        <div className="p-3 border-t border-slate-100 space-y-2">
          <Link
            href="/admin/settings"
            className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 transition-colors group"
          >
            {user?.profileImage ? (
              <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 shadow-xs shrink-0">
                <img
                  src={user.profileImage}
                  alt={user.fullName || "Admin"}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center border border-emerald-200 shrink-0">
                {user?.fullName ? user.fullName.charAt(0).toUpperCase() : "A"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-800 group-hover:text-emerald-800 truncate">
                {user?.fullName || "Administrator"}
              </p>
              <p className="text-[10px] text-slate-400 truncate">{user?.email || "admin@mrcgplms.com"}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors text-left cursor-pointer"
          >
            <LogOutIcon className="w-4 h-4 text-slate-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobileMenu}
          />
          <div className="relative w-72 bg-white h-full shadow-2xl flex flex-col p-4 z-10 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                {user?.profileImage ? (
                  <div className="w-7 h-7 rounded-lg overflow-hidden border border-slate-200 shadow-xs shrink-0">
                    <img
                      src={user.profileImage}
                      alt={user.fullName || "Admin"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded bg-emerald-700 flex items-center justify-center text-white">
                    <GraduationCapIcon className="w-4 h-4" />
                  </div>
                )}
                <span className="font-bold text-sm text-slate-900">MRCGP Fast Track LMS</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobileMenu}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close navigation"
              >
                <ChevronRightIcon className="w-5 h-5" />
              </button>
            </div>

            <nav className="space-y-4 flex-1">
              {ADMIN_NAV_SECTIONS.map((section) => (
                <div key={section.title} className="space-y-1">
                  <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {section.title}
                  </div>
                  <div className="space-y-0.5">
                    {section.items.map((item) => renderNavItem(item, true))}
                  </div>
                </div>
              ))}
            </nav>

            {/* Mobile Drawer Footer with Profile & Sign Out */}
            <div className="pt-4 border-t border-slate-100 mt-4 space-y-2">
              <Link
                href="/admin/settings"
                onClick={onCloseMobileMenu}
                className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/60"
              >
                {user?.profileImage ? (
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 shadow-xs shrink-0">
                    <img
                      src={user.profileImage}
                      alt={user.fullName || "Admin"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                    {user?.fullName ? user.fullName.charAt(0).toUpperCase() : "A"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {user?.fullName || "Administrator"}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">{user?.email || "admin@mrcgplms.com"}</p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => {
                  onCloseMobileMenu();
                  logout();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors text-left cursor-pointer"
              >
                <LogOutIcon className="w-4.5 h-4.5 text-slate-400" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
