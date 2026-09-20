"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { authStorage, loginUser, logoutUser, firstTimePasswordResetApi, UserSession, LoginPayload } from "@/lib/auth-api";

interface AuthContextType {
  user: UserSession | null;
  role: "ADMIN" | "STUDENT" | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginPayload) => Promise<UserSession>;
  firstTimeLogin: (payload: { email: string; currentPassword: string; newPassword: string }) => Promise<UserSession>;
  logout: () => Promise<void>;
  updateUser: (updatedFields: Partial<UserSession>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Hydrate auth session on mount & check session expiration
  useEffect(() => {
    try {
      if (authStorage.isSessionExpired()) {
        authStorage.clearAuth();
        setUser(null);
      } else {
        const storedUser = authStorage.getUser();
        const token = authStorage.getAccessToken();

        if (storedUser && token) {
          setUser(storedUser);
          authStorage.setLastActive();
        } else {
          setUser(null);
        }
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Global Inactivity Session Tracker & Auto-Logout Interval
  useEffect(() => {
    if (!user) return;

    let lastRecorded = Date.now();
    const handleActivity = () => {
      const now = Date.now();
      // Throttle updating localStorage to once every 15 seconds
      if (now - lastRecorded > 15 * 1000) {
        lastRecorded = now;
        authStorage.setLastActive();
      }
    };

    const events = ["mousedown", "keydown", "touchstart", "scroll", "mousemove"];
    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));

    // Periodic check every 10 seconds for session timeout
    const interval = setInterval(() => {
      if (authStorage.isSessionExpired()) {
        authStorage.clearAuth();
        setUser(null);
        if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
          router.push("/login?reason=session_expired");
        }
      }
    }, 10 * 1000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      clearInterval(interval);
    };
  }, [user, router]);

  const login = useCallback(
    async (credentials: LoginPayload): Promise<UserSession> => {
      setIsLoading(true);
      try {
        const data = await loginUser(credentials);
        setUser(data.user);

        // Smart RBAC Redirection
        if (data.user.role === "ADMIN") {
          router.push("/admin/dashboard");
        } else {
          router.push("/student/dashboard");
        }

        return data.user;
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  const firstTimeLogin = useCallback(
    async (payload: { email: string; currentPassword: string; newPassword: string }): Promise<UserSession> => {
      setIsLoading(true);
      try {
        const data = await firstTimePasswordResetApi(payload);
        setUser(data.user);

        if (data.user.role === "ADMIN") {
          router.push("/admin/courses");
        } else {
          router.push("/student/learn");
        }

        return data.user;
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await logoutUser();
      setUser(null);
      router.push("/login");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  const updateUser = useCallback((updatedFields: Partial<UserSession>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updatedFields };
      if (typeof window !== "undefined") {
        localStorage.setItem("mrcgp_user", JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  const value = {
    user,
    role: (user?.role as "ADMIN" | "STUDENT") || null,
    isAuthenticated: !!user && !!authStorage.getAccessToken() && !authStorage.isSessionExpired(),
    isLoading,
    login,
    firstTimeLogin,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
