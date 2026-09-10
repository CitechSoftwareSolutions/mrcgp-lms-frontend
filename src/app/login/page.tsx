"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, firstTimeLogin } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // First-time login state
  const [isFirstTimeMode, setIsFirstTimeMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mrcgp_lms_logo");
      if (saved) setLogoUrl(saved);
    } catch (e) {}
  }, []);

  // Handle URL credentials autofill
  useEffect(() => {
    const urlEmail = searchParams.get("email");
    const urlPassword = searchParams.get("initial") || searchParams.get("password");

    if (urlEmail) {
      setEmail(urlEmail.trim());
    }
    if (urlPassword) {
      setPassword(urlPassword);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setFieldErrors({});

    // Step 1: In Initial Login View
    if (!isFirstTimeMode) {
      if (!email.trim()) {
        setFieldErrors((prev) => ({ ...prev, email: "A valid email address is required" }));
        return;
      }
      if (!password) {
        setFieldErrors((prev) => ({ ...prev, password: "Password is required" }));
        return;
      }

      // If user came via onboarding link (initial query param), transition to First-Time Password Change step
      const hasInitialParam = Boolean(searchParams.get("initial"));
      if (hasInitialParam) {
        setIsFirstTimeMode(true);
        return;
      }

      // Regular Login
      try {
        setLoading(true);
        await login({ email: email.trim(), password });
      } catch (err: any) {
        if (err.errors) {
          setFieldErrors(err.errors);
        } else {
          setErrorMessage(err.message || "Invalid email or password. Please try again.");
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    // Step 2: First-Time Password Change Submission
    const errors: Record<string, string> = {};
    if (!newPassword) {
      errors.newPassword = "New password is required";
    } else if (newPassword.length < 8) {
      errors.newPassword = "Password must be at least 8 characters long";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Confirm password is required";
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      setLoading(true);
      await firstTimeLogin({
        email: email.trim(),
        currentPassword: password,
        newPassword,
      });
      // firstTimeLogin automatically redirects to /student/learn
    } catch (err: any) {
      if (err.errors) {
        setFieldErrors(err.errors);
      } else {
        setErrorMessage(err.message || "Failed to set new password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-root min-h-screen relative overflow-hidden font-sans text-[#122A22] flex items-center justify-center px-4">
      {/* Import Fraunces and Inter fonts */}
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600;700&display=swap");

        .login-root {
          background: radial-gradient(circle at 50% 22%, #ffffff 0%, #ffffff 45%, #f6fcf9 100%);
        }

        .ambient-orb {
          background: #ffffff;
          border: 1.5px solid #dcf3e8;
          box-shadow: 0 10px 26px -12px rgba(14, 159, 110, 0.22);
        }

        .field-input {
          background-color: #fafdfb;
          border: 1.5px solid #e7eeea;
          transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
        }
        .field-input:focus {
          outline: none;
          background-color: #ffffff;
          border-color: #0e9f6e;
          box-shadow: 0 0 0 4px rgba(14, 159, 110, 0.12);
        }

        .entrance {
          animation: cardIn 700ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes cardIn {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes floatOrbTop {
          0%,
          100% {
            transform: translate(-50%, 0);
          }
          50% {
            transform: translate(-50%, -9px);
          }
        }
        @keyframes floatOrbLeft {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-11px);
          }
        }
        @keyframes floatOrbRight {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(9px);
          }
        }

        .animate-float-top {
          animation: floatOrbTop 6s ease-in-out infinite;
        }
        .animate-float-left {
          animation: floatOrbLeft 7s ease-in-out infinite;
        }
        .animate-float-right {
          animation: floatOrbRight 6.5s ease-in-out infinite 0.6s;
        }

        .font-fraunces {
          font-family: "Fraunces", Georgia, serif;
        }
      `}</style>

      {/* Ambient floating marker - Top Heart */}
      <div className="ambient-orb absolute top-6 sm:top-8 left-1/2 -translate-x-1/2 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center z-0 animate-float-top">
        <svg
          className="w-7 h-7 sm:w-8 sm:h-8 text-[#0B4D3C]"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
        >
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          <path d="M12 9v4l2-2 1.5 2" />
        </svg>
      </div>

      {/* Ambient floating marker - Left */}
      <div className="ambient-orb absolute top-[30%] left-[5%] md:left-[10%] lg:left-[14%] w-20 h-20 sm:w-24 sm:h-24 rounded-full items-center justify-center z-0 animate-float-left hidden sm:flex">
        <svg
          className="w-10 h-10 sm:w-11 sm:h-11 text-[#0B4D3C]"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
        >
          <path d="m8 8 3-3M16 16l3-3M12 10.5l2-2M10 13.5l2-2M9 5a8.7 8.7 0 0 0 6 6 8.7 8.7 0 0 1 4 4.5M5 9a8.7 8.7 0 0 1 4.5 4 8.7 8.7 0 0 0 6 6M5 19l3-3M16 8l3-3" />
        </svg>
      </div>

      {/* Ambient floating marker - Right */}
      <div className="ambient-orb absolute top-[36%] right-[5%] md:right-[10%] lg:right-[14%] w-20 h-20 sm:w-24 sm:h-24 rounded-full items-center justify-center z-0 animate-float-right hidden sm:flex">
        <svg
          className="w-10 h-10 sm:w-11 sm:h-11 text-[#0B4D3C]"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
        >
          <path d="M4.8 2.5v5.5a7.2 7.2 0 0 0 14.4 0V2.5" />
          <path d="M2.5 2.5h4.5M17 2.5h4.5" />
          <path d="M12 15.2v2.3a4.5 4.5 0 0 0 9 0v-1" />
          <circle cx="21" cy="16.5" fill="currentColor" r="1.5" />
        </svg>
      </div>

      {/* Login Card */}
      <main className="entrance w-full max-w-[400px] bg-white rounded-[24px] shadow-[0_24px_60px_-20px_rgba(14,159,110,0.16),0_6px_18px_-6px_rgba(15,23,20,0.06)] border border-slate-100 px-7 py-8 sm:py-9 relative z-10">
        {/* Site Emblem Logo */}
        <div className="flex flex-col items-center justify-center mb-4">
          {logoUrl ? (
            <div className="w-16 h-16 relative flex items-center justify-center rounded-2xl p-1.5 bg-slate-50 border border-slate-100 shadow-xs">
              <img src={logoUrl} alt="LMS Logo" className="w-full h-full object-contain" />
            </div>
          ) : (
            <div className="w-16 h-16 relative flex items-center justify-center">
              <svg
                viewBox="30 20 340 300"
                className="w-full h-full drop-shadow-sm"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Green Heart Contour */}
                <path
                  d="M200,85 C165,20 70,25 55,110 C40,195 160,265 200,295 C240,265 360,195 345,110 C330,25 235,20 200,85 Z"
                  fill="none"
                  stroke="#4EA72E"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Central Figures in Blue */}
                <g fill="#005A9E">
                  {/* Center Main Figure */}
                  <circle cx="200" cy="118" r="26" />
                  <path d="M162,180 C162,153 178,147 200,147 C222,147 238,153 238,180 L238,266 L200,290 L162,266 Z" />

                  {/* Left Figure */}
                  <circle cx="146" cy="160" r="17" />
                  <path d="M124,200 C124,185 133,179 146,179 C159,179 161,185 161,200 L161,242 L137,250 L124,236 Z" />

                  {/* Right Figure */}
                  <circle cx="254" cy="160" r="17" />
                  <path d="M239,200 C239,185 241,179 254,179 C267,179 276,185 276,200 L276,236 L263,250 L239,242 Z" />
                </g>
              </svg>
            </div>
          )}
        </div>

        {/* Dynamic Header */}
        {!isFirstTimeMode ? (
          <>
            <h1 className="font-fraunces text-[26px] sm:text-[28px] font-medium text-[#122A22] text-center tracking-tight">
              Welcome back
            </h1>
            <p className="text-center text-[13px] text-slate-500 mt-1.5 mb-6">
              Sign in to view your records and study modules
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center gap-1.5 mb-1 text-[#0E9F6E] bg-emerald-50 w-fit mx-auto px-3 py-1 rounded-full text-xs font-semibold">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>First-time Setup</span>
            </div>
            <h1 className="font-fraunces text-[24px] sm:text-[26px] font-medium text-[#122A22] text-center tracking-tight">
              Create New Password
            </h1>
            <p className="text-center text-[13px] text-slate-500 mt-1.5 mb-6">
              Please choose a secure personal password for your learning account
            </p>
          </>
        )}

        {/* Session Expired Notice */}
        {searchParams.get("reason") === "session_expired" && !errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 14 16 14" />
            </svg>
            <span>Your session has expired due to 15 minutes of inactivity. Please sign in again.</span>
          </div>
        )}

        {/* Global Error Banner */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <svg className="w-4 h-4 text-rose-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {!isFirstTimeMode ? (
            /* STEP 1: Email & Password Fields */
            <>
              {/* Email Field */}
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5" htmlFor="email">
                  Email
                </label>
                <div className="relative">
                  <input
                    className={`field-input w-full text-slate-800 text-sm rounded-xl py-2.5 pl-3.5 pr-9 ${
                      fieldErrors.email ? "border-rose-300 bg-rose-50/40" : ""
                    }`}
                    id="email"
                    name="email"
                    type="email"
                    placeholder="yourname@domain.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <svg
                    className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                {fieldErrors.email && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{fieldErrors.email}</p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <input
                    className={`field-input w-full text-slate-800 text-sm rounded-xl py-2.5 pl-3.5 pr-9 ${
                      fieldErrors.password ? "border-rose-300 bg-rose-50/40" : ""
                    }`}
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{fieldErrors.password}</p>
                )}
              </div>

              <div className="flex justify-end">
                <a
                  className="text-[13px] font-medium text-[#0E9F6E] hover:text-[#0B4D3C] transition-colors"
                  href="/forgot-password"
                >
                  Forgot password?
                </a>
              </div>

              <button
                className="w-full bg-[#0E9F6E] hover:bg-[#0B4D3C] active:scale-[0.99] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 mt-1 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : null}
                <span>{loading ? "Signing in..." : "Sign in"}</span>
              </button>
            </>
          ) : (
            /* STEP 2: New Password & Confirm Password Fields */
            <>
              <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl mb-3">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Account</p>
                <p className="text-xs font-semibold text-slate-800 truncate mt-0.5">{email}</p>
              </div>

              {/* New Password Field */}
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5" htmlFor="newPassword">
                  New Password
                </label>
                <div className="relative">
                  <input
                    className={`field-input w-full text-slate-800 text-sm rounded-xl py-2.5 pl-3.5 pr-9 ${
                      fieldErrors.newPassword ? "border-rose-300 bg-rose-50/40" : ""
                    }`}
                    id="newPassword"
                    name="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    aria-label="Toggle new password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                </div>
                {fieldErrors.newPassword && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{fieldErrors.newPassword}</p>
                )}
              </div>

              {/* Confirm Password Field */}
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5" htmlFor="confirmPassword">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    className={`field-input w-full text-slate-800 text-sm rounded-xl py-2.5 pl-3.5 pr-9 ${
                      fieldErrors.confirmPassword ? "border-rose-300 bg-rose-50/40" : ""
                    }`}
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    aria-label="Toggle confirm password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                        <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              <div className="pt-2">
                <button
                  className="w-full bg-[#0E9F6E] hover:bg-[#0B4D3C] active:scale-[0.99] text-white text-sm font-semibold py-3 px-4 rounded-xl shadow-[0_10px_24px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : null}
                  <span>{loading ? "Saving & Entering..." : "Set Password & Continue"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsFirstTimeMode(false)}
                  className="w-full text-center text-xs text-slate-500 hover:text-slate-800 font-medium mt-3 transition-colors"
                >
                  ← Back to Login
                </button>
              </div>
            </>
          )}
        </form>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f6fcf9]">
          <div className="w-8 h-8 border-3 border-[#006c49] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
