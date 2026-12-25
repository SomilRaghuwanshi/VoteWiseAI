import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, FolderKanban, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/services/api";
import { GlassCard } from "@/components/GlassCard";
import {
  consumeGoogleRedirectHash,
  GoogleSignInButton,
} from "@/components/auth/GoogleSignInButton";
import { Badge } from "@/components/ui/badge";

const workspaceHighlights = [
  {
    icon: FolderKanban,
    title: "Private Research Workspaces",
    detail: "Organize candidates, comparisons, notes, and analytics per election cycle.",
  },
  {
    icon: Sparkles,
    title: "Cross-Device PostgreSQL Sync",
    detail: "Bookmarks, collections, search history, and Markdown notes persist securely.",
  },
  {
    icon: ShieldCheck,
    title: "Strictly Isolated Access",
    detail: "Every workspace record is verified against your authenticated session.",
  },
];

export const Login: React.FC = () => {
  const { isAuthenticated, isLoading, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fromPath =
    (location.state as { from?: { pathname?: string; search?: string } } | null)?.from
      ? `${(location.state as { from: { pathname?: string; search?: string } }).from.pathname || "/dashboard"}${(location.state as { from: { pathname?: string; search?: string } }).from.search || ""}`
      : "/dashboard";

  useEffect(() => {
    const redirectResult = consumeGoogleRedirectHash();
    if (!redirectResult) return;

    if (redirectResult.error) {
      setError(redirectResult.error);
      return;
    }

    if (redirectResult.accessToken) {
      setSubmitting(true);
      setError(null);
      loginWithGoogle({ accessToken: redirectResult.accessToken })
        .then(() => {
          navigate(redirectResult.fromPath || fromPath, { replace: true });
        })
        .catch((err) => {
          setError(getApiErrorMessage(err, "Google authentication failed. Please try again."));
        })
        .finally(() => {
          setSubmitting(false);
        });
    }
  }, [fromPath, loginWithGoogle, navigate]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate(fromPath, { replace: true });
    }
  }, [fromPath, isAuthenticated, isLoading, navigate]);

  const handleGoogleAuth = async (payload: { credential?: string; accessToken?: string }) => {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle(payload);
      navigate(fromPath, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Google authentication failed. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-180px)] max-w-5xl items-center px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid w-full items-center gap-10 lg:grid-cols-12">
        {/* Left Pitch */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6 lg:col-span-6"
        >
          <Badge variant="blue" className="gap-2 px-3.5 py-1 text-xs uppercase tracking-wider">
            <Lock className="h-3.5 w-3.5" />
            <span>Civic Research Workspace</span>
          </Badge>

          <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-[#1A1745] sm:text-4xl lg:text-[44px]">
            Your Private{" "}
            <span className="text-gradient-accent">Election Intelligence</span>{" "}
            Workspace.
          </h1>

          <p className="text-sm leading-relaxed text-[#5F6388] sm:text-base">
            Sign in with Google to unlock persistent research workspaces,
            Markdown candidate notes, reusable collections, saved comparisons,
            and full export history.
          </p>

          <div className="space-y-3.5 pt-2">
            {workspaceHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#1A1745]">{item.title}</h2>
                    <p className="text-xs leading-relaxed text-[#5F6388]">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Right Sign-In Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="lg:col-span-6"
        >
          <GlassCard padding="lg" hoverGlow={false} className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-white shadow-sm">
              <CheckCircle2 className="h-6 w-6" />
            </div>

            <h2 className="font-display text-2xl font-bold text-[#1A1745]">
              Sign in to VoteWise AI
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#5F6388] sm:text-sm">
              Continue with your Google account to sync your research across devices.
            </p>

            <div className="mt-7 flex justify-center">
              <GoogleSignInButton
                onAuth={handleGoogleAuth}
                fromPath={fromPath}
                disabled={submitting}
              />
            </div>

            {submitting && (
              <p className="mt-4 text-xs font-medium text-[#4C2FE5]">
                Verifying Google session &amp; initializing workspace...
              </p>
            )}

            {error && (
              <div className="mt-5 flex items-start gap-2 rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3.5 text-left text-xs text-[#DC2626]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <p className="mt-7 border-t border-[#D9D5FF]/70 pt-4 text-[11px] leading-relaxed text-[#5F6388]">
              We only request your Google name, email, and profile picture for
              authentication. Your private research notes and workspaces are never
              shared.
            </p>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
};
