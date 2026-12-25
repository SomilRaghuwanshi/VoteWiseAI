import {
  apiClient,
  ApiEnvelope,
  clearAuthTokens,
  getRefreshToken,
  setAuthTokens,
} from "./api" ;
import { AuthSessionPayload, AuthUser, UserPreference, UserStatistic } from "@/types/workspace";

export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export const authService = {
  async loginWithGoogle(payload: {
    credential?: string;
    accessToken?: string;
  }): Promise<AuthSessionPayload> {
    const response = await apiClient.post<ApiEnvelope<AuthSessionPayload>>(
      "/auth/google",
      payload
    );
    const data = response.data.data;
    setAuthTokens(data.accessToken, data.refreshToken);
    return data;
  },

  async refreshSession(): Promise<AuthSessionPayload> {
    const refreshToken = getRefreshToken();
    const response = await apiClient.post<ApiEnvelope<AuthSessionPayload>>(
      "/auth/refresh",
      { refreshToken: refreshToken || undefined }
    );
    const data = response.data.data;
    setAuthTokens(data.accessToken, data.refreshToken);
    return data;
  },

  async getMe(): Promise<{
    user: AuthUser;
    preferences: UserPreference | null;
    statistics: UserStatistic | null;
  }> {
    const response = await apiClient.get<
      ApiEnvelope<{
        user: AuthUser;
        preferences: UserPreference | null;
        statistics: UserStatistic | null;
      }>
    >("/auth/me");
    return response.data.data;
  },

  async logout(): Promise<void> {
    const refreshToken = getRefreshToken();
    try {
      await apiClient.post("/auth/logout", { refreshToken: refreshToken || undefined });
    } finally {
      clearAuthTokens();
    }
  },

  async sendSessionPing(durationMinutes: number): Promise<void> {
    await apiClient.post("/auth/session-ping", { durationMinutes });
  },
};
