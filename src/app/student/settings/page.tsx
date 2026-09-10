"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Shield,
  Palette,
  Bell,
  Sliders,
  Globe,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Camera,
  Trash2,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Laptop,
  BookOpen,
  Check,
  RefreshCw,
  Sun,
  Moon,
  Monitor,
  ChevronDown,
  Search,
  Clock,
  Download,
  ShieldCheck,
  Sparkles,
  LayoutGrid,
  List,
  PlayCircle,
  Eye as EyeIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  fetchStudentProfile,
  updateStudentProfile,
  uploadStudentAvatar,
  removeStudentAvatar,
  changeStudentPassword,
  changeStudentEmail,
  fetchStudentSessionInfo,
  fetchStudentPreferences,
  saveStudentPreferences,
  exportStudentDataApi,
  StudentProfileData,
  StudentPreferences,
  StudentSessionInfo,
} from "@/lib/student-settings-api";
import { setStoredDateFormat, setStoredTimezone, formatDate } from "@/lib/date-utils";

type StudentSettingsTab =
  | "profile"
  | "security"
  | "appearance"
  | "dateTime"
  | "notifications"
  | "learning"
  | "privacy";

const ACCENT_COLORS = [
  { id: "emerald", name: "Emerald Green", hex: "#006c49", bgClass: "bg-emerald-600" },
  { id: "teal", name: "Pacific Teal", hex: "#0d9488", bgClass: "bg-teal-600" },
  { id: "sapphire", name: "Royal Sapphire", hex: "#0284c7", bgClass: "bg-sky-600" },
  { id: "violet", name: "Vivid Violet", hex: "#7c3aed", bgClass: "bg-violet-600" },
  { id: "amber", name: "Warm Amber", hex: "#d97706", bgClass: "bg-amber-600" },
  { id: "black", name: "Midnight Black", hex: "#0f172a", bgClass: "bg-slate-900" },
];

const DATE_FORMATS = [
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY (e.g. 10/09/2026)", example: "10/09/2026" },
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY (e.g. 09/10/2026)", example: "09/10/2026" },
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD (e.g. 2026-09-10)", example: "2026-09-10" },
  { value: "D MMMM YYYY", label: "D MMMM YYYY (e.g. 10 September 2026)", example: "10 September 2026" },
  { value: "MMM D, YYYY", label: "MMM D, YYYY (e.g. Sep 10, 2026)", example: "Sep 10, 2026" },
  { value: "DD.MM.YYYY", label: "DD.MM.YYYY (e.g. 10.09.2026)", example: "10.09.2026" },
  { value: "YYYY/MM/DD", label: "YYYY/MM/DD (e.g. 2026/09/10)", example: "2026/09/10" },
];

