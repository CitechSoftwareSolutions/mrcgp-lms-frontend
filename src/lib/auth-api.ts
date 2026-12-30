export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export interface LoginPayload {
  email: string;
  password?: string;
}

export type StaffRole = "SUPER_ADMIN" | "ADMIN" | "MANAGER";

export interface UserSession {
  userId: number;
  fullName: string;
  email: string;
  phone?: string | null;
  /** The portal this account uses; every staff account uses the ADMIN one */
  role: "ADMIN" | "INSTRUCTOR" | "STUDENT";
  /** Which kind of staff account it is; absent for students */
  staffRole?: StaffRole;
  /** The areas a manager may use, chosen by the super admin */
  staffPermissions?: string[];
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  profileImage?: string | null;
  student?: {
    studentId: number;
    studentCode: string;
    dob?: string;
    address?: string;
  } | null;
}

export interface LoginResponseData {
  user: UserSession;
  accessToken: string;
  refreshToken?: string;
}

/** The API names the exact staff role; the app signs all of them in to the admin portal */
function withStaffRole(data: LoginResponseData): LoginResponseData {
  const role = data.user?.role as string | undefined;
  if (role !== "SUPER_ADMIN" && role !== "ADMIN" && role !== "MANAGER") return data;
  return { ...data, user: { ...data.user, role: "ADMIN", staffRole: role } };
}

export const SESSION_INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes of away timeout

export function getActiveRole(): "ADMIN" | "STUDENT" | "INSTRUCTOR" | null {
  if (typeof window === "undefined") return null;
  const path = window.location.pathname;
  if (path.startsWith("/admin")) return "ADMIN";
  if (path.startsWith("/student")) return "STUDENT";
  if (path.startsWith("/instructor")) return "INSTRUCTOR";
  const tabRole = sessionStorage.getItem("mrcgp_tab_role") as any;
  if (tabRole === "ADMIN" || tabRole === "STUDENT" || tabRole === "INSTRUCTOR") return tabRole;
  return null;
}

let isMediaCurrentlyPlaying = false;
let mediaActiveLastTimestamp = 0;

export const mediaActivity = {
  setPlaying: (playing: boolean) => {
    isMediaCurrentlyPlaying = playing;
    if (playing) {
      mediaActiveLastTimestamp = Date.now();
    }
  },
  recordActivity: () => {
    mediaActiveLastTimestamp = Date.now();
  },
  isPlaying: (): boolean => {
    return isMediaCurrentlyPlaying || Date.now() - mediaActiveLastTimestamp < 30 * 1000;
  },
};

