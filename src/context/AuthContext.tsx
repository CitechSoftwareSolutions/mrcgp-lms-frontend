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
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Hydrate auth session on mount
  useEffect(() => {
    try {
      const storedUser = authStorage.getUser();
      const token = authStorage.getAccessToken();

      if (storedUser && token) {
        setUser(storedUser);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(
    async (credentials: LoginPayload): Promise<UserSession> => {
      setIsLoading(true);
      try {
        const data = await loginUser(credentials);
        setUser(data.user);

        // Smart RBAC Redirection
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

  const value = {
    user,
    role: (user?.role as "ADMIN" | "STUDENT") || null,
    isAuthenticated: !!user && !!authStorage.getAccessToken(),
    isLoading,
    login,
    firstTimeLogin,
    logout,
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
