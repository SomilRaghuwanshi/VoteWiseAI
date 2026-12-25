import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { GOOGLE_CLIENT_ID } from "@/services/auth.service";
import { useTheme } from "@/hooks/useTheme";

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      shape?: "pill" | "rectangular" | "circle" | "square";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      width?: number;
      logo_alignment?: "left" | "center";
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onCredential: (credential: string) => Promise<void>;
  disabled?: boolean;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onCredential,
  disabled = false,
}) => {
  const buttonRef = useRef<HTMLDivElement>(null);
  const { isDark } = useTheme();
  const [scriptLoading, setScriptLoading] = useState(Boolean(GOOGLE_CLIENT_ID));
  const [scriptError, setScriptError] = useState<string | null>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      setScriptLoading(false);
      return;
    }

    let cancelled = false;

    const initButton = () => {
      if (cancelled || !buttonRef.current || !window.google?.accounts?.id) return;
      buttonRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (res) => {
          if (res.credential) {
            void callbackRef.current(res.credential);
          }
        },
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: isDark ? "filled_black" : "outline",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: 320,
        logo_alignment: "left",
      });
      setScriptLoading(false);
    };

    if (window.google?.accounts?.id) {
      initButton();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", initButton);
      return () => {
        cancelled = true;
        existingScript.removeEventListener("load", initButton);
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initButton;
    script.onerror = () => {
      if (!cancelled) {
        setScriptLoading(false);
        setScriptError("Unable to load Google Sign-In script. Please check your connection.");
      }
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [isDark]);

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

  return (
    <div className="flex flex-col items-center gap-3">
      {scriptLoading && (
        <div className="flex h-11 w-[320px] items-center justify-center gap-2 rounded-full border border-[#D9D5FF] bg-white text-xs font-medium text-[#5F6388]">
          <Loader2 className="h-4 w-4 animate-spin text-[#4C2FE5]" />
          <span>Loading Google Sign-In...</span>
        </div>
      )}

      {scriptError && (
        <div className="w-full rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#DC2626]">
          {scriptError}
        </div>
      )}

      <div
        ref={buttonRef}
        className={disabled ? "pointer-events-none opacity-50" : ""}
      />
    </div>
  );
};
