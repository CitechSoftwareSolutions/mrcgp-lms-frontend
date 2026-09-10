"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Shield,
  Palette,
  Bell,
  Sliders,
  Sparkles,
  CreditCard,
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
  Globe,
  Mail,
  Phone,
  Calendar,
  Building,
  Upload,
  Check,
  RefreshCw,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  fetchAdminProfile,
  updateAdminProfile,
  uploadAdminAvatar,
  removeAdminAvatar,
  changeAdminPassword,
  changeAdminEmail,
  fetchSessionInfo,
  fetchAdminPreferences,
  saveAdminPreferences,
  fetchSystemSettings,
  saveSystemSettings,
  uploadLmsLogo,
  AdminProfileData,
  UserPreferences,
  SystemSettings,
  SessionInfo,
} from "@/lib/admin-settings-api";

type SettingsTab =
  | "profile"
  | "security"
  | "appearance"
  | "notifications"
  | "lms"
  | "branding"
  | "payment";

const ACCENT_COLORS = [
  { id: "emerald", name: "Emerald Green", hex: "#006c49", bgClass: "bg-emerald-600" },
  { id: "sapphire", name: "Royal Sapphire", hex: "#0284c7", bgClass: "bg-sky-600" },
  { id: "violet", name: "Vivid Violet", hex: "#7c3aed", bgClass: "bg-violet-600" },
  { id: "amber", name: "Warm Amber", hex: "#d97706", bgClass: "bg-amber-600" },
  { id: "black", name: "Midnight Black", hex: "#0f172a", bgClass: "bg-slate-900" },
  { id: "cyan", name: "Ocean Cyan", hex: "#0891b2", bgClass: "bg-cyan-600" },
];

