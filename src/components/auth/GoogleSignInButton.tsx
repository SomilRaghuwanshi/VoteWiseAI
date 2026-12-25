import React, { useEffect, useState } from "react";
import {
  CredentialResponse,
  GoogleLogin,
  useGoogleLogin,
  useGoogleOAuth,
} from "@react-oauth/google";
import { AlertCircle, Loader2 } from "lucide-react";
import { GOOGLE_CLIENT_ID } from "@/services/auth.service";
import { useTheme } from "@/hooks/useTheme";

interface GoogleSignInButtonProps {
  onAuth: (payload: { credential?: string; accessToken?: string }) => Promise<void> | void;
  onError?: (message: string | null) => void;
  disabled?: boolean;
}

const GoogleLogoIcon: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.26 0-6.02-2.2-7-5.16H.99v3.14C3.01 21.17 7.21 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5 14.01c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.15H.99C.36 7.41 0 8.82 0 10.3c0 1.48.36 2.89.99 4.15L5 14.01Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.01 2.83.99 6.85l4.01 3.14c.98-2.96 3.74-5.24 7-5.24Z"
    />
  </svg>
);

const GoogleOAuthButtonInner: React.FC<GoogleSignInButtonProps> = ({
  onAuth,
  onError,
  disabled = false,
}) => {
  const { isDark } = useTheme();
  const { scriptLoadedSuccessfully } = useGoogleOAuth();
  const [scriptTimedOut, setScriptTimedOut] = useState(false);
  const [popupOpening, setPopupOpening] = useState(false);
  const [showNoPopupFallback, setShowNoPopupFallback] = useState(false);

  useEffect(() => {
    if (scriptLoadedSuccessfully) {
      setScriptTimedOut(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setScriptTimedOut(true);
    }, 10000);

    return () => window.clearTimeout(timer);
  }, [scriptLoadedSuccessfully]);

  useEffect(() => {
    if (!popupOpening || disabled) return;

    // Never leave the button stuck disabled if a browser/extension suppresses the popup silently.
    const watchdog = window.setTimeout(() => {
      setPopupOpening(false);
      setShowNoPopupFallback(true);
    }, 5000);

    return () => window.clearTimeout(watchdog);
  }, [popupOpening, disabled]);

  const googleLogin = useGoogleLogin({
    flow: "implicit",
    prompt: "select_account",
    onSuccess: (tokenResponse) => {
      setPopupOpening(false);
      setShowNoPopupFallback(false);
      if (!tokenResponse?.access_token) {
        onError?.("Google did not return a valid access token. Please try again.");
        return;
      }
      void onAuth({ accessToken: tokenResponse.access_token });
    },
    onError: (errorResponse) => {
      setPopupOpening(false);
      onError?.(
        errorResponse.error_description ||
          "Google authentication failed. Please try again."
      );
    },
    onNonOAuthError: (nonOAuthError) => {
      setPopupOpening(false);
      if (nonOAuthError.type === "popup_failed_to_open") {
        setShowNoPopupFallback(true);
        onError?.(
          "Your browser blocked the Google sign-in popup for this site. Allow pop-ups in site settings or use the FedCM button below."
        );
      } else if (nonOAuthError.type === "popup_closed") {
        onError?.("Google sign-in window was closed before completing login.");
      } else {
        setShowNoPopupFallback(true);
        onError?.("Unable to open the Google sign-in popup. Please allow pop-ups or use the option below.");
      }
    },
  });

  if (scriptTimedOut && !scriptLoadedSuccessfully) {
    return (
      <div className="w-full rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-4 text-left text-xs text-[#DC2626] dark:text-[#FCA5A5]">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load Google Sign-In</p>
            <p className="mt-1 opacity-90">
              Please allow <code className="font-mono">accounts.google.com</code> in your
              browser or extension settings and refresh the page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleClick = () => {
    if (!scriptLoadedSuccessfully || disabled || popupOpening) return;
    try {
      // Call synchronously first so the browser preserves user-gesture activation.
      googleLogin();
      setPopupOpening(true);
      onError?.(null);
    } catch {
      setPopupOpening(false);
      setShowNoPopupFallback(true);
      onError?.("Failed to start Google sign-in popup. Please allow pop-ups or try the FedCM option below.");
    }
  };

  const handleFedcmCredential = (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      onError?.("Google did not return a valid sign-in credential. Please try again.");
      return;
    }
    void onAuth({ credential: credentialResponse.credential });
  };

  const isBusy = disabled || popupOpening;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={!scriptLoadedSuccessfully || isBusy}
        className="flex h-12 w-full max-w-[320px] items-center justify-center gap-3 rounded-full border border-[#D9D5FF] bg-white px-6 text-sm font-semibold text-[#1A1745] shadow-sm transition-all hover:border-[#4C2FE5]/60 hover:bg-[#FAFAFF] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#4C2FE5]/40 disabled:cursor-not-allowed disabled:opacity-65 dark:border-[#2C2F5A] dark:bg-[#171936] dark:text-[#F4F3FF] dark:hover:border-[#8B6CFF] dark:hover:bg-[#1E2147]"
      >
        {!scriptLoadedSuccessfully || isBusy ? (
          <Loader2 className="h-5 w-5 animate-spin text-[#4C2FE5]" />
        ) : (
          <GoogleLogoIcon className="h-5 w-5 shrink-0" />
        )}
        <span>
          {!scriptLoadedSuccessfully
            ? "Loading Google Sign-In..."
            : disabled
              ? "Signing you in..."
              : popupOpening
                ? "Complete sign-in in Google..."
                : "Continue with Google"}
        </span>
      </button>

      {showNoPopupFallback && scriptLoadedSuccessfully && !disabled && (
        <div className="flex w-full max-w-[320px] flex-col items-center gap-2 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] p-3 text-center dark:border-[#2C2F5A] dark:bg-[#12142D]">
          <p className="text-[11px] leading-relaxed text-[#5F6388] dark:text-[#B4B9DF]">
            Don&apos;t see the Google account window? Check behind this window, allow pop-ups
            for this site, or try inline Google sign-in:
          </p>
          <GoogleLogin
            onSuccess={handleFedcmCredential}
            onError={() =>
              onError?.("Google inline sign-in could not be completed. Please allow pop-ups for this site and click Continue with Google.")
            }
            use_fedcm_for_button={true}
            text="continue_with"
            shape="pill"
            size="large"
            theme={isDark ? "filled_black" : "outline"}
            width={280}
          />
        </div>
      )}
    </div>
  );
};

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = (props) => {
  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-left text-xs text-[#92400E] dark:text-[#FCD34D]">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Google Sign-In is not configured yet</p>
            <p className="mt-1 opacity-90">
              Set <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> in your environment
              variables to enable Google OAuth login.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <GoogleOAuthButtonInner {...props} />;
};
