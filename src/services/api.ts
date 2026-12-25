import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

export const API_BASE_URL = rawApiBaseUrl;

export const API_CONFIG_ERROR = !API_BASE_URL
  ? "Configuration error: VITE_API_BASE_URL is missing. Please define VITE_API_BASE_URL in your environment."
  : null;

if (API_CONFIG_ERROR && typeof console !== "undefined") {
  console.error(`[VoteWise AI] ${API_CONFIG_ERROR}`);
}

const ACCESS_TOKEN_KEY = "votewise_access_token";
const REFRESH_TOKEN_KEY = "votewise_refresh_token";

export function getAccessToken(): string | null {
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthTokens(accessToken: string, refreshToken: string): void {
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  } catch {
    // Ignore storage write errors
  }
}

export function clearAuthTokens(): void {
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // Ignore
  }
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 30000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Fail fast with a clear configuration error if VITE_API_BASE_URL is not configured,
// and inject Bearer access token when authenticated.
apiClient.interceptors.request.use((config) => {
  if (!API_BASE_URL) {
    return Promise.reject(
      new Error(
        API_CONFIG_ERROR ||
          "Configuration error: VITE_API_BASE_URL is missing."
      )
    );
  }
  const token = getAccessToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  if (!API_BASE_URL) return null;
  if (refreshPromise) return refreshPromise;

  refreshPromise = axios
    .post<ApiEnvelope<{ accessToken: string; refreshToken: string }>>(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken: getRefreshToken() || undefined },
      { withCredentials: true, timeout: 15000 }
    )
    .then((res) => {
      const data = res.data?.data;
      if (data?.accessToken && data?.refreshToken) {
        setAuthTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
      }
      return null;
    })
    .catch(() => {
      clearAuthTokens();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Unable to connect to VoteWise AI server."
): string {
  if (API_CONFIG_ERROR) {
    return API_CONFIG_ERROR;
  }

  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ message?: string; error?: string }>;
    if (axiosErr.response?.status === 429) {
      return "VoteWise AI is temporarily unavailable because the AI service quota has been reached. Please try again later.";
    }
    const serverMsg = axiosErr.response?.data?.message || axiosErr.response?.data?.error;
    if (serverMsg) return serverMsg;
    if (axiosErr.code === "ECONNABORTED") {
      return "Request timed out while waiting for the backend server. If hosted on Render, it may be waking up—please retry.";
    }
    if (!axiosErr.response) {
      return `Cannot reach backend server at ${API_BASE_URL}. Please check your network or backend status.`;
    }
  } else if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalConfig = error.config as RetryableRequestConfig | undefined;
    const url = originalConfig?.url || "";

    if (
      error.response?.status === 401 &&
      originalConfig &&
      !originalConfig._retry &&
      !url.includes("/auth/refresh") &&
      !url.includes("/auth/google") &&
      !url.includes("/auth/logout")
    ) {
      originalConfig._retry = true;
      const nextToken = await attemptTokenRefresh();
      if (nextToken) {
        originalConfig.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(originalConfig);
      }
    }

    return Promise.reject(error);
  }
);
