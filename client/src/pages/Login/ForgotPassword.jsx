import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendOtp, verifyOtp } from "../../services/authService.js";
import {
  EnvelopeIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import Input from "../../components/ui/Input.jsx";
import Button from "../../components/ui/Button.jsx";
import AuthLayout from "../../components/auth/AuthLayout.jsx";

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
    <AuthLayout
      title={step === 1 ? "Reset your password" : "Enter verification code"}
      subtitle={
        step === 1
          ? "Verify your identity to restore your workspace."
          : `We've sent a 6-digit security code to ${email}.`
      }
      step={step}
      maxSteps={2}
      onBack={step === 1 ? () => navigate("/login") : () => setStep(1)}
      backLabel={step === 1 ? "Back to Login" : "Previous Step"}
      showLogo={true}
      backgroundImage="https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=1600&auto=format&fit=crop"
    >
      {loading && <Loading message="Syncing..." />}
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}

      {/* STEP 1: Email Form */}
      {step === 1 && (
        <form onSubmit={handleSendOtp} className="space-y-6 animate-fadeIn">
          <Input
            type="email"
            label="Email Address"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            iconLeft={<EnvelopeIcon className="w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />}
            className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 placeholder:text-slate-500 rounded-xl"
            hint="We'll send a 6-digit verification code to this address if it exists."
          />

          <Button
            type="submit"
            loading={loading}
            disabled={loading}
            className="w-full mt-2 py-3 rounded-xl shadow-lg shadow-primary/20 text-xs font-black uppercase tracking-[0.2em] transform active:scale-98 transition-all"
          >
            Send Verification Code
          </Button>
        </form>
      )}

      {/* STEP 2: OTP Form */}
      {step === 2 && (
        <form onSubmit={handleVerifyOtp} className="space-y-6 animate-fadeIn">
          <Input
            type="text"
            label="6-Digit Verification Code"
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="0 0 0 0 0 0"
            iconLeft={<ShieldCheckIcon className="w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />}
            className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 placeholder:text-slate-500 rounded-xl text-center text-lg font-black tracking-[0.3em]"
          />

          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Expires in 10:00
            </span>
            <button
              type="button"
              onClick={handleSendOtp}
              className="text-[10px] font-black text-primary hover:text-primary-hover transition-colors uppercase tracking-widest"
            >
              Resend Code
            </button>
          </div>

          <Button
            type="submit"
            loading={loading}
            disabled={loading}
            className="w-full mt-2 py-3 rounded-xl shadow-lg shadow-primary/20 text-xs font-black uppercase tracking-[0.2em] transform active:scale-98 transition-all"
          >
            Verify Code
          </Button>
        </form>
      )}

      {/* Footer Support */}
      <div className="mt-8 pt-6 border-t border-white/[0.06] text-center">
        <p className="text-xs text-slate-400">
          Need help?{" "}
          <button
            type="button"
            className="font-semibold text-primary hover:text-primary-hover transition-colors"
            onClick={() => (window.location.href = "mailto:support@buildmate.com")}
          >
            Contact Customer Support
          </button>
        </p>
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;

