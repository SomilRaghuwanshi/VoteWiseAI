import React, { useEffect, useState } from "react";
import { CredentialResponse, GoogleLogin, useGoogleOAuth } from "@react-oauth/google";
import { AlertCircle, Loader2 } from "lucide-react";
import { GOOGLE_CLIENT_ID } from "@/services/auth.service";
import { useTheme } from "@/hooks/useTheme";

interface GoogleSignInButtonProps {
  onAuth: (payload: { credential?: string; accessToken?: string }) => Promise<void> | void;
  onError?: (message: string) => void;
  disabled?: boolean;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onAuth,
  onError,
  disabled = false,
}) => {
  const { isDark } = useTheme();
  const { scriptLoadedSuccessfully } = useGoogleOAuth();
  const [scriptTimedOut, setScriptTimedOut] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || scriptLoadedSuccessfully) {
      setScriptTimedOut(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setScriptTimedOut(true);
    }, 10000);

    return () => window.clearTimeout(timer);
  }, [scriptLoadedSuccessfully]);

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

  if (scriptTimedOut && !scriptLoadedSuccessfully) {
    return (
      <div className="rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-4 text-left text-xs text-[#DC2626] dark:text-[#FCA5A5]">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load Google Sign-In</p>
            <p className="mt-1 opacity-90">
              Please allow <code className="font-mono">accounts.google.com</code> in your browser
              or extension settings and refresh the page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleSuccess = (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      onError?.("Google did not return a valid sign-in credential. Please try again.");
      return;
    }
    void onAuth({ credential: credentialResponse.credential });
  };

  const handleGoogleError = () => {
    onError?.("Google sign-in was cancelled or could not be completed. Please try again.");
  };

  return (
    <div className="flex w-full flex-col items-center justify-center">
      {!scriptLoadedSuccessfully ? (
        <div
          className="flex h-[40px] w-[300px] items-center justify-center gap-2 rounded-full border border-[#D9D5FF] bg-white/80 text-xs font-medium text-[#5F6388] dark:border-[#2C2F5A] dark:bg-[#171936] dark:text-[#B4B9DF]"
          aria-busy="true"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[#4C2FE5]" />
          <span>Loading Google Sign-In...</span>
        </div>
      ) : (
        <div
          className={
            disabled
              ? "pointer-events-none relative flex items-center justify-center opacity-60 transition-opacity"
              : "flex items-center justify-center transition-opacity"
          }
          aria-busy={disabled}
        >
          <GoogleLogin
            onSuccess={handleSuccess}
            onError={handleGoogleError}
            text="continue_with"
            shape="pill"
            size="large"
            theme={isDark ? "filled_black" : "outline"}
            logo_alignment="left"
            width={300}
          />
        </div>
      )}
    </div>
  );
};
