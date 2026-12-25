import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { googleLogout } from "@react-oauth/google";
import { clearAuthTokens, getAccessToken, getRefreshToken } from "@/services/api";
import { authService } from "@/services/auth.service";
import { AuthUser, UserPreference } from "@/types/workspace";

interface AuthContextValue {
  user: AuthUser | null;
  preferences: UserPreference | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithGoogle: (payload: { credential?: string; accessToken?: string }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshSessionUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  setPreferences: React.Dispatch<React.SetStateAction<UserPreference | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function applyPreferenceTheme(theme?: string): void {
  if (!theme || typeof document === "undefined") return;
  let resolved: "light" | "dark" = "light";
  if (theme === "dark") resolved = "dark";
  else if (theme === "system") {
    resolved = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.style.colorScheme = resolved;
  try {
    window.localStorage.setItem("votewise_theme", resolved);
  } catch {
    // Ignore
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [preferences, setPreferences] = useState<UserPreference | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const sessionStartRef = useRef<number>(Date.now());

  const bootstrapSession = useCallback(async () => {
    const hasToken = Boolean(getAccessToken() || getRefreshToken());
    if (!hasToken) {
      // Attempt silent cookie-based session check only if user previously signed in
      try {
        const me = await authService.getMe();
        setUser(me.user);
        setPreferences(me.preferences);
        sessionStartRef.current = Date.now();
      } catch {
        setUser(null);
        setPreferences(null);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    try {
      const me = await authService.getMe();
      setUser(me.user);
      setPreferences(me.preferences);
      sessionStartRef.current = Date.now();
    } catch {
      try {
        const refreshed = await authService.refreshSession();
        setUser(refreshed.user);
        setPreferences(refreshed.preferences);
        sessionStartRef.current = Date.now();
      } catch {
        clearAuthTokens();
        setUser(null);
        setPreferences(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  // Periodically record active session duration every 5 minutes when signed in
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      const mins = Math.max(0.5, (Date.now() - sessionStartRef.current) / 60000);
      sessionStartRef.current = Date.now();
      void authService.sendSessionPing(mins).catch(() => {});
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user]);

  const loginWithGoogle = useCallback(
    async (payload: { credential?: string; accessToken?: string }) => {
      const data = await authService.loginWithGoogle(payload);
      setUser(data.user);
      setPreferences(data.preferences);
      sessionStartRef.current = Date.now();
      if (data.preferences?.theme) {
        applyPreferenceTheme(data.preferences.theme);
      }
      return data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    if (user) {
      const mins = Math.max(0.1, (Date.now() - sessionStartRef.current) / 60000);
      await authService.sendSessionPing(mins).catch(() => {});
    }
    try {
      googleLogout();
    } catch {
      // Ignore if GSI script has not loaded
    }
    await authService.logout();
    setUser(null);
    setPreferences(null);
  }, [user]);

  const refreshSessionUser = useCallback(async () => {
    const me = await authService.getMe();
    setUser(me.user);
    setPreferences(me.preferences);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        preferences,
        isAuthenticated: Boolean(user),
        isLoading,
        loginWithGoogle,
        logout,
        refreshSessionUser,
        setUser,
        setPreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