export const authStorage = {
  getAccessToken: (roleOverride?: string | null): string | null => {
    if (typeof window === "undefined") return null;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      const scoped = sessionStorage.getItem(`mrcgp_${role}_access_token`);
      if (scoped) return scoped;
    }
    return sessionStorage.getItem("mrcgp_access_token");
  },
  getRefreshToken: (roleOverride?: string | null): string | null => {
    if (typeof window === "undefined") return null;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      const scoped = sessionStorage.getItem(`mrcgp_${role}_refresh_token`);
      if (scoped) return scoped;
    }
    return sessionStorage.getItem("mrcgp_refresh_token");
  },
  getUser: (roleOverride?: string | null): UserSession | null => {
    if (typeof window === "undefined") return null;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    let str: string | null = null;
    if (role) {
      str = sessionStorage.getItem(`mrcgp_${role}_user`);
    }
    if (!str) {
      str = sessionStorage.getItem("mrcgp_user");
    }
    if (!str) return null;
    try {
      return JSON.parse(str);
    } catch {
      return null;
    }
  },
  getLastActive: (roleOverride?: string | null): number => {
    if (typeof window === "undefined") return 0;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    let str: string | null = null;
    if (role) {
      str = sessionStorage.getItem(`mrcgp_${role}_last_active`);
    }
    if (!str) {
      str = sessionStorage.getItem("mrcgp_last_active");
    }
    if (!str) return 0;
    const val = parseInt(str, 10);
    return isNaN(val) ? 0 : val;
  },
  setLastActive: (roleOverride?: string | null) => {
    if (typeof window === "undefined") return;
    const now = String(Date.now());
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      sessionStorage.setItem(`mrcgp_${role}_last_active`, now);
    }
    sessionStorage.setItem("mrcgp_last_active", now);
  },
  isSessionExpired: (roleOverride?: string | null): boolean => {
    if (typeof window === "undefined") return true;
    const token = authStorage.getAccessToken(roleOverride);
    if (!token) return true;
    // Note: Tab away inactivity is managed by AuthContext visibility listeners
    return false;
  },
  setAuth: (data: LoginResponseData) => {
    if (typeof window === "undefined") return;
    const role = (data.user?.role || "STUDENT").toLowerCase();
    const now = String(Date.now());

    // Record tab role in current sessionStorage
    sessionStorage.setItem("mrcgp_tab_role", data.user?.role || "STUDENT");

    // Strictly tab-scoped storage so entering URLs in new tabs does not leak sessions
    sessionStorage.setItem(`mrcgp_${role}_access_token`, data.accessToken);
    if (data.refreshToken) {
      sessionStorage.setItem(`mrcgp_${role}_refresh_token`, data.refreshToken);
    }
    sessionStorage.setItem(`mrcgp_${role}_user`, JSON.stringify(data.user));
    sessionStorage.setItem(`mrcgp_${role}_last_active`, now);

    // Tab-local fallback
    sessionStorage.setItem("mrcgp_access_token", data.accessToken);
    if (data.refreshToken) {
      sessionStorage.setItem("mrcgp_refresh_token", data.refreshToken);
    }
    sessionStorage.setItem("mrcgp_user", JSON.stringify(data.user));
    sessionStorage.setItem("mrcgp_last_active", now);

    // Clean up any stale localStorage tokens
    try {
      ["admin", "student", "instructor"].forEach((r) => {
        localStorage.removeItem(`mrcgp_${r}_access_token`);
        localStorage.removeItem(`mrcgp_${r}_refresh_token`);
        localStorage.removeItem(`mrcgp_${r}_user`);
        localStorage.removeItem(`mrcgp_${r}_last_active`);
      });
      localStorage.removeItem("mrcgp_access_token");
      localStorage.removeItem("mrcgp_refresh_token");
      localStorage.removeItem("mrcgp_user");
      localStorage.removeItem("mrcgp_last_active");
    } catch {}
  },
  clearAuth: (roleOverride?: string | null) => {
    if (typeof window === "undefined") return;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      sessionStorage.removeItem(`mrcgp_${role}_access_token`);
      sessionStorage.removeItem(`mrcgp_${role}_refresh_token`);
      sessionStorage.removeItem(`mrcgp_${role}_user`);
      sessionStorage.removeItem(`mrcgp_${role}_last_active`);
    } else {
      ["admin", "student", "instructor"].forEach((r) => {
        sessionStorage.removeItem(`mrcgp_${r}_access_token`);
        sessionStorage.removeItem(`mrcgp_${r}_refresh_token`);
        sessionStorage.removeItem(`mrcgp_${r}_user`);
        sessionStorage.removeItem(`mrcgp_${r}_last_active`);
      });
    }

    sessionStorage.removeItem("mrcgp_tab_role");
    sessionStorage.removeItem("mrcgp_access_token");
    sessionStorage.removeItem("mrcgp_refresh_token");
    sessionStorage.removeItem("mrcgp_user");
    sessionStorage.removeItem("mrcgp_last_active");

    try {
      ["admin", "student", "instructor"].forEach((r) => {
        localStorage.removeItem(`mrcgp_${r}_access_token`);
        localStorage.removeItem(`mrcgp_${r}_refresh_token`);
        localStorage.removeItem(`mrcgp_${r}_user`);
        localStorage.removeItem(`mrcgp_${r}_last_active`);
      });
      localStorage.removeItem("mrcgp_access_token");
      localStorage.removeItem("mrcgp_refresh_token");
      localStorage.removeItem("mrcgp_user");
      localStorage.removeItem("mrcgp_last_active");
    } catch {}
  },
  clearTabSession: (roleOverride?: string | null) => {
    if (typeof window === "undefined") return;
    const role = (roleOverride || getActiveRole())?.toLowerCase();
    if (role) {
      sessionStorage.removeItem(`mrcgp_${role}_access_token`);
      sessionStorage.removeItem(`mrcgp_${role}_refresh_token`);
      sessionStorage.removeItem(`mrcgp_${role}_user`);
      sessionStorage.removeItem(`mrcgp_${role}_last_active`);
    } else {
      ["admin", "student", "instructor"].forEach((r) => {
        sessionStorage.removeItem(`mrcgp_${r}_access_token`);
        sessionStorage.removeItem(`mrcgp_${r}_refresh_token`);
        sessionStorage.removeItem(`mrcgp_${r}_user`);
        sessionStorage.removeItem(`mrcgp_${r}_last_active`);
      });
    }

    sessionStorage.removeItem("mrcgp_tab_role");
    sessionStorage.removeItem("mrcgp_access_token");
    sessionStorage.removeItem("mrcgp_refresh_token");
    sessionStorage.removeItem("mrcgp_user");
    sessionStorage.removeItem("mrcgp_last_active");
  },
};

