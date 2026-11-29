import axios, { AxiosError } from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

console.log("API_BASE_URL =", API_BASE_URL);

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getApiErrorMessage(error: unknown, fallback = "Unable to connect to VoteWise AI server."): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ message?: string; error?: string }>;
    const serverMsg = axiosErr.response?.data?.message || axiosErr.response?.data?.error;
    if (serverMsg) return serverMsg;
    if (axiosErr.code === "ECONNABORTED") {
      return "Request timed out. Please verify the backend server is running.";
    }
    if (!axiosErr.response) {
      return "Cannot reach backend server at http://localhost:5000. Please ensure the Express server is running.";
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
