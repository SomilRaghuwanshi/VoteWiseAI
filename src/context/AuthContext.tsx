import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { googleLogout } from "@react-oauth/google";
import { clearAuthTokens, getAccessToken, getRefreshToken } from "@/services/api";
import { authService } from "@/services/auth.service";
import { AuthUser, UserPreference } from "@/types/workspace";

const AUTH_SNAPSHOT_KEY = "votewise_auth_snapshot_v1";

interface AuthSnapshot {
  user: AuthUser;
  preferences: UserPreference | null;
}

function readAuthSnapshot(): AuthSnapshot | null {
  if (typeof window === "undefined") return null;
  if (!getAccessToken() && !getRefreshToken()) return null;
  try {
    const raw = window.localStorage.getItem(AUTH_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSnapshot;
    if (!parsed?.user?.id || !parsed.user.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeAuthSnapshot(user: AuthUser | null, preferences: UserPreference | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!user) {
      window.localStorage.removeItem(AUTH_SNAPSHOT_KEY);
    } else {
      window.localStorage.setItem(AUTH_SNAPSHOT_KEY, JSON.stringify({ user, preferences }));
    }
  } catch {
    // Ignore storage quota / private mode failures
  }
}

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
  const initialSnapshotRef = useRef<AuthSnapshot | null | undefined>(undefined);
  if (initialSnapshotRef.current === undefined) {
    initialSnapshotRef.current = readAuthSnapshot();
  }

  const [user, setUserState] = useState<AuthUser | null>(
    () => initialSnapshotRef.current?.user ?? null
  );
  const [preferences, setPreferencesState] = useState<UserPreference | null>(
    () => initialSnapshotRef.current?.preferences ?? null
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const hasToken = Boolean(getAccessToken() || getRefreshToken());
    // Render immediately at 0ms when we have a cached snapshot OR when no auth token exists.
    return hasToken && !initialSnapshotRef.current;
  });
  const sessionStartRef = useRef<number>(Date.now());

  const setUser: React.Dispatch<React.SetStateAction<AuthUser | null>> = useCallback((next) => {
    setUserState((prev) => {
      const resolved = typeof next === "function" ? next(prev) : next;
      setPreferencesState((currPrefs) => {
        writeAuthSnapshot(resolved, resolved ? currPrefs : null);
        return resolved ? currPrefs : null;
      });
      return resolved;
    });
  }, []);

  const setPreferences: React.Dispatch<React.SetStateAction<UserPreference | null>> = useCallback(
    (next) => {
      setPreferencesState((prev) => {
        const resolved = typeof next === "function" ? next(prev) : next;
        setUserState((currUser) => {
          writeAuthSnapshot(currUser, resolved);
          return currUser;
        });
        return resolved;
      });
    },
    []
  );

  const bootstrapSession = useCallback(async () => {
    const hasToken = Boolean(getAccessToken() || getRefreshToken());
    if (!hasToken) {
      writeAuthSnapshot(null, null);
      setIsLoading(false);
      return;
    }

    try {
      const me = await authService.getMe();
      setUserState(me.user);
      setPreferencesState(me.preferences);
      writeAuthSnapshot(me.user, me.preferences);
      sessionStartRef.current = Date.now();
    } catch {
      try {
        const refreshed = await authService.refreshSession();
        setUserState(refreshed.user);
        setPreferencesState(refreshed.preferences);
        writeAuthSnapshot(refreshed.user, refreshed.preferences);
        sessionStartRef.current = Date.now();
      } catch {
        clearAuthTokens();
        writeAuthSnapshot(null, null);
        setUserState(null);
        setPreferencesState(null);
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
      setUserState(data.user);
      setPreferencesState(data.preferences);
      writeAuthSnapshot(data.user, data.preferences);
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
    writeAuthSnapshot(null, null);
    await authService.logout();
    setUserState(null);
    setPreferencesState(null);
  }, [user]);

  const refreshSessionUser = useCallback(async () => {
    const me = await authService.getMe();
    setUserState(me.user);
    setPreferencesState(me.preferences);
    writeAuthSnapshot(me.user, me.preferences);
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