/**
 * Real-time check via BroadcastChannel to query if a role is already open in another tab
 */
export function checkActiveRoleInBrowser(targetRole: "ADMIN" | "STUDENT"): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
      resolve(false);
      return;
    }

    const channel = new BroadcastChannel("mrcgp_session_hub");
    let isRoleActive = false;
    const currentTabId = sessionStorage.getItem("mrcgp_tab_instance_id") || "";

    const onMessage = (event: MessageEvent) => {
      if (
        event.data?.type === "PONG_ACTIVE_TAB" &&
        event.data?.tabId !== currentTabId &&
        event.data?.role === targetRole
      ) {
        isRoleActive = true;
      }
    };

    channel.addEventListener("message", onMessage);
    channel.postMessage({ type: "PING_ACTIVE_TABS", tabId: currentTabId });

    setTimeout(() => {
      channel.removeEventListener("message", onMessage);
      channel.close();
      resolve(isRoleActive);
    }, 120);
  });
}

/** Null when staff reset this password: a code was emailed, and a new password must be set with it */
export async function loginUser(payload: LoginPayload): Promise<LoginResponseData | null> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Invalid credentials");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  if (json.data?.passwordChangeRequired) return null;
  const data = withStaffRole(json.data);
  authStorage.setAuth(data);
  return data;
}

export async function firstTimePasswordResetApi(payload: {
  email: string;
  currentPassword: string;
  newPassword: string;
  /** The emailed code, when staff reset the password */
  otp?: string;
}): Promise<LoginResponseData> {
  const res = await fetch(`${API_BASE}/auth/first-time-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to update password");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  const data = withStaffRole(json.data);
  authStorage.setAuth(data);
  return data;
}

export async function forgotPasswordApi(email: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to process password reset request");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  return json;
}

export async function verifyOtpApi(payload: {
  email: string;
  otp: string;
}): Promise<{ success: boolean; message: string; resetToken: string }> {
  const res = await fetch(`${API_BASE}/auth/verify-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Invalid or expired verification code");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  return json;
}

export async function resetPasswordApi(payload: {
  token: string;
  newPassword: string;
}): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    const error: any = new Error(json.message || "Failed to reset password");
    error.errors = json.errors;
    error.status = res.status;
    throw error;
  }

  return json;
}