const GLOBAL_TIMEZONES = [
  // South Asia
  { value: "Asia/Colombo (GMT+05:30)", label: "Asia/Colombo (Sri Lanka Standard Time, SLST)", offset: "GMT+05:30", region: "Asia" },
  { value: "Asia/Kolkata (GMT+05:30)", label: "Asia/Kolkata (India Standard Time, IST)", offset: "GMT+05:30", region: "Asia" },
  { value: "Asia/Karachi (GMT+05:00)", label: "Asia/Karachi (Pakistan Standard Time, PKT)", offset: "GMT+05:00", region: "Asia" },
  { value: "Asia/Dhaka (GMT+06:00)", label: "Asia/Dhaka (Bangladesh Standard Time, BST)", offset: "GMT+06:00", region: "Asia" },
  { value: "Asia/Kathmandu (GMT+05:45)", label: "Asia/Kathmandu (Nepal Time, NPT)", offset: "GMT+05:45", region: "Asia" },

  // Middle East
  { value: "Asia/Dubai (GMT+04:00)", label: "Asia/Dubai (United Arab Emirates, GST)", offset: "GMT+04:00", region: "Middle East" },
  { value: "Asia/Riyadh (GMT+03:00)", label: "Asia/Riyadh (Saudi Arabia, AST)", offset: "GMT+03:00", region: "Middle East" },
  { value: "Asia/Qatar (GMT+03:00)", label: "Asia/Qatar (Qatar, AST)", offset: "GMT+03:00", region: "Middle East" },
  { value: "Asia/Kuwait (GMT+03:00)", label: "Asia/Kuwait (Kuwait, AST)", offset: "GMT+03:00", region: "Middle East" },
  { value: "Asia/Muscat (GMT+04:00)", label: "Asia/Muscat (Oman, GST)", offset: "GMT+04:00", region: "Middle East" },

  // Europe & UK
  { value: "Europe/London (GMT+00:00)", label: "Europe/London (Greenwich Mean Time / BST)", offset: "GMT+00:00", region: "Europe" },
  { value: "Europe/Dublin (GMT+00:00)", label: "Europe/Dublin (Irish Standard Time, IST)", offset: "GMT+00:00", region: "Europe" },
  { value: "Europe/Paris (GMT+01:00)", label: "Europe/Paris (Central European Time, CET)", offset: "GMT+01:00", region: "Europe" },
  { value: "Europe/Berlin (GMT+01:00)", label: "Europe/Berlin (Germany, CET/CEST)", offset: "GMT+01:00", region: "Europe" },

  // East & Southeast Asia
  { value: "Asia/Singapore (GMT+08:00)", label: "Asia/Singapore (Singapore Time, SGT)", offset: "GMT+08:00", region: "Asia" },
  { value: "Asia/Kuala_Lumpur (GMT+08:00)", label: "Asia/Kuala_Lumpur (Malaysia Time, MYT)", offset: "GMT+08:00", region: "Asia" },
  { value: "Asia/Hong_Kong (GMT+08:00)", label: "Asia/Hong_Kong (Hong Kong, HKT)", offset: "GMT+08:00", region: "Asia" },
  { value: "Asia/Tokyo (GMT+09:00)", label: "Asia/Tokyo (Japan Standard Time, JST)", offset: "GMT+09:00", region: "Asia" },
  { value: "Asia/Bangkok (GMT+07:00)", label: "Asia/Bangkok (Thailand, ICT)", offset: "GMT+07:00", region: "Asia" },

  // Australia & Americas
  { value: "Australia/Sydney (GMT+10:00)", label: "Australia/Sydney (Eastern Time, AEST/AEDT)", offset: "GMT+10:00", region: "Pacific" },
  { value: "Australia/Melbourne (GMT+10:00)", label: "Australia/Melbourne (Victoria, AEST)", offset: "GMT+10:00", region: "Pacific" },
  { value: "America/New_York (GMT-05:00)", label: "America/New_York (US Eastern Time, EST/EDT)", offset: "GMT-05:00", region: "Americas" },
  { value: "America/Chicago (GMT-06:00)", label: "America/Chicago (US Central Time, CST/CDT)", offset: "GMT-06:00", region: "Americas" },
  { value: "America/Los_Angeles (GMT-08:00)", label: "America/Los_Angeles (US Pacific Time, PST/PDT)", offset: "GMT-08:00", region: "Americas" },
  { value: "America/Toronto (GMT-05:00)", label: "America/Toronto (Canada Eastern, EST)", offset: "GMT-05:00", region: "Americas" },
];

