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

  // STEP 1: Send OTP for forgot password
  const handleSendOtp = async () => {
    setMessage("");
    if (!email) {
      setMessage("Please enter your email.");
      return;
    }

    setLoading(true);
    const res = await sendOtp(email, "forgotPassword"); // ✅ explicitly pass type
    setLoading(false);
    setMessage(res.message);

    if (res.success) setStep(2);
  };

  // STEP 2: Verify OTP
  const handleVerifyOtp = async () => {
    setMessage("");
    if (!otp) {
      setMessage("Please enter the OTP.");
      return;
    }

    setLoading(true);
    const res = await verifyOtp(email, otp, "forgotPassword"); // ✅ explicitly pass type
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
      <div className="bg-[rgba(20,20,20,0.75)] backdrop-blur-[12px] p-12 rounded-[var(--radius)] shadow-[0_15px_25px_rgba(0,0,0,0.15)] w-full max-w-[420px] text-center animate-fade-in">
        <h2 className="text-[2rem] font-bold mb-8 text-[var(--foreground)] uppercase tracking-[1px]">
          Forgot Password
        </h2>

        {message && (
          <p
            className={`mb-4 p-2 rounded-[var(--radius)] text-center ${
              message.toLowerCase().includes("success") || message.toLowerCase().includes("otp sent")
                ? "bg-green-500/10 text-green-400 animate-fade-in"
                : "bg-red-500/10 text-[#ff4d4d] animate-fade-in"
            }`}
          >
            {message}
          </p>
        )}

        {/* STEP 1: Enter Email */}
        {step === 1 && (
          <>
            <input
              type="email"
              placeholder="Enter your registered email"
              className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] mb-4 transition-all duration-300 focus:border-[var(--accent)] focus:scale-[1.02]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button
              className="w-full p-4 text-[1.125rem] font-semibold rounded-[var(--radius)] bg-[var(--accent)] text-white transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              onClick={handleSendOtp}
              disabled={loading}
            >
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </>
        )}

        {/* STEP 2: Enter OTP */}
        {step === 2 && (
          <>
            <input
              type="text"
              placeholder="Enter OTP"
              className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] mb-4 transition-all duration-300 focus:border-[var(--accent)] focus:scale-[1.02]"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
            <button
              className="w-full p-4 text-[1.125rem] font-semibold rounded-[var(--radius)] bg-[var(--accent)] text-white transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              onClick={handleVerifyOtp}
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </>
        )}

        <p
          className="mt-6 text-[var(--accent)] cursor-pointer hover:underline transition-all duration-300"
          onClick={() => navigate("/login")}
        >
          Back to Login
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
