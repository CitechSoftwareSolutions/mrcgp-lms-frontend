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
