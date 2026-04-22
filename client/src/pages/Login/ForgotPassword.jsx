import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendOtp, verifyOtp } from "../../services/authService.js";

import {
  ChevronLeftIcon,
  EnvelopeIcon,
  ArrowRightIcon,
  ShieldCheckIcon,
  KeyIcon
} from "@heroicons/react/24/outline";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await sendOtp(email, "forgotPassword");
      if (res.success) setStep(2);
      else setError(res.message);
    } catch {
      setError("Unable to process request. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await verifyOtp(email, otp, "forgotPassword");
      if (res.success) {
        navigate("/reset-password", { state: { email, otp } });
      } else {
        setError(res.message);
      }
    } catch {
      setError("Invalid code. Please check and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full relative flex items-center justify-center bg-background overflow-hidden page-container">
      {/* Structural Minimalist Background */}
      <div className="fixed inset-0 -z-20 bg-[#020617]">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20"></div>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 bg-card/40 backdrop-blur-3xl rounded-[3rem] border border-border shadow-[0_40px_100px_rgba(0,0,0,0.5)] overflow-hidden animate-fade-up relative z-10 m-4 sm:m-8">

        {/* Info Pane (Desktop Only) */}
        <div className="hidden lg:flex flex-col justify-between p-16 bg-gradient-to-br from-primary/10 via-background to-blue-500/5 relative overflow-hidden border-r border-border">
          <button
            onClick={() => navigate("/login")}
            className="flex items-center gap-3 group relative z-10"
          >
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white">
              <KeyIcon className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-black text-foreground tracking-tighter">Security.</h1>
          </button>

          <div className="relative z-10">
            <h2 className="text-3xl font-black text-foreground tracking-tighter leading-tight mb-4">Restore Your <br /><span className="text-primary italic">Access.</span></h2>
            <p className="text-xs font-bold text-foreground-muted leading-relaxed uppercase tracking-widest opacity-60">
              Verification ensures <br />that only you can <br />authorize changes to <br />your architectural data.
            </p>
          </div>

          <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest opacity-30 mt-auto">BuildMate v2.4 ShieldActive</p>
        </div>

        {/* Form Pane */}
        <div className="p-8 sm:p-16 flex flex-col justify-center">
          <div className="max-w-md mx-auto w-full">

            {/* Header */}
            <div className="text-center mb-10">
              <button
                onClick={() => navigate("/login")}
                className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-foreground-muted hover:text-primary transition-all mb-8 group"
              >
                <ChevronLeftIcon className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
                Back to Login
              </button>

              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 mx-auto mb-6 shadow-xl shadow-primary/5">
                <KeyIcon className="w-8 h-8" />
              </div>
              <h2 className="text-3xl font-black text-foreground tracking-tighter mb-2">Recovery.</h2>
              <p className="text-xs text-foreground-muted font-medium uppercase tracking-widest opacity-60">
                {step === 1 ? "Verify your identity" : "Enter verification code"}
              </p>
            </div>

            {loading && <Loading message="Syncing..." />}
            {error && <ErrorNotification message={error} onClose={() => setError("")} />}

            {/* STEP 1: Email Form */}
            {step === 1 && (
              <form onSubmit={handleSendOtp} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] ml-1">Email Address</label>
                  <div className="relative group">
                    <EnvelopeIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="w-full pl-14 pr-6 py-4 bg-foreground/[0.03] border border-border rounded-2xl focus:border-primary/50 outline-none transition-all font-medium text-sm"
                    />
                  </div>
                  <p className="text-[10px] text-foreground-muted/60 mt-2 ml-1 italic leading-relaxed">
                    We'll send a 6-digit verification code to this address if it exists in our system.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-primary text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
                >
                  Send Request <ArrowRightIcon className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* STEP 2: OTP Form */}
            {step === 2 && (
              <form onSubmit={handleVerifyOtp} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] ml-1">6-Digit Code</label>
                  <div className="relative group">
                    <ShieldCheckIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="0 0 0 0 0 0"
                      className="w-full pl-14 pr-6 py-4 bg-foreground/[0.03] border border-border rounded-2xl focus:border-primary/50 outline-none transition-all font-black text-center text-lg tracking-[0.3em]"
                    />
                  </div>
                  <div className="flex justify-between items-center px-1">
                    <p className="text-[10px] text-foreground-muted font-bold">Code expires in 10:00</p>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="text-[10px] font-black text-primary hover:underline uppercase tracking-widest"
                    >
                      Resend Code
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-primary text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
                >
                  Verify Code <ArrowRightIcon className="w-4 h-4" />
                </button>
              </form>
            )}

            <div className="mt-14 pt-8 border-t border-border/40 text-center">
              <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] mb-4">Need help?</p>
              <button
                className="text-primary font-black text-[10px] uppercase tracking-widest hover:underline"
                onClick={() => window.location.href = "mailto:support@buildmate.com"}
              >
                Contact Customer Support
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