export default function StudentSettingsPage() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState<StudentSettingsTab>("profile");
  const [initialLoading, setInitialLoading] = useState(true);

  // Profile Form State
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Security Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Email Change Modal State
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailPwConfirm, setEmailPwConfirm] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);

  // Sessions State
  const [sessionInfo, setSessionInfo] = useState<StudentSessionInfo | null>(null);

  // Preferences State
  const [preferences, setPreferences] = useState<StudentPreferences>({
    appearance: {
      theme: "system",
      accentColor: "emerald",
      sidebarPreference: "expanded",
    },
    dateTime: {
      timezone: "Asia/Colombo (GMT+05:30)",
      timeFormat: "12-hour",
      dateFormat: "DD/MM/YYYY",
    },
    notifications: {
      assignments: { newAssignment: true, deadlineReminder: true, resultPublished: true },
      exams: { upcomingExam: true, examReminder: true, resultAvailable: true },
      courses: { newMaterial: true, announcements: true, liveSessionUpdates: true },
      payments: { installmentReminder: true, paymentOverdue: true, paymentConfirmation: true },
      channels: { inApp: true, email: true },
    },
    learning: {
      defaultCourseView: "grid",
      resumeBehavior: "resume_last",
      autoplayNext: true,
      autoMarkComplete: true,
    },
    privacy: {
      profileVisibility: "course_members",
    },
  });
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [exportingData, setExportingData] = useState(false);

  // Dropdown states for Date & Time
  const [timezoneDropdownOpen, setTimezoneDropdownOpen] = useState(false);
  const [timezoneSearch, setTimezoneSearch] = useState("");
  const [timezoneRegionFilter, setTimezoneRegionFilter] = useState("All");
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const timezoneRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);

  // Notifications / Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (timezoneRef.current && !timezoneRef.current.contains(e.target as Node)) {
        setTimezoneDropdownOpen(false);
      }
      if (dateRef.current && !dateRef.current.contains(e.target as Node)) {
        setDateDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Initial load
  useEffect(() => {
    async function loadData() {
      try {
        setInitialLoading(true);
        const [profileRes, prefsRes, sessionRes] = await Promise.allSettled([
          fetchStudentProfile(),
          fetchStudentPreferences(),
          fetchStudentSessionInfo(),
        ]);

        if (profileRes.status === "fulfilled") {
          const p = profileRes.value;
          setProfile(p);
          setFullName(p.fullName || "");
          setPhone(p.phone || "");
          setDob(p.student?.dob ? new Date(p.student.dob).toISOString().split("T")[0] : "");
          setAddress(p.student?.address || "");
          setGuardianName(p.student?.guardianName || "");
          setGuardianPhone(p.student?.guardianPhone || "");
        }

        if (prefsRes.status === "fulfilled") {
          const pr = prefsRes.value;
          setPreferences(pr);
          if (pr.appearance?.theme) applyThemeMode(pr.appearance.theme);
          if (pr.appearance?.accentColor) applyAccentColor(pr.appearance.accentColor);
          if (pr.dateTime?.dateFormat) setStoredDateFormat(pr.dateTime.dateFormat);
          if (pr.dateTime?.timezone) setStoredTimezone(pr.dateTime.timezone);
        }

        if (sessionRes.status === "fulfilled") {
          setSessionInfo(sessionRes.value);
        }
      } catch (err: any) {
        showToast(err.message || "Failed to load settings", "error");
      } finally {
        setInitialLoading(false);
      }
    }
    loadData();
  }, []);

  // Theme application helper
  const applyThemeMode = (theme: "light" | "dark" | "system") => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem("mrcgp_theme_mode", theme);
    } catch (e) {}
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
      root.style.colorScheme = "dark";
    } else if (theme === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
      root.style.colorScheme = "light";
    } else {
      const isSystemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (isSystemDark) {
        root.classList.add("dark");
        root.classList.remove("light");
        root.style.colorScheme = "dark";
      } else {
        root.classList.remove("dark");
        root.classList.add("light");
        root.style.colorScheme = "light";
      }
    }
  };

  // Accent color helper
  const applyAccentColor = (accentId: string) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem("mrcgp_accent_color", accentId);
      window.dispatchEvent(new Event("mrcgp_accent_updated"));
    } catch (e) {}
    document.documentElement.setAttribute("data-accent", accentId);
  };

  // Save Personal Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!fullName.trim() || fullName.trim().length < 2) {
      setFieldErrors({ fullName: "Full name must be at least 2 characters long" });
      return;
    }

    try {
      setSavingProfile(true);
      const updated = await updateStudentProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        dob: dob || null,
        address: address.trim() || null,
        guardianName: guardianName.trim() || null,
        guardianPhone: guardianPhone.trim() || null,
      });

      setProfile(updated);
      updateUser({ fullName: updated.fullName, phone: updated.phone || undefined });
      showToast("Profile information updated successfully!");
    } catch (err: any) {
      if (err.errors) setFieldErrors(err.errors);
      showToast(err.message || "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  // Avatar Upload
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("Photo exceeds the 5MB size limit", "error");
      return;
    }

    try {
      setUploadingAvatar(true);
      const res = await uploadStudentAvatar(file);
      setProfile((prev) => (prev ? { ...prev, profileImage: res.profileImage } : null));
      updateUser({ profileImage: res.profileImage });
      showToast("Profile photo uploaded successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to upload photo", "error");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  // Avatar Remove
  const handleRemoveAvatar = async () => {
    try {
      setUploadingAvatar(true);
      await removeStudentAvatar();
      setProfile((prev) => (prev ? { ...prev, profileImage: null } : null));
      updateUser({ profileImage: undefined });
      showToast("Profile photo removed successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to remove photo", "error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Change Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!currentPassword) {
      setFieldErrors({ currentPassword: "Enter your current password" });
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setFieldErrors({ newPassword: "New password must be at least 8 characters long" });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldErrors({ confirmPassword: "Password confirmation does not match" });
      return;
    }

    try {
      setSavingPassword(true);
      const res = await changeStudentPassword({ currentPassword, newPassword });
      showToast(res.message || "Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      if (err.errors) setFieldErrors(err.errors);
      showToast(err.message || "Failed to change password", "error");
    } finally {
      setSavingPassword(false);
    }
  };

  // Password strength calculator
  const getPasswordStrength = (pw: string) => {
    if (!pw) return { score: 0, label: "Empty", color: "bg-slate-200" };
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    if (score <= 1) return { score: 25, label: "Weak", color: "bg-rose-500" };
    if (score === 2) return { score: 50, label: "Fair", color: "bg-amber-500" };
    if (score === 3) return { score: 75, label: "Good", color: "bg-blue-500" };
    return { score: 100, label: "Strong", color: "bg-emerald-500" };
  };
  const pwStrength = getPasswordStrength(newPassword);

  // Email Change
  const handleEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!newEmail.trim()) {
      setFieldErrors({ newEmail: "New email is required" });
      return;
    }
    if (!emailPwConfirm) {
      setFieldErrors({ emailPwConfirm: "Password confirmation is required" });
      return;
    }

    try {
      setSavingEmail(true);
      const res = await changeStudentEmail({ newEmail: newEmail.trim(), currentPassword: emailPwConfirm });
      setProfile((prev) => (prev ? { ...prev, email: res.user.email } : null));
      updateUser({ email: res.user.email });
      showToast("Email address updated successfully!");
      setEmailModalOpen(false);
      setNewEmail("");
      setEmailPwConfirm("");
    } catch (err: any) {
      if (err.errors) setFieldErrors(err.errors);
      showToast(err.message || "Failed to change email", "error");
    } finally {
      setSavingEmail(false);
    }
  };

  // Save Preferences (Appearance, Date/Time, Notifications, Learning, Privacy)
  const handleSavePreferences = async (updated: Partial<StudentPreferences>) => {
    const nextPrefs: StudentPreferences = {
      ...preferences,
      ...updated,
      appearance: { ...preferences.appearance, ...(updated.appearance || {}) },
      dateTime: { ...preferences.dateTime, ...(updated.dateTime || {}) },
      notifications: { ...preferences.notifications, ...(updated.notifications || {}) },
      learning: { ...preferences.learning, ...(updated.learning || {}) },
      privacy: { ...preferences.privacy, ...(updated.privacy || {}) },
    };

    setPreferences(nextPrefs);

    if (updated.appearance?.theme) {
      applyThemeMode(updated.appearance.theme);
    }
    if (updated.appearance?.accentColor) {
      applyAccentColor(updated.appearance.accentColor);
    }
    if (updated.dateTime?.dateFormat) {
      setStoredDateFormat(updated.dateTime.dateFormat);
    }
    if (updated.dateTime?.timezone) {
      setStoredTimezone(updated.dateTime.timezone);
    }

    try {
      setSavingPreferences(true);
      const res = await saveStudentPreferences(nextPrefs);
      setPreferences(res);
      showToast("Preferences saved successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to save preferences", "error");
    } finally {
      setSavingPreferences(false);
    }
  };

  // Data Export Handler
  const handleExportData = async () => {
    try {
      setExportingData(true);
      const data = await exportStudentDataApi();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mrcgp-student-data-${profile?.student?.studentCode || "export"}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Student data export downloaded successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to export student data", "error");
    } finally {
      setExportingData(false);
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return "ST";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const NAV_ITEMS = [
    { id: "profile" as StudentSettingsTab, label: "Personal Profile", icon: User, desc: "Name, contact & avatar" },
    { id: "security" as StudentSettingsTab, label: "Security & Login", icon: Shield, desc: "Password & active sessions" },
    { id: "appearance" as StudentSettingsTab, label: "Appearance", icon: Palette, desc: "Theme & visual palette" },
    { id: "dateTime" as StudentSettingsTab, label: "Date & Time", icon: Globe, desc: "Timezone & format preferences" },
    { id: "notifications" as StudentSettingsTab, label: "Notifications", icon: Bell, desc: "Study & payment alerts" },
    { id: "learning" as StudentSettingsTab, label: "Learning Preferences", icon: BookOpen, desc: "Course layout & resume" },
    { id: "privacy" as StudentSettingsTab, label: "Privacy & Data", icon: ShieldCheck, desc: "Visibility & data download" },
  ];

  if (initialLoading) {
    return (
      <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full min-h-screen flex items-center justify-center">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3 shadow-xs">
          <Loader2 className="w-9 h-9 animate-spin mx-auto text-emerald-600" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">Loading Student Settings...</p>
          <p className="text-xs text-slate-400">Syncing your personal profile and learning preferences</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full min-h-screen font-sans space-y-8">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 p-4 rounded-2xl border shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 ${
            toast.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100"
              : "bg-rose-50 dark:bg-rose-950 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-100"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          )}
          <span className="text-xs font-bold">{toast.message}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="p-2.5 bg-emerald-600 text-white rounded-2xl shadow-md shadow-emerald-600/20">
                <Sliders className="w-5 h-5" />
              </div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                Student Settings & Preferences
              </h1>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
              Manage your personal account, security credentials, appearance, notifications, and learning experience.
            </p>
          </div>
        </div>
      </div>

      {/* Mobile Horizontal Navigation Tabs */}
      <div className="lg:hidden mb-6 overflow-x-auto pb-2 scrollbar-none flex gap-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                isActive
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Grid: Left Nav + Right Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Vertical Navigation (Desktop) */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 space-y-2">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-3 shadow-xs space-y-1 sticky top-6">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3.5 p-3 rounded-2xl text-left transition-all cursor-pointer ${
                    isActive
                      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/80 font-bold shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl shrink-0 transition-colors ${
                      isActive
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate leading-snug">{item.label}</p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 font-normal truncate mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Settings Content Panels */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {/* ========================================== */}
          {/* TAB 1: PERSONAL PROFILE */}
          {/* ========================================== */}
          {activeTab === "profile" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Personal Profile</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage your personal information, contact numbers, and profile photo.
                </p>
              </div>

              {/* Profile Photo Manager */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row items-center gap-6">
                <div className="relative">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden bg-emerald-600 text-white flex items-center justify-center font-black text-2xl shadow-md shadow-emerald-600/20 border-2 border-white dark:border-slate-800 shrink-0">
                    {uploadingAvatar ? (
                      <Loader2 className="w-7 h-7 animate-spin text-white" />
                    ) : profile?.profileImage ? (
                      <img
                        src={profile.profileImage}
                        alt={profile.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(profile?.fullName)}</span>
                    )}
                  </div>
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Profile Photo</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Upload a clear portrait. Supports JPG, PNG, WEBP up to 5MB.
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
                    <input
                      type="file"
                      ref={avatarInputRef}
                      onChange={handleAvatarUpload}
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={uploadingAvatar}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{profile?.profileImage ? "Change Photo" : "Upload Photo"}</span>
                    </button>
                    {profile?.profileImage && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        disabled={uploadingAvatar}
                        className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Personal Details Form */}
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Dr. John Doe"
                      className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                        fieldErrors.fullName
                          ? "border-rose-400 bg-rose-50/20"
                          : "border-slate-200 dark:border-slate-700 focus:border-emerald-600"
                      }`}
                    />
                    {fieldErrors.fullName && (
                      <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Phone Number
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+94 77 123 4567"
                        className="w-full px-4 py-2.5 pl-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                      />
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Date of Birth
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-4 py-2.5 pl-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                      />
                      <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Address
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type="email"
                          disabled
                          value={profile?.email || ""}
                          className="w-full px-4 py-2.5 pl-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-500 text-sm font-medium cursor-not-allowed"
                        />
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      </div>
                      <button
                        type="button"
                        onClick={() => setEmailModalOpen(true)}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all cursor-pointer whitespace-nowrap"
                      >
                        Change
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Residential Address
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 123 Health Ave, Colombo 07, Sri Lanka"
                      className="w-full px-4 py-2.5 pl-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Read-Only Account Details Card */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block font-semibold text-[11px]">Student Code</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                      {profile?.student?.studentCode || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[11px]">Account Status</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {profile?.status || "ACTIVE"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[11px]">Enrolled Courses</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {profile?.student?.enrollments?.length || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[11px]">Member Since</span>
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      {profile?.createdAt ? formatDate(profile.createdAt) : "Active"}
                    </span>
                  </div>
                </div>

                {/* Submit button */}
                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{savingProfile ? "Saving..." : "Save Changes"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 2: SECURITY & LOGIN */}
          {/* ========================================== */}
          {activeTab === "security" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Security & Credentials</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Update your personal login password and view your active login sessions.
                </p>
              </div>

              {/* Password Change Form */}
              <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Current Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPw ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw(!showCurrentPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.currentPassword && (
                    <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.currentPassword}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    New Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPw ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Strength Bar */}
                  {newPassword && (
                    <div className="mt-2 space-y-1">
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${pwStrength.color}`}
                          style={{ width: `${pwStrength.score}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium flex justify-between">
                        <span>Password Strength:</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{pwStrength.label}</span>
                      </p>
                    </div>
                  )}

                  {fieldErrors.newPassword && (
                    <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.newPassword}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm New Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.confirmPassword}</p>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                    <span>{savingPassword ? "Updating Password..." : "Update Password"}</span>
                  </button>
                </div>
              </form>

              {/* Active Sessions */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Sessions & Devices</h3>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                      <Laptop className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {sessionInfo?.currentSession.device || "Current Desktop Device"} • {sessionInfo?.currentSession.browser || "Web Browser"}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        IP: {sessionInfo?.currentSession.ip || "127.0.0.1"} • Active Now
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Current Session
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 3: APPEARANCE */}
          {/* ========================================== */}
          {activeTab === "appearance" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Appearance & Theme</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Customize the interface theme mode and personal accent color palette.
                </p>
              </div>

              {/* Theme Mode Cards */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Interface Theme
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { id: "light", label: "Light Mode", icon: Sun, desc: "Clean white & soft slate" },
                    { id: "dark", label: "Dark Mode", icon: Moon, desc: "Sleek deep obsidian" },
                    { id: "system", label: "System Default", icon: Monitor, desc: "Syncs with your device" },
                  ].map((theme) => {
                    const Icon = theme.icon;
                    const isSelected = (preferences.appearance?.theme || "system") === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            appearance: { ...preferences.appearance, theme: theme.id as any },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/40 ring-2 ring-emerald-600/30"
                            : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className={`p-2 rounded-xl ${isSelected ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{theme.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{theme.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color Palette */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Brand Accent Color
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {ACCENT_COLORS.map((color) => {
                    const isSelected = (preferences.appearance?.accentColor || "emerald") === color.id;
                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            appearance: { ...preferences.appearance, accentColor: color.id },
                          })
                        }
                        className={`p-3 rounded-2xl border flex items-center gap-3 transition-all cursor-pointer ${
                          isSelected
                            ? "border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 shadow-xs"
                            : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full ${color.bgClass} shadow-xs flex items-center justify-center`}>
                          {isSelected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                        </div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sidebar State Preference */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Sidebar Default State
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { id: "expanded", label: "Expanded Sidebar", desc: "Always show icons and full labels" },
                    { id: "collapsed", label: "Compact Sidebar", desc: "Compact icon navigation" },
                  ].map((sidebar) => {
                    const isSelected = (preferences.appearance?.sidebarPreference || "expanded") === sidebar.id;
                    return (
                      <button
                        key={sidebar.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            appearance: { ...preferences.appearance, sidebarPreference: sidebar.id as any },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/40"
                            : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{sidebar.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{sidebar.desc}</p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 4: DATE & TIME */}
          {/* ========================================== */}
          {activeTab === "dateTime" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Date & Time Format</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Configure your preferred timezone and formatting for exam schedules, class materials, and notifications.
                </p>
              </div>

              {/* Timezone Selector */}
              <div className="space-y-2 relative" ref={timezoneRef}>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Student Timezone (World Standard)
                </label>
                <button
                  type="button"
                  onClick={() => setTimezoneDropdownOpen(!timezoneDropdownOpen)}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-left flex items-center justify-between transition-all hover:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {preferences.dateTime?.timezone || "Asia/Colombo (GMT+05:30)"}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                {timezoneDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-3 space-y-2 max-h-72 flex flex-col">
                    {/* Search Input */}
                    <div className="relative">
                      <input
                        type="text"
                        value={timezoneSearch}
                        onChange={(e) => setTimezoneSearch(e.target.value)}
                        placeholder="Search country, city, or timezone..."
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600"
                        autoFocus
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    </div>

                    {/* Region Filter Pills */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                      {["All", "Asia", "Middle East", "Europe", "Americas", "Pacific"].map((reg) => (
                        <button
                          key={reg}
                          type="button"
                          onClick={() => setTimezoneRegionFilter(reg)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                            timezoneRegionFilter === reg
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                          }`}
                        >
                          {reg}
                        </button>
                      ))}
                    </div>

                    {/* Timezone Options List */}
                    <div className="overflow-y-auto flex-1 space-y-1 pr-1">
                      {GLOBAL_TIMEZONES.filter((tz) => {
                        const matchesSearch = tz.label.toLowerCase().includes(timezoneSearch.toLowerCase()) || tz.value.toLowerCase().includes(timezoneSearch.toLowerCase());
                        const matchesRegion = timezoneRegionFilter === "All" || tz.region === timezoneRegionFilter;
                        return matchesSearch && matchesRegion;
                      }).map((tz) => {
                        const isSelected = (preferences.dateTime?.timezone || "Asia/Colombo (GMT+05:30)") === tz.value;
                        return (
                          <button
                            key={tz.value}
                            type="button"
                            onClick={() => {
                              handleSavePreferences({
                                dateTime: { ...preferences.dateTime, timezone: tz.value },
                              });
                              setTimezoneDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between cursor-pointer transition-colors ${
                              isSelected
                                ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 font-bold"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            <span className="truncate">{tz.label}</span>
                            <span className="text-[10px] font-mono text-slate-400 ml-2 shrink-0">{tz.offset}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Time Format */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Time Format
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { id: "12-hour", label: "12-Hour Format", example: "10:30 AM / 04:15 PM" },
                    { id: "24-hour", label: "24-Hour Military Format", example: "10:30 / 16:15" },
                  ].map((fmt) => {
                    const isSelected = (preferences.dateTime?.timeFormat || "12-hour") === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            dateTime: { ...preferences.dateTime, timeFormat: fmt.id as any },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/40"
                            : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{fmt.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{fmt.example}</p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date Format Selector */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800 relative" ref={dateRef}>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Date Display Format
                </label>
                <button
                  type="button"
                  onClick={() => setDateDropdownOpen(!dateDropdownOpen)}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-left flex items-center justify-between transition-all hover:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {preferences.dateTime?.dateFormat || "DD/MM/YYYY"} (Preview: {formatDate(new Date(), preferences.dateTime?.dateFormat || "DD/MM/YYYY")})
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                {dateDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2 space-y-1">
                    {DATE_FORMATS.map((df) => {
                      const isSelected = (preferences.dateTime?.dateFormat || "DD/MM/YYYY") === df.value;
                      return (
                        <button
                          key={df.value}
                          type="button"
                          onClick={() => {
                            handleSavePreferences({
                              dateTime: { ...preferences.dateTime, dateFormat: df.value },
                            });
                            setDateDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl text-left text-xs flex items-center justify-between cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 font-bold"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <span className="font-mono">{df.value}</span>
                          <span className="text-slate-400 text-[11px] font-sans">
                            {formatDate(new Date(), df.value)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 5: NOTIFICATIONS */}
          {/* ========================================== */}
          {activeTab === "notifications" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Notification Preferences</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Choose which alerts and reminder notices you receive across assignments, exams, and courses.
                </p>
              </div>

              {/* Notification Categories */}
              <div className="space-y-6">
                {/* Assignments & Quizzes */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Assignments & Quizzes
                  </h3>
                  <div className="space-y-2">
                    {[
                      { key: "newAssignment", label: "New Assignment Published", desc: "When a new coursework or task is posted for your batch" },
                      { key: "deadlineReminder", label: "Deadline Reminders", desc: "Urgent alerts 24 hours before assignment submission deadlines" },
                      { key: "resultPublished", label: "Assignment Marks & Feedback", desc: "When tutor marks and comments are published for your submission" },
                    ].map((item) => {
                      const enabled = (preferences.notifications?.assignments as any)?.[item.key] ?? true;
                      return (
                        <div
                          key={item.key}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleSavePreferences({
                                notifications: {
                                  ...preferences.notifications,
                                  assignments: {
                                    ...preferences.notifications?.assignments,
                                    [item.key]: !enabled,
                                  },
                                },
                              })
                            }
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                              enabled ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full bg-white block absolute top-1 transition-transform ${
                                enabled ? "left-6" : "left-1"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Exams & Mocks */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Exams & Mock Tests
                  </h3>
                  <div className="space-y-2">
                    {[
                      { key: "upcomingExam", label: "Upcoming Mock Exam Schedules", desc: "Announcements of new scheduled practice exams and live mocks" },
                      { key: "examReminder", label: "Exam Starting Reminders", desc: "Alert 15 minutes before an exam window begins" },
                      { key: "resultAvailable", label: "Exam Scores & Performance Breakdowns", desc: "Instant notifications when exam results and analytics are released" },
                    ].map((item) => {
                      const enabled = (preferences.notifications?.exams as any)?.[item.key] ?? true;
                      return (
                        <div
                          key={item.key}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleSavePreferences({
                                notifications: {
                                  ...preferences.notifications,
                                  exams: {
                                    ...preferences.notifications?.exams,
                                    [item.key]: !enabled,
                                  },
                                },
                              })
                            }
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                              enabled ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full bg-white block absolute top-1 transition-transform ${
                                enabled ? "left-6" : "left-1"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Course Announcements & Payments */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Course Announcements & Fee Reminders
                  </h3>
                  <div className="space-y-2">
                    {[
                      { key: "newMaterial", label: "New Lecture Recordings & Study Notes", desc: "When new material or videos are uploaded to your enrolled modules" },
                      { key: "installmentReminder", label: "Tuition Installment Due Reminders", desc: "Reminder notices before upcoming fee installment dates" },
                    ].map((item) => {
                      const enabled =
                        item.key === "newMaterial"
                          ? preferences.notifications?.courses?.newMaterial ?? true
                          : preferences.notifications?.payments?.installmentReminder ?? true;
                      return (
                        <div
                          key={item.key}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (item.key === "newMaterial") {
                                handleSavePreferences({
                                  notifications: {
                                    ...preferences.notifications,
                                    courses: {
                                      ...preferences.notifications?.courses,
                                      newMaterial: !enabled,
                                    },
                                  },
                                });
                              } else {
                                handleSavePreferences({
                                  notifications: {
                                    ...preferences.notifications,
                                    payments: {
                                      ...preferences.notifications?.payments,
                                      installmentReminder: !enabled,
                                    },
                                  },
                                });
                              }
                            }}
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                              enabled ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full bg-white block absolute top-1 transition-transform ${
                                enabled ? "left-6" : "left-1"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 6: LEARNING PREFERENCES */}
          {/* ========================================== */}
          {activeTab === "learning" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Learning Preferences</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Customize your video lecture playback behavior and default module display.
                </p>
              </div>

              {/* Course View Mode */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Default Course & Module Layout
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { id: "grid", label: "Grid Card View", icon: LayoutGrid, desc: "Visual modular cards with progress meters" },
                    { id: "list", label: "Structured List View", icon: List, desc: "Compact linear breakdown of lectures" },
                  ].map((layout) => {
                    const Icon = layout.icon;
                    const isSelected = (preferences.learning?.defaultCourseView || "grid") === layout.id;
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            learning: { ...preferences.learning, defaultCourseView: layout.id as any },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/40"
                            : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl ${isSelected ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{layout.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{layout.desc}</p>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Video Playback Resume Behavior */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Video & Material Playback
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { id: "resume_last", label: "Resume from Last Timestamp", desc: "Automatically jump to where you left off in video lectures" },
                    { id: "start_beginning", label: "Always Start from Beginning", desc: "Start video recordings from 0:00 every time" },
                  ].map((behavior) => {
                    const isSelected = (preferences.learning?.resumeBehavior || "resume_last") === behavior.id;
                    return (
                      <button
                        key={behavior.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            learning: { ...preferences.learning, resumeBehavior: behavior.id as any },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/40"
                            : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{behavior.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{behavior.desc}</p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Autoplay & Complete Toggles */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Autoplay Next Lecture Material</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Automatically load the next study video when current video completes
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleSavePreferences({
                        learning: {
                          ...preferences.learning,
                          autoplayNext: !(preferences.learning?.autoplayNext ?? true),
                        },
                      })
                    }
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                      (preferences.learning?.autoplayNext ?? true) ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white block absolute top-1 transition-transform ${
                        (preferences.learning?.autoplayNext ?? true) ? "left-6" : "left-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 7: PRIVACY & DATA */}
          {/* ========================================== */}
          {activeTab === "privacy" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Privacy & Personal Data</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage profile visibility and export your personal learning records.
                </p>
              </div>

              {/* Profile Visibility */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Profile Visibility
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { id: "course_members", label: "Visible to Batch Mates", desc: "Tutors and batch peers can view your candidate name" },
                    { id: "private", label: "Private Profile", desc: "Only instructors and system administrators can view your profile" },
                  ].map((vis) => {
                    const isSelected = (preferences.privacy?.profileVisibility || "course_members") === vis.id;
                    return (
                      <button
                        key={vis.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            privacy: { ...preferences.privacy, profileVisibility: vis.id as any },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/40"
                            : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{vis.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{vis.desc}</p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Download My Data Section */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">Download My Learning Data</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Download a secure JSON copy of your personal learning history, exam scores, and enrollment records.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportData}
                  disabled={exportingData}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer shrink-0 disabled:opacity-60"
                >
                  {exportingData ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{exportingData ? "Preparing Export..." : "Download My Data"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change Email Modal */}
      {emailModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Change Email Address</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Enter your new email address and confirm your current password.
              </p>
            </div>

            <form onSubmit={handleEmailChange} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  New Email Address *
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="doctor@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                />
                {fieldErrors.newEmail && (
                  <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.newEmail}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Current Password *
                </label>
                <input
                  type="password"
                  value={emailPwConfirm}
                  onChange={(e) => setEmailPwConfirm(e.target.value)}
                  placeholder="Confirm current password"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                />
                {fieldErrors.emailPwConfirm && (
                  <p className="text-[11px] text-rose-600 font-bold mt-1">{fieldErrors.emailPwConfirm}</p>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmailModalOpen(false);
                    setNewEmail("");
                    setEmailPwConfirm("");
                    setFieldErrors({});
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEmail}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {savingEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>{savingEmail ? "Updating..." : "Update Email"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