let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(roleOverride?: string | null): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = authStorage.getRefreshToken(roleOverride);
      if (!refreshToken) return null;

      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      const json = await res.json();
      if (!res.ok || json.success === false || !json.data?.accessToken) {
        if (json.message && json.message.toLowerCase().includes("another browser")) {
          authStorage.clearAuth(roleOverride);
          if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
            window.location.href = "/login?reason=concurrent_browser";
          }
        }
        return null;
      }

      authStorage.setAuth(withStaffRole(json.data));
      return json.data.accessToken as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function checkSessionApi(roleOverride?: string | null): Promise<{ active: boolean; reason?: string }> {
  const token = authStorage.getAccessToken(roleOverride);
  if (!token) {
    return { active: false, reason: "no_token" };
  }
  try {
    const res = await fetch(`${API_BASE}/auth/session-check`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const json = await res.json();
    if (res.ok && json.success && json.data) {
      return json.data;
    }
    if (res.status === 401) {
      return { active: false, reason: "invalid_or_expired" };
    }
    return { active: false, reason: json.message || "unknown" };
  } catch {
    // Network offline resilience
    return { active: true, reason: "network_error" };
  }
}

// Waits between retries while the API reports its database unreachable (503).
// A sleeping Neon database or a dropped connection recovers within seconds,
// and the API refuses queries for ~15s after one, so the waits cover that.
const OUTAGE_RETRY_DELAYS_MS = [2000, 5000, 10000];

/**
 * fetch, retried while the API answers 503 (database briefly unreachable).
 * Only reads are retried: repeating a write could apply it twice.
 */
async function fetchRetryingOutage(url: string, init: RequestInit): Promise<Response> {
  const method = (init.method || "GET").toUpperCase();
  let response = await fetch(url, init);
  if (method !== "GET" && method !== "HEAD") return response;

  for (const delay of OUTAGE_RETRY_DELAYS_MS) {
    if (response.status !== 503) break;
    await new Promise((resolve) => setTimeout(resolve, delay));
    response = await fetch(url, init);
  }
  return response;
}

export async function authFetch(url: string, options: RequestInit = {}, roleOverride?: string | null): Promise<Response> {
  // Update last active on request
  authStorage.setLastActive(roleOverride);

  let token = authStorage.getAccessToken(roleOverride);

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response = await fetchRetryingOutage(url, { ...options, headers });

  // If 401 Unauthorized, automatically attempt refresh token renewal
  if (response.status === 401) {
    const newToken = await refreshAccessToken(roleOverride);
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      response = await fetch(url, { ...options, headers });
    } else {
      authStorage.clearAuth(roleOverride);
      if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
        window.location.href = "/login?reason=session_expired";
      }
    }
  }

  return response;
}

export async function logoutUser(roleOverride?: string | null): Promise<void> {
  try {
    const token = authStorage.getAccessToken(roleOverride);
    if (token) {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  } catch {
    // Ignore network errors on logout
  } finally {
    authStorage.clearAuth(roleOverride);
  }
}

export interface PublicBrandingData {
  logoUrl: string | null;
  portalTitle: string;
  loginTagline: string;
  lmsName: string;
  primaryAccent: string;
}

export async function fetchPublicBrandingApi(): Promise<PublicBrandingData> {
  try {
    const res = await fetch(`${API_BASE}/auth/branding`);
    const json = await res.json();
    if (json.success && json.data) {
      if (typeof window !== "undefined") {
        if (json.data.logoUrl) {
          localStorage.setItem("mrcgp_lms_logo", json.data.logoUrl);
        } else {
          localStorage.removeItem("mrcgp_lms_logo");
        }
      }
      return json.data;
    }
  } catch (e) {
    console.warn("Could not fetch branding details:", e);
  }
  return {
    logoUrl: typeof window !== "undefined" ? localStorage.getItem("mrcgp_lms_logo") : null,
    portalTitle: "MRCGP Fast Track LMS",
    loginTagline: "Family Medicine Forum",
    lmsName: "Family Medicine Forum LMS",
    primaryAccent: "emerald",
  };
}

