import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendOtp, verifyOtp } from "../../services/authService.js";
import constructionImg from "../../assets/Construction.jpeg";
import { ChevronLeftIcon, EnvelopeIcon, KeyIcon, ArrowRightIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";

function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSendOtp = async () => {
    setMessage("");
    if (!email) return setMessage("Please enter your email.");

    setLoading(true);
    const res = await sendOtp(email, "forgotPassword");
    setLoading(false);
    setMessage(res.message);

    if (res.success) setStep(2);
  };

  const handleVerifyOtp = async () => {
    setMessage("");
    if (!otp) return setMessage("Please enter the OTP.");

    setLoading(true);
    const res = await verifyOtp(email, otp, "forgotPassword");
    setLoading(false);
    setMessage(res.message);

    if (res.success) {
      localStorage.setItem("user", JSON.stringify({ email }));
      setTimeout(() => navigate("/reset-password"), 1000);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 bg-cover bg-center font-sans relative overflow-hidden"
      style={{
        backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.9)), url(${constructionImg})`,
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-accent/5 pointer-events-none"></div>
      <div className="w-full max-w-md card bg-[#0f172a]/60 backdrop-blur-3xl p-8 sm:p-12 border-border shadow-2xl animate-scale-in relative z-10 text-center">

        {/* Back Button */}
        <button
          onClick={() => navigate("/login")}
          className="absolute top-6 left-6 flex items-center gap-1.5 text-foreground-muted hover:text-foreground transition-all group font-bold text-[10px] uppercase tracking-wider"
        >
          <ChevronLeftIcon className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          Back
        </button>

        {/* Brand Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner mt-4">
            <KeyIcon className="w-7 h-7" />
          </div>
        </div>

        <h2 className="text-3xl font-bold text-foreground mb-2 tracking-tight">Forgot Password</h2>
        <p className="text-foreground-muted text-sm mb-10">
          {step === 1 ? "Enter your email to receive a code" : "Enter the code sent to your email"}
        </p>

        {loading && <Loading message={step === 1 ? "Sending OTP..." : "Verifying Code..."} />}

        {message && message.toLowerCase().includes("success") ? (
          <SuccessNotification message={message} onClose={() => setMessage("")} />
        ) : message && (
          <ErrorNotification message={message} onClose={() => setMessage("")} />
        )}

        {step === 1 && (
          <div className="space-y-6 text-left">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-[0.2em] ml-1">Email Address</label>
              <div className="relative group">
                {!email && (
                  <EnvelopeIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                )}
                <input
                  type="email"
                  placeholder="       you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full ${!email ? 'pl-12' : 'pl-4'} pr-4 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold text-sm placeholder:text-gray-600`}
                />
              </div>
            </div>
            <button
              className="btn btn-primary w-full py-4 text-sm font-bold shadow-xl shadow-primary/10 flex items-center justify-center gap-2 group active:scale-[0.98] transition-transform"
              onClick={handleSendOtp}
              disabled={loading}
            >
              {loading ? "Sending..." : <>Send Code <ArrowRightIcon className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 text-left">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-[0.2em] ml-1">Verification Code</label>
              <div className="relative group">
                {!otp && (
                  <ShieldCheckIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                )}
                <input
                  type="text"
                  placeholder="       Enter OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className={`w-full ${!otp ? 'pl-12' : 'pl-4'} pr-4 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold text-sm placeholder:text-gray-600`}
                />
              </div>
            </div>
            <button
              className="btn btn-primary w-full py-4 text-sm font-bold shadow-xl shadow-primary/10 flex items-center justify-center gap-2 group active:scale-[0.98] transition-transform"
              onClick={handleVerifyOtp}
              disabled={loading}
            >
              {loading ? "Verifying..." : <>Verify Code <ArrowRightIcon className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
            </button>
          </div>
        )}

        <div className="mt-10 text-center text-xs font-semibold text-foreground-muted uppercase tracking-wide">
          Remember your password?{" "}
          <button
            className="text-primary font-bold hover:underline transition-all"
            onClick={() => navigate("/login")}
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
