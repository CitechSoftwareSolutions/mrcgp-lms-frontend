export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export interface LoginPayload {
  email: string;
  password?: string;
}

export interface UserSession {
  userId: number;
  fullName: string;
  email: string;
  phone?: string | null;
  role: "ADMIN" | "INSTRUCTOR" | "STUDENT";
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

export const authStorage = {
  getAccessToken: (): string | null => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("mrcgp_access_token");
  },
  getRefreshToken: (): string | null => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("mrcgp_refresh_token");
  },
  getUser: (): UserSession | null => {
    if (typeof window === "undefined") return null;
    const str = localStorage.getItem("mrcgp_user");
    if (!str) return null;
    try {
      return JSON.parse(str);
    } catch {
      return null;
    }
  },
  setAuth: (data: LoginResponseData) => {
    if (typeof window === "undefined") return;
    localStorage.setItem("mrcgp_access_token", data.accessToken);
    if (data.refreshToken) {
      localStorage.setItem("mrcgp_refresh_token", data.refreshToken);
    }
    localStorage.setItem("mrcgp_user", JSON.stringify(data.user));
  },
  clearAuth: () => {
    if (typeof window === "undefined") return;
    localStorage.removeItem("mrcgp_access_token");
    localStorage.removeItem("mrcgp_refresh_token");
    localStorage.removeItem("mrcgp_user");
  },
};

export async function loginUser(payload: LoginPayload): Promise<LoginResponseData> {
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

  authStorage.setAuth(json.data);
  return json.data;
}

export async function firstTimePasswordResetApi(payload: {
  email: string;
  currentPassword: string;
  newPassword: string;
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

  authStorage.setAuth(json.data);
  return json.data;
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

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = authStorage.getRefreshToken();
      if (!refreshToken) return null;

      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      const json = await res.json();
      if (!res.ok || json.success === false || !json.data?.accessToken) {
        return null;
      }

      authStorage.setAuth(json.data);
      return json.data.accessToken as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  let token = authStorage.getAccessToken();

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response = await fetch(url, { ...options, headers });

  // If 401 Unauthorized, automatically attempt refresh token renewal
  if (response.status === 401) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      response = await fetch(url, { ...options, headers });
    }
  }

  return response;
}

export async function logoutUser(): Promise<void> {
  try {
    const token = authStorage.getAccessToken();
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
    authStorage.clearAuth();
  }
}