export default function AdminSettingsPage() {
  const { user: authUser, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [initialLoading, setInitialLoading] = useState(true);

  // Profile state
  const [profile, setProfile] = useState<AdminProfileData | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Security state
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

  // Sessions state
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);

  // Preferences (Appearance & Notifications)
  const [preferences, setPreferences] = useState<UserPreferences>({
    appearance: {
      theme: "light",
      accentColor: "emerald",
      sidebarPreference: "expanded",
      interfaceDensity: "comfortable",
    },
    notifications: {
      studentRegistration: true,
      newEnrollment: true,
      paymentReceived: true,
      paymentOverdue: true,
      upcomingInstallment: true,
      assignmentSubmission: true,
      examSubmission: true,
      systemAnnouncements: true,
      securityAlerts: true,
    },
  });
  const [savingPreferences, setSavingPreferences] = useState(false);

  // System Settings (LMS, Branding, Payment)
  const [systemSettings, setSystemSettings] = useState<SystemSettings>({
    general: {
      lmsName: "Family Medicine Forum LMS",
      organizationName: "Family Medicine Forum & MRCGP Academy",
      contactEmail: "support@mrcgplms.com",
      contactPhone: "+94 11 234 5678",
      timezone: "Asia/Colombo (GMT+05:30)",
      dateFormat: "DD/MM/YYYY",
      defaultLanguage: "English (UK)",
    },
    branding: {
      logoUrl: null,
      faviconUrl: null,
      portalTitle: "MedLMS Admin Control Suite",
      loginTagline: "Sign in to view your records and study modules",
      primaryAccent: "#006c49",
      footerText: "© 2026 Family Medicine Forum MRCGP LMS. All rights reserved.",
    },
    payment: {
      currencyCode: "LKR",
      currencySymbol: "Rs.",
      installmentReminderDays: 3,
      overdueGraceDays: 7,
      enableOverdueAlerts: true,
      enableReceiptGeneration: true,
      receiptHeader: "Family Medicine Forum - Official Fee Receipt",
      receiptNotes: "Thank you for your payment. Please retain this receipt for your records.",
    },
  });
  const [savingSystem, setSavingSystem] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Notifications / Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  // Load all initial data on mount
  useEffect(() => {
    async function loadData() {
      try {
        setInitialLoading(true);
        const [profileData, prefsData, sysData, sessionData] = await Promise.allSettled([
          fetchAdminProfile(),
          fetchAdminPreferences(),
          fetchSystemSettings(),
          fetchSessionInfo(),
        ]);

        if (profileData.status === "fulfilled") {
          setProfile(profileData.value);
          setFullName(profileData.value.fullName || "");
          setPhone(profileData.value.phone || "");
        }
        if (prefsData.status === "fulfilled") {
          setPreferences(prefsData.value);
          applyThemeMode(prefsData.value.appearance?.theme || "light");
          applyAccentColor(prefsData.value.appearance?.accentColor || "emerald");
          applySidebarState(prefsData.value.appearance?.sidebarPreference || "expanded");
          applyDensityState(prefsData.value.appearance?.interfaceDensity || "comfortable");
        }
        if (sysData.status === "fulfilled") {
          setSystemSettings(sysData.value);
        }
        if (sessionData.status === "fulfilled") {
          setSessionInfo(sessionData.value);
        }
      } catch (err: any) {
        showToast(err.message || "Error loading settings", "error");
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
    } else if (theme === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
    } else {
      const isSystemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (isSystemDark) {
        root.classList.add("dark");
        root.classList.remove("light");
      } else {
        root.classList.remove("dark");
        root.classList.add("light");
      }
    }
  };

  // Accent color application helper
  const applyAccentColor = (accent: string) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem("mrcgp_accent_color", accent);
    } catch (e) {}
    document.documentElement.setAttribute("data-accent", accent);
  };

  // Sidebar state application helper
  const applySidebarState = (sidebar: "expanded" | "collapsed") => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem("mrcgp_sidebar_pref", sidebar);
    } catch (e) {}
    document.documentElement.setAttribute("data-sidebar", sidebar);
  };

  // Interface density application helper
  const applyDensityState = (density: "comfortable" | "compact") => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem("mrcgp_density_pref", density);
    } catch (e) {}
    document.documentElement.setAttribute("data-density", density);
  };

  // Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (!fullName.trim()) {
      setFieldErrors({ fullName: "Full name is required" });
      return;
    }

    try {
      setSavingProfile(true);
      const updated = await updateAdminProfile({ fullName: fullName.trim(), phone: phone.trim() });
      setProfile(updated);
      updateUser({ fullName: updated.fullName, phone: updated.phone });
      showToast("Profile information updated successfully!");
    } catch (err: any) {
      if (err.errors) setFieldErrors(err.errors);
      showToast(err.message || "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  // Avatar Upload
  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("Selected image exceeds maximum allowed limit of 5MB", "error");
      return;
    }

    try {
      setUploadingAvatar(true);
      const res = await uploadAdminAvatar(file);
      setProfile(res.user);
      updateUser({ profileImage: res.profileImage });
      showToast("Profile photo uploaded and saved successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to upload photo", "error");
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Avatar Remove
  const handleAvatarRemove = async () => {
    try {
      setUploadingAvatar(true);
      const updated = await removeAdminAvatar();
      setProfile(updated);
      updateUser({ profileImage: null });
      showToast("Profile photo removed successfully");
    } catch (err: any) {
      showToast(err.message || "Failed to remove photo", "error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Password Change
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!currentPassword) {
      setFieldErrors((prev) => ({ ...prev, currentPassword: "Current password is required" }));
      return;
    }
    if (newPassword.length < 8) {
      setFieldErrors((prev) => ({ ...prev, newPassword: "New password must be at least 8 characters" }));
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldErrors((prev) => ({ ...prev, confirmPassword: "Passwords do not match" }));
      return;
    }

    try {
      setSavingPassword(true);
      const msg = await changeAdminPassword({ currentPassword, newPassword, confirmPassword });
      showToast(msg || "Password updated successfully!");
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
    if (!pw) return { score: 0, label: "Enter password", color: "bg-slate-200" };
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
      const res = await changeAdminEmail({ newEmail: newEmail.trim(), currentPassword: emailPwConfirm });
      setProfile(res.user);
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

  // Appearance & Notification Preferences Save
  const handleSavePreferences = async (updated: Partial<UserPreferences>) => {
    // Optimistically apply to DOM & local state for instant UI reaction
    setPreferences((prev) => ({
      ...prev,
      ...updated,
      appearance: {
        ...prev.appearance,
        ...(updated.appearance || {}),
      },
      notifications: {
        ...prev.notifications,
        ...(updated.notifications || {}),
      },
    }));

    if (updated.appearance?.theme) {
      applyThemeMode(updated.appearance.theme);
    }
    if (updated.appearance?.accentColor) {
      applyAccentColor(updated.appearance.accentColor);
    }
    if (updated.appearance?.sidebarPreference) {
      applySidebarState(updated.appearance.sidebarPreference);
    }
    if (updated.appearance?.interfaceDensity) {
      applyDensityState(updated.appearance.interfaceDensity);
    }

    try {
      setSavingPreferences(true);
      const res = await saveAdminPreferences(updated);
      setPreferences(res);
      if (res.appearance?.theme) applyThemeMode(res.appearance.theme);
      if (res.appearance?.accentColor) applyAccentColor(res.appearance.accentColor);
      if (res.appearance?.sidebarPreference) applySidebarState(res.appearance.sidebarPreference);
      if (res.appearance?.interfaceDensity) applyDensityState(res.appearance.interfaceDensity);
      showToast("Preferences saved successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to save preferences", "error");
    } finally {
      setSavingPreferences(false);
    }
  };

  // System Settings Save
  const handleSaveSystemSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSystem(true);
      const res = await saveSystemSettings(systemSettings);
      setSystemSettings(res);
      showToast("LMS System configuration updated successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to save system settings", "error");
    } finally {
      setSavingSystem(false);
    }
  };

  // Logo Upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingLogo(true);
      const res = await uploadLmsLogo(file);
      setSystemSettings(res.settings);
      showToast("LMS Custom Logo uploaded successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to upload logo", "error");
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return "AD";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const NAV_ITEMS = [
    { id: "profile" as SettingsTab, label: "Profile", icon: User, desc: "Personal info & avatar" },
    { id: "security" as SettingsTab, label: "Security", icon: Shield, desc: "Password & active sessions" },
    { id: "appearance" as SettingsTab, label: "Appearance", icon: Palette, desc: "Theme & visual palette" },
    { id: "notifications" as SettingsTab, label: "Notifications", icon: Bell, desc: "Alerts & event triggers" },
    { id: "lms" as SettingsTab, label: "LMS Settings", icon: Sliders, desc: "Portal rules & timezone" },
    { id: "branding" as SettingsTab, label: "Branding", icon: Sparkles, desc: "Logo & portal identity" },
    { id: "payment" as SettingsTab, label: "Payment Settings", icon: CreditCard, desc: "Currency & reminders" },
  ];

  if (initialLoading) {
    return (
      <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full min-h-screen flex items-center justify-center">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3 shadow-xs">
          <Loader2 className="w-9 h-9 animate-spin mx-auto text-emerald-600" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">Loading Admin Settings...</p>
          <p className="text-xs text-slate-400">Syncing administrator profiles and configurations</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 p-4 md:p-8 lg:p-10 max-w-7xl mx-auto w-full min-h-screen font-sans text-slate-900 dark:text-slate-100">
      {/* Toast Notification Banner */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border text-sm font-semibold animate-in fade-in slide-in-from-bottom-4 duration-300 ${
            toast.type === "success"
              ? "bg-emerald-950 text-emerald-100 border-emerald-800 shadow-emerald-900/20"
              : "bg-rose-950 text-rose-100 border-rose-800 shadow-rose-900/20"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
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
                Admin Settings & Configuration
              </h1>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
              Manage your administrator credentials, portal preferences, notifications, branding, and system rules.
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
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Two-Column Desktop Settings Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Settings Navigation Sidebar */}
        <div className="hidden lg:block lg:col-span-4 sticky top-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-1.5">
            <div className="px-3 py-2.5 mb-1">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                System Control Center
              </p>
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between p-3.5 rounded-2xl text-left transition-all cursor-pointer group ${
                    isActive
                      ? "bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`p-2.5 rounded-xl transition-colors ${
                        isActive
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:text-slate-900 dark:group-hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold leading-tight truncate">{item.label}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  {isActive && <div className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Settings Content Panels */}
        <div className="lg:col-span-8 space-y-6">
          {/* ========================================== */}
          {/* TAB 1: PROFILE SETTINGS */}
          {/* ========================================== */}
          {activeTab === "profile" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Admin Profile</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage your personal administrator identity, contact information, and avatar photo.
                </p>
              </div>

              {/* Profile Photo Section */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row items-center gap-6">
                <div className="relative group shrink-0">
                  <div className="w-24 h-24 rounded-3xl overflow-hidden bg-emerald-600 text-white flex items-center justify-center font-black text-2xl shadow-md border-2 border-white dark:border-slate-800">
                    {uploadingAvatar ? (
                      <Loader2 className="w-8 h-8 animate-spin text-white" />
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
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Upload a high-resolution portrait. JPG, PNG, WEBP, or GIF up to 5MB.
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleAvatarSelect}
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingAvatar}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{profile?.profileImage ? "Change Photo" : "Upload Photo"}</span>
                    </button>

                    {profile?.profileImage && (
                      <button
                        type="button"
                        onClick={handleAvatarRemove}
                        disabled={uploadingAvatar}
                        className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Personal Information Form */}
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Dr. Jane Smith"
                      className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                        fieldErrors.fullName
                          ? "border-rose-400 focus:border-rose-500"
                          : "border-slate-200 dark:border-slate-700 focus:border-emerald-600"
                      }`}
                    />
                    {fieldErrors.fullName && (
                      <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+94 77 123 4567"
                      className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                        fieldErrors.phone
                          ? "border-rose-400 focus:border-rose-500"
                          : "border-slate-200 dark:border-slate-700 focus:border-emerald-600"
                      }`}
                    />
                    {fieldErrors.phone && (
                      <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.phone}</p>
                    )}
                  </div>
                </div>

                {/* Email (Read-only with modal trigger) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Primary Email Address
                    </label>
                    <button
                      type="button"
                      onClick={() => setEmailModalOpen(true)}
                      className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Change Email
                    </button>
                  </div>
                  <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 text-sm font-medium">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span>{profile?.email || "No email assigned"}</span>
                    <span className="ml-auto px-2 py-0.5 text-[10px] font-bold rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                      Verified
                    </span>
                  </div>
                </div>

                {/* Meta details */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Role: <strong className="text-slate-900 dark:text-white">SUPER ADMINISTRATOR</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>
                      Account Created:{" "}
                      <strong className="text-slate-900 dark:text-white">
                        {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "Active"}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{savingProfile ? "Saving..." : "Save Profile Changes"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 2: SECURITY SETTINGS */}
          {/* ========================================== */}
          {activeTab === "security" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Change Password Card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Password & Security</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Keep your account secure by using a strong, unique password.
                  </p>
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Current Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPw ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className={`w-full px-4 py-2.5 pr-10 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                          fieldErrors.currentPassword
                            ? "border-rose-400 focus:border-rose-500"
                            : "border-slate-200 dark:border-slate-700 focus:border-emerald-600"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPw(!showCurrentPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.currentPassword && (
                      <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.currentPassword}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      New Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPw ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className={`w-full px-4 py-2.5 pr-10 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                          fieldErrors.newPassword
                            ? "border-rose-400 focus:border-rose-500"
                            : "border-slate-200 dark:border-slate-700 focus:border-emerald-600"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw(!showNewPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.newPassword && (
                      <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.newPassword}</p>
                    )}

                    {/* Password Strength Indicator */}
                    {newPassword && (
                      <div className="mt-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-500">Strength:</span>
                          <span className="text-slate-700 dark:text-slate-300">{pwStrength.label}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${pwStrength.color} transition-all duration-300`}
                            style={{ width: `${pwStrength.score}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Confirm New Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPw ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className={`w-full px-4 py-2.5 pr-10 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden transition-all ${
                          fieldErrors.confirmPassword
                            ? "border-rose-400 focus:border-rose-500"
                            : "border-slate-200 dark:border-slate-700 focus:border-emerald-600"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPw(!showConfirmPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.confirmPassword && (
                      <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.confirmPassword}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                    <span>{savingPassword ? "Updating Password..." : "Update Password"}</span>
                  </button>
                </form>
              </div>

              {/* Active Sessions & Security Audit */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Active Sessions</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Review devices that currently have active sessions signed in to your administrator account.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-3.5">
                      <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
                        <Laptop className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {sessionInfo?.currentSession.browser} on {sessionInfo?.currentSession.os}
                          </p>
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded-lg bg-emerald-500 text-white">
                            Current Session
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          IP: {sessionInfo?.currentSession.ip} • Colombo, Sri Lanka
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Active Now</span>
                  </div>
                </div>

                {/* 2FA Status Banner */}
                <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 flex items-center gap-4">
                  <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-blue-900 dark:text-blue-200">
                      Two-Factor Authentication (2FA)
                    </p>
                    <p className="text-[11px] text-blue-700 dark:text-blue-300 mt-0.5">
                      {sessionInfo?.twoFactorStatus.message || "2FA enhances your administrator account protection."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 3: APPEARANCE SETTINGS */}
          {/* ========================================== */}
          {activeTab === "appearance" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Appearance & Theme</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Customize the interface theme, accent styling, and navigation layout preferences.
                </p>
              </div>

              {/* Theme Selector */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Interface Theme
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { id: "light", label: "Light Mode", icon: Sun, desc: "Clean crisp light background" },
                    { id: "dark", label: "Dark Mode", icon: Moon, desc: "Sleek low-light contrast" },
                    { id: "system", label: "System Default", icon: Monitor, desc: "Sync with OS theme" },
                  ].map((t) => {
                    const Icon = t.icon;
                    const isSelected = preferences.appearance.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            appearance: {
                              ...preferences.appearance,
                              theme: t.id as any,
                            },
                          })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 ring-2 ring-emerald-600/20"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div
                            className={`p-2 rounded-xl ${
                              isSelected ? "bg-emerald-600 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-500"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{t.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{t.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color Selection */}
              <div className="space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Primary Brand Accent Color
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Select a color palette to immediately re-theme all navigation bars, buttons, badges, and highlights across the entire portal.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {ACCENT_COLORS.map((color) => {
                    const isSelected = preferences.appearance.accentColor === color.id;
                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            appearance: {
                              ...preferences.appearance,
                              accentColor: color.id as any,
                            },
                          })
                        }
                        className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-2.5 ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/40 ring-2 ring-emerald-600/30 shadow-xs scale-[1.02]"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div
                          className="w-8 h-8 rounded-full shadow-sm flex items-center justify-center text-white transition-transform duration-200"
                          style={{ backgroundColor: color.hex }}
                        >
                          {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                        </div>
                        <span
                          className={`text-[11px] leading-tight ${
                            isSelected
                              ? "font-extrabold text-emerald-700 dark:text-emerald-400"
                              : "font-bold text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          {color.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sidebar & Density Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Sidebar Default State
                  </label>
                  <select
                    value={preferences.appearance.sidebarPreference}
                    onChange={(e) =>
                      handleSavePreferences({
                        appearance: {
                          ...preferences.appearance,
                          sidebarPreference: e.target.value as any,
                        },
                      })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold focus:outline-hidden"
                  >
                    <option value="expanded">Always Expanded (Standard)</option>
                    <option value="collapsed">Compact Floating</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Interface Density
                  </label>
                  <select
                    value={preferences.appearance.interfaceDensity}
                    onChange={(e) =>
                      handleSavePreferences({
                        appearance: {
                          ...preferences.appearance,
                          interfaceDensity: e.target.value as any,
                        },
                      })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold focus:outline-hidden"
                  >
                    <option value="comfortable">Comfortable Spacing</option>
                    <option value="compact">Compact Data-Dense</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 4: NOTIFICATIONS SETTINGS */}
          {/* ========================================== */}
          {activeTab === "notifications" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-8 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Notification Preferences</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Configure real-time alerts and trigger criteria for administrator event notifications.
                </p>
              </div>

              {/* Student Activity Notifications */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Student Activity Alerts
                </h3>
                <div className="space-y-3">
                  {[
                    {
                      key: "studentRegistration",
                      title: "New Student Registration",
                      desc: "Receive alerts when a new student profile is registered.",
                    },
                    {
                      key: "newEnrollment",
                      title: "Batch Enrollment Request",
                      desc: "Notify when students enroll or are assigned to batches.",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            notifications: {
                              ...preferences.notifications,
                              [item.key]: !preferences.notifications[item.key as keyof typeof preferences.notifications],
                            },
                          })
                        }
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                          preferences.notifications[item.key as keyof typeof preferences.notifications]
                            ? "bg-emerald-600"
                            : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                            preferences.notifications[item.key as keyof typeof preferences.notifications]
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment & Financial Notifications */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Payment & Financial Alerts
                </h3>
                <div className="space-y-3">
                  {[
                    {
                      key: "paymentReceived",
                      title: "Payment Received",
                      desc: "Instant notice when a student submits or completes a payment.",
                    },
                    {
                      key: "paymentOverdue",
                      title: "Installment Overdue Alert",
                      desc: "Get notified when an installment exceeds its due date grace period.",
                    },
                    {
                      key: "upcomingInstallment",
                      title: "Upcoming Installment Reminders",
                      desc: "Daily digest of upcoming batch installment due dates.",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            notifications: {
                              ...preferences.notifications,
                              [item.key]: !preferences.notifications[item.key as keyof typeof preferences.notifications],
                            },
                          })
                        }
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                          preferences.notifications[item.key as keyof typeof preferences.notifications]
                            ? "bg-emerald-600"
                            : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                            preferences.notifications[item.key as keyof typeof preferences.notifications]
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Academic & System Notices */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Academic & Security Notices
                </h3>
                <div className="space-y-3">
                  {[
                    {
                      key: "assignmentSubmission",
                      title: "Assignment Submissions",
                      desc: "Receive alerts when students upload new assignment submissions.",
                    },
                    {
                      key: "examSubmission",
                      title: "Exam & Quiz Completions",
                      desc: "Alerts when students complete mock exams or quiz assessments.",
                    },
                    {
                      key: "securityAlerts",
                      title: "Critical Security & Audit Alerts",
                      desc: "High-priority notices for password resets and administrator login events.",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSavePreferences({
                            notifications: {
                              ...preferences.notifications,
                              [item.key]: !preferences.notifications[item.key as keyof typeof preferences.notifications],
                            },
                          })
                        }
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                          preferences.notifications[item.key as keyof typeof preferences.notifications]
                            ? "bg-emerald-600"
                            : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                            preferences.notifications[item.key as keyof typeof preferences.notifications]
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 5: LMS GENERAL SETTINGS */}
          {/* ========================================== */}
          {activeTab === "lms" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">LMS General Settings</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  System-wide configuration for academy title, localization, and support contacts.
                </p>
              </div>

              <form onSubmit={handleSaveSystemSettings} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      LMS Portal Title
                    </label>
                    <input
                      type="text"
                      value={systemSettings.general.lmsName}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          general: { ...systemSettings.general, lmsName: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Organization Name
                    </label>
                    <input
                      type="text"
                      value={systemSettings.general.organizationName}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          general: { ...systemSettings.general, organizationName: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Support Contact Email
                    </label>
                    <input
                      type="email"
                      value={systemSettings.general.contactEmail}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          general: { ...systemSettings.general, contactEmail: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Support Hotline Phone
                    </label>
                    <input
                      type="text"
                      value={systemSettings.general.contactPhone}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          general: { ...systemSettings.general, contactPhone: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      System Timezone
                    </label>
                    <select
                      value={systemSettings.general.timezone}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          general: { ...systemSettings.general, timezone: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold focus:outline-hidden"
                    >
                      <option value="Asia/Colombo (GMT+05:30)">Asia/Colombo (GMT+05:30)</option>
                      <option value="Asia/Kolkata (GMT+05:30)">Asia/Kolkata (GMT+05:30)</option>
                      <option value="Europe/London (GMT+00:00)">Europe/London (GMT+00:00)</option>
                      <option value="Asia/Dubai (GMT+04:00)">Asia/Dubai (GMT+04:00)</option>
                      <option value="Asia/Singapore (GMT+08:00)">Asia/Singapore (GMT+08:00)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Date Format
                    </label>
                    <select
                      value={systemSettings.general.dateFormat}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          general: { ...systemSettings.general, dateFormat: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold focus:outline-hidden"
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 10/09/2026)</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 09/10/2026)</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD (ISO standard)</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={savingSystem}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingSystem ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{savingSystem ? "Saving..." : "Save LMS Settings"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 6: BRANDING SETTINGS */}
          {/* ========================================== */}
          {activeTab === "branding" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Branding & Identity</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Customize the official logo, footer credentials, and portal identity.
                </p>
              </div>

              {/* Logo Manager */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row items-center gap-6">
                <div className="w-24 h-24 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-center shadow-xs">
                  {uploadingLogo ? (
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                  ) : systemSettings.branding.logoUrl ? (
                    <img
                      src={systemSettings.branding.logoUrl}
                      alt="LMS Logo"
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <div className="text-center text-slate-400">
                      <Sparkles className="w-6 h-6 mx-auto mb-1 text-emerald-600" />
                      <span className="text-[10px] font-bold">Standard Logo</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Official LMS Logo</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Transparent PNG or SVG recommended. Will appear across Admin, Student, and Lecturer headers.
                  </p>
                  <div className="pt-1">
                    <input
                      type="file"
                      ref={logoInputRef}
                      onChange={handleLogoUpload}
                      accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={uploadingLogo}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{systemSettings.branding.logoUrl ? "Replace Logo" : "Upload Custom Logo"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Branding Text Form */}
              <form onSubmit={handleSaveSystemSettings} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Portal Header Title
                  </label>
                  <input
                    type="text"
                    value={systemSettings.branding.portalTitle}
                    onChange={(e) =>
                      setSystemSettings({
                        ...systemSettings,
                        branding: { ...systemSettings.branding, portalTitle: e.target.value },
                      })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Login Screen Tagline
                  </label>
                  <input
                    type="text"
                    value={systemSettings.branding.loginTagline}
                    onChange={(e) =>
                      setSystemSettings({
                        ...systemSettings,
                        branding: { ...systemSettings.branding, loginTagline: e.target.value },
                      })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Portal Footer Copyright Text
                  </label>
                  <input
                    type="text"
                    value={systemSettings.branding.footerText}
                    onChange={(e) =>
                      setSystemSettings({
                        ...systemSettings,
                        branding: { ...systemSettings.branding, footerText: e.target.value },
                      })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                  />
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={savingSystem}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingSystem ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{savingSystem ? "Saving..." : "Save Branding Settings"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ========================================== */}
          {/* TAB 7: PAYMENT SETTINGS */}
          {/* ========================================== */}
          {activeTab === "payment" && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Payment & Financial Rules</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Configure default currency, automatic installment reminder lead times, and official receipt headers.
                </p>
              </div>

              <form onSubmit={handleSaveSystemSettings} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Primary Currency Code
                    </label>
                    <select
                      value={systemSettings.payment.currencyCode}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          payment: {
                            ...systemSettings.payment,
                            currencyCode: e.target.value,
                            currencySymbol: e.target.value === "LKR" ? "Rs." : e.target.value === "USD" ? "$" : "£",
                          },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold focus:outline-hidden"
                    >
                      <option value="LKR">LKR - Sri Lankan Rupee (Rs.)</option>
                      <option value="USD">USD - US Dollar ($)</option>
                      <option value="GBP">GBP - British Pound (£)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Currency Symbol
                    </label>
                    <input
                      type="text"
                      value={systemSettings.payment.currencySymbol}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          payment: { ...systemSettings.payment, currencySymbol: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Installment Reminder Lead Time (Days)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={systemSettings.payment.installmentReminderDays}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          payment: {
                            ...systemSettings.payment,
                            installmentReminderDays: parseInt(e.target.value, 10) || 3,
                          },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Days before installment due date to trigger reminder notifications.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Overdue Grace Period (Days)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="30"
                      value={systemSettings.payment.overdueGraceDays}
                      onChange={(e) =>
                        setSystemSettings({
                          ...systemSettings,
                          payment: {
                            ...systemSettings.payment,
                            overdueGraceDays: parseInt(e.target.value, 10) || 7,
                          },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Grace days after due date before overdue penalty actions apply.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Official Fee Receipt Header
                  </label>
                  <input
                    type="text"
                    value={systemSettings.payment.receiptHeader}
                    onChange={(e) =>
                      setSystemSettings({
                        ...systemSettings,
                        payment: { ...systemSettings.payment, receiptHeader: e.target.value },
                      })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Receipt Footer Terms & Notes
                  </label>
                  <textarea
                    rows={3}
                    value={systemSettings.payment.receiptNotes}
                    onChange={(e) =>
                      setSystemSettings({
                        ...systemSettings,
                        payment: { ...systemSettings.payment, receiptNotes: e.target.value },
                      })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:border-emerald-600 focus:outline-hidden"
                  />
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={savingSystem}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {savingSystem ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{savingSystem ? "Saving..." : "Save Payment Rules"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* ========================================== */}
      {/* CHANGE EMAIL MODAL */}
      {/* ========================================== */}
      {emailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Change Primary Email</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Enter your new email address and confirm your current administrator password to authorize the change.
              </p>
            </div>

            <form onSubmit={handleEmailChange} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Current Email
                </label>
                <input
                  type="email"
                  disabled
                  value={profile?.email || ""}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-medium cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  New Email Address *
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="admin.new@mrcgplms.com"
                  className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden ${
                    fieldErrors.newEmail
                      ? "border-rose-400 focus:border-rose-500"
                      : "border-slate-200 dark:border-slate-700 focus:border-emerald-600"
                  }`}
                />
                {fieldErrors.newEmail && (
                  <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.newEmail}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirm Current Password *
                </label>
                <input
                  type="password"
                  value={emailPwConfirm}
                  onChange={(e) => setEmailPwConfirm(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden ${
                    fieldErrors.emailPwConfirm
                      ? "border-rose-400 focus:border-rose-500"
                      : "border-slate-200 dark:border-slate-700 focus:border-emerald-600"
                  }`}
                />
                {fieldErrors.emailPwConfirm && (
                  <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.emailPwConfirm}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmailModalOpen(false);
                    setFieldErrors({});
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEmail}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {savingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{savingEmail ? "Verifying..." : "Update Email"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
