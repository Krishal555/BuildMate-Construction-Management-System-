import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendOtp, verifyOtp } from "../../services/authService.js";
import constructionImg from "../../assets/Construction.jpeg";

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
      className="flex justify-center items-center h-screen bg-cover bg-center font-['Roboto']"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(0,0,0,0.65), rgba(0,0,0,0.65)), url(${constructionImg})`,
      }}
    >
      <div className="bg-[rgba(20,20,20,0.85)] backdrop-blur-xl p-10 sm:p-12 rounded-[var(--radius-2xl)] shadow-2xl w-full max-w-md text-center animate-fade-in">
        <h2 className="text-3xl font-bold mb-8 text-[var(--foreground)] uppercase tracking-[1px]">
          Forgot Password
        </h2>

        {message && (
          <p className={`mb-4 p-3 rounded-[var(--radius)] text-center ${
            message.toLowerCase().includes("success") || message.toLowerCase().includes("otp sent")
              ? "bg-green-500/10 text-green-400 animate-fade-in"
              : "bg-red-500/10 text-red-400 animate-fade-in"
          }`}>
            {message}
          </p>
        )}

        {step === 1 && (
          <>
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="input w-full mb-4" />
            <button className="btn btn-accent w-full" onClick={handleSendOtp} disabled={loading}>
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <input type="text" placeholder="Enter OTP" value={otp} onChange={(e) => setOtp(e.target.value)} className="input w-full mb-4" />
            <button className="btn btn-accent w-full" onClick={handleVerifyOtp} disabled={loading}>
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </>
        )}

        <p className="mt-6 text-[var(--accent)] cursor-pointer hover:underline transition-all duration-300" onClick={() => navigate("/login")}>
          Back to Login
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
