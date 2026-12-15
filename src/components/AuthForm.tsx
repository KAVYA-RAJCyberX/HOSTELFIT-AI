"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Leaf, Lock, Mail, Sparkles, User } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const {
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    enterDemoMode,
    supabaseEnabled,
  } = useApp();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetMode, setResetMode] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const err = new URLSearchParams(window.location.search).get("error");
    return err === "oauth_callback_failed"
      ? "Google sign-in could not be completed. Please verify your Supabase Redirect URLs include /auth/callback and try again."
      : null;
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);

    try {
      if (resetMode) {
        const res = await sendPasswordReset(email);
        if (res.error) setErrorMsg(res.error);
        else
          setStatusMsg(
            supabaseEnabled
              ? "Password reset link sent! Check your inbox."
              : "Demo mode: password reset simulated. You can sign in directly."
          );
        setSubmitting(false);
        return;
      }

      if (mode === "signup") {
        if (!fullName.trim()) {
          setErrorMsg("Please enter your full name.");
          setSubmitting(false);
          return;
        }
        const res = await signUpWithEmail(email, password, fullName.trim());
        if (res.error) setErrorMsg(res.error);
        else if (res.needsConfirmation)
          setStatusMsg("Check your email to confirm your account before logging in.");
        else router.push("/onboarding");
      } else {
        const res = await signInWithEmail(email, password);
        if (res.error) setErrorMsg(res.error);
        else router.push("/dashboard");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    const res = await signInWithGoogle();
    if (res.error) setErrorMsg(res.error);
  };

  const handleDemo = () => {
    enterDemoMode();
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E4E2D8] shadow-[0_6px_30px_rgba(31,41,35,0.05)] p-7 sm:p-9">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-[#4E7A5B] text-white flex items-center justify-center">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[#1F2923]">HostelFit AI</h1>
            <p className="text-xs text-[#5E6B63]">
              Balanced student wellness, mess meals &amp; routines
            </p>
          </div>
        </div>

        <h2 className="text-2xl font-semibold tracking-tight mb-1">
          {resetMode
            ? "Reset your password"
            : mode === "signup"
            ? "Create your student account"
            : "Welcome back"}
        </h2>
        <p className="text-sm text-[#5E6B63] mb-6">
          {resetMode
            ? "Enter your email and we will send you a reset link."
            : mode === "signup"
            ? "Personalize meals, workouts, and study routines around hostel life."
            : "Sign in to view today's mess plan, routine, and habits."}
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-[#E7F0EA] border border-[#DCE8DF] text-xs text-[#3E6449]">
            {statusMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && !resetMode && (
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#5E6B63] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#4E7A5B]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
              University or Personal Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#5E6B63] absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#4E7A5B]"
              />
            </div>
          </div>

          {!resetMode && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[#5E6B63]">
                  Password
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(true);
                      setErrorMsg(null);
                      setStatusMsg(null);
                    }}
                    className="text-xs text-[#4E7A5B] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5E6B63] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#4E7A5B]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting
              ? "Please wait..."
              : resetMode
              ? "Send Reset Link"
              : mode === "signup"
              ? "Create Account"
              : "Sign In"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {resetMode ? (
          <button
            type="button"
            onClick={() => setResetMode(false)}
            className="mt-4 w-full text-center text-xs text-[#5E6B63] hover:text-[#1F2923]"
          >
            Back to Sign In
          </button>
        ) : (
          <>
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E4E2D8]" />
              <span className="text-xs text-[#5E6B63]">or</span>
              <div className="h-px flex-1 bg-[#E4E2D8]" />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleGoogle}
                className="w-full py-2.5 rounded-2xl border border-[#E4E2D8] bg-white hover:bg-[#F3F1EA] text-sm font-medium transition"
              >
                Continue with Google
              </button>

              <button
                type="button"
                onClick={handleDemo}
                className="w-full py-2.5 rounded-2xl bg-[#E7F0EA] hover:bg-[#DCE8DF] text-[#3E6449] text-sm font-medium transition flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Try Demo Student Account
              </button>
            </div>
          </>
        )}

        <p className="mt-6 text-center text-xs text-[#5E6B63]">
          {mode === "login" ? (
            <>
              New to HostelFit AI?{" "}
              <Link href="/signup" className="text-[#4E7A5B] font-medium hover:underline">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/login" className="text-[#4E7A5B] font-medium hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
