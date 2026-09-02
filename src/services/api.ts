/**
 * API client configuration and fetch wrapper for MRCGP LMS Frontend
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export class ApiError extends Error {
  statusCode: number;
  data?: unknown;

  constructor(message: string, statusCode: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.data = data;
  }
}

/**
 * Get stored authentication token if present
 */
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("mrcgp_auth_token") || localStorage.getItem("token") || null;
}

/**
 * Set authentication token
 */
export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("mrcgp_auth_token", token);
}

/**
 * Generic API request function with standard error handling
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;
  const token = getAuthToken();

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    let jsonResponse: Record<string, unknown> | null = null;
    try {
      jsonResponse = (await response.json()) as Record<string, unknown>;
    } catch {
      // Non-JSON response
    }

    if (!response.ok) {
      let errorMessage = "An unexpected error occurred.";
      if (jsonResponse && typeof jsonResponse.message === "string") {
        errorMessage = jsonResponse.message;
      } else if (response.status === 401) {
        errorMessage = "You must be signed in to perform this action.";
      } else if (response.status === 403) {
        errorMessage = "You do not have administrative permissions to perform this action.";
      } else if (response.status === 404) {
        errorMessage = "The requested resource was not found.";
      } else if (response.status === 409) {
        errorMessage = "A conflict occurred with existing records.";
      } else if (response.status === 500) {
        errorMessage = "A server error occurred. Please try again later.";
      }

      throw new ApiError(errorMessage, response.status, jsonResponse);
    }

    return jsonResponse as T;
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }
    // Network / offline error
    throw new ApiError(
      "Unable to connect to the backend server. Please ensure the backend is running.",
      0,
      error
    );
  }
}
