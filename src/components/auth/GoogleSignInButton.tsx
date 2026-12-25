import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { GOOGLE_CLIENT_ID } from "@/services/auth.service";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

const OAUTH_STATE_KEY = "votewise_oauth_state";
const OAUTH_FROM_KEY = "votewise_oauth_from";

export function startGoogleRedirectSignIn(fromPath = "/dashboard"): void {
  if (!GOOGLE_CLIENT_ID || typeof window === "undefined") return;
  const state =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  try {
    window.sessionStorage.setItem(OAUTH_STATE_KEY, state);
    window.sessionStorage.setItem(OAUTH_FROM_KEY, fromPath);
  } catch {
    // Ignore storage errors
  }

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${window.location.origin}/login`,
    response_type: "token",
    scope: "openid email profile",
    prompt: "select_account",
    state,
  });

  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

export function consumeGoogleRedirectHash(): {
  accessToken?: string;
  error?: string;
  fromPath?: string;
} | null {
  if (typeof window === "undefined" || !window.location.hash) return null;
  const rawHash = window.location.hash.replace(/^#/, "");
  if (!rawHash.includes("access_token=") && !rawHash.includes("error=")) {
    return null;
  }

  const params = new URLSearchParams(rawHash);
  const accessToken = params.get("access_token") || undefined;
  const error = params.get("error_description") || params.get("error") || undefined;
  const returnedState = params.get("state") || undefined;

  let expectedState: string | null = null;
  let fromPath: string | undefined;
  try {
    expectedState = window.sessionStorage.getItem(OAUTH_STATE_KEY);
    fromPath = window.sessionStorage.getItem(OAUTH_FROM_KEY) || undefined;
    window.sessionStorage.removeItem(OAUTH_STATE_KEY);
    window.sessionStorage.removeItem(OAUTH_FROM_KEY);
  } catch {
    // Ignore
  }

  // Strip OAuth token fragment from browser URL immediately
  window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);

  if (expectedState && returnedState && expectedState !== returnedState) {
    return { error: "Google sign-in state mismatch. Please try again." };
  }

  return { accessToken, error, fromPath };
}

interface GoogleSignInButtonProps {
  onAuth: (payload: { credential?: string; accessToken?: string }) => Promise<void>;
  fromPath?: string;
  disabled?: boolean;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onAuth,
  fromPath = "/dashboard",
  disabled = false,
}) => {
  const [scriptReady, setScriptReady] = useState(
    Boolean(typeof window !== "undefined" && window.google?.accounts?.oauth2)
  );
  const [scriptLoading, setScriptLoading] = useState(
    Boolean(GOOGLE_CLIENT_ID && !(typeof window !== "undefined" && window.google?.accounts?.oauth2))
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [popupPending, setPopupPending] = useState(false);

  const tokenClientRef = useRef<GoogleTokenClient | null>(null);
  const onAuthRef = useRef(onAuth);
  onAuthRef.current = onAuth;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      setScriptLoading(false);
      return;
    }

    let cancelled = false;

    const initClient = () => {
      if (cancelled || !window.google?.accounts?.oauth2) return;
      try {
        tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: "openid email profile",
          callback: (res) => {
            setPopupPending(false);
            if (res.error) {
              setAuthError(res.error_description || res.error || "Google sign-in was cancelled.");
              return;
            }
            if (res.access_token) {
              setAuthError(null);
              void onAuthRef.current({ accessToken: res.access_token });
            } else {
              setAuthError("No access token received from Google.");
            }
          },
          error_callback: (err) => {
            setPopupPending(false);
            if (err?.type === "popup_failed_to_open") {
              setAuthError(
                "Pop-up was blocked by your browser. Please allow pop-ups for this site and try again."
              );
            } else if (err?.type === "popup_closed") {
              setAuthError("Google sign-in window was closed before completing sign-in.");
            } else {
              setAuthError(
                err?.message || "Google sign-in could not open. Check Authorized JavaScript Origins in Google Cloud Console."
              );
            }
          },
        });
        setScriptReady(true);
        setScriptLoading(false);
      } catch {
        setScriptLoading(false);
        setAuthError("Failed to initialize Google OAuth client.");
      }
    };

    if (window.google?.accounts?.oauth2) {
      initClient();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", initClient);
      // In case the script already finished loading before listener attachment
      const poll = setInterval(() => {
        if (window.google?.accounts?.oauth2) {
          clearInterval(poll);
          initClient();
        }
      }, 150);
      return () => {
        cancelled = true;
        clearInterval(poll);
        existingScript.removeEventListener("load", initClient);
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initClient;
    script.onerror = () => {
      if (!cancelled) {
        setScriptLoading(false);
        setAuthError("Unable to load Google Sign-In script. Please check your network or ad-blocker.");
      }
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, []);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] p-4 text-left text-xs text-[#5F6388]">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#4C2FE5]" />
          <div className="space-y-1">
            <p className="font-semibold text-[#1A1745]">
              Google OAuth Client ID Not Configured
            </p>
            <p className="leading-relaxed">
              Set <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#4C2FE5]">VITE_GOOGLE_CLIENT_ID</code> in your frontend environment and <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#4C2FE5]">GOOGLE_CLIENT_ID</code> in your backend environment to enable Google Sign-In.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleClick = () => {
    setAuthError(null);
    if (!tokenClientRef.current || !scriptReady) {
      setAuthError("Google Sign-In is still initializing. Please try again in a moment.");
      return;
    }
    setPopupPending(true);
    try {
      tokenClientRef.current.requestAccessToken({ prompt: "select_account" });
    } catch {
      setPopupPending(false);
      setAuthError("Failed to open Google Sign-In popup.");
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || scriptLoading}
        className="inline-flex h-12 w-full max-w-[320px] items-center justify-center gap-3 rounded-full border border-[#D9D5FF] bg-white px-6 text-sm font-semibold text-[#1A1745] shadow-sm transition-all duration-200 hover:scale-[1.01] hover:border-[#8B6CFF] hover:bg-[#F3F0FF] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {scriptLoading || popupPending ? (
          <Loader2 className="h-4 w-4 animate-spin text-[#4C2FE5]" />
        ) : (
          <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
        )}
        <span>
          {scriptLoading
            ? "Loading Google Sign-In..."
            : popupPending
            ? "Waiting for Google..."
            : "Continue with Google"}
        </span>
      </button>

      {authError && (
        <div className="w-full space-y-2 rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-left text-xs text-[#DC2626]">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{authError}</span>
          </div>
          <button
            type="button"
            onClick={() => startGoogleRedirectSignIn(fromPath)}
            className="inline-flex w-full items-center justify-center rounded-xl border border-[#D9D5FF] bg-white px-3 py-2 text-xs font-semibold text-[#4C2FE5] transition hover:bg-[#F3F0FF]"
          >
            Continue in this tab instead (no pop-up)
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => startGoogleRedirectSignIn(fromPath)}
        disabled={disabled}
        className="text-[11px] font-medium text-[#5F6388] underline decoration-[#D9D5FF] underline-offset-4 transition hover:text-[#4C2FE5]"
      >
        Pop-up blocked? Sign in without pop-up
      </button>
    </div>
  );
};
