import axios, { AxiosError } from "axios";

const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

export const API_BASE_URL = rawApiBaseUrl;

export const API_CONFIG_ERROR = !API_BASE_URL
  ? "Configuration error: VITE_API_BASE_URL is missing. Please define VITE_API_BASE_URL in your environment."
  : null;

if (API_CONFIG_ERROR && typeof console !== "undefined") {
  console.error(`[VoteWise AI] ${API_CONFIG_ERROR}`);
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
  headers: {
    "Content-Type": "application/json",
  },
});

// Fail fast with a clear configuration error if VITE_API_BASE_URL is not configured
apiClient.interceptors.request.use((config) => {
  if (!API_BASE_URL) {
    return Promise.reject(
      new Error(
        API_CONFIG_ERROR ||
          "Configuration error: VITE_API_BASE_URL is missing."
      )
    );
  }
  return config;
});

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

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);
