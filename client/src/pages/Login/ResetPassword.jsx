import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { resetPassword } from "../../services/authService.js";
import constructionImg from "../../assets/Construction.jpeg";
function ResetPassword() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Get email from localStorage (set in ForgotPassword)
    const storedEmail = JSON.parse(localStorage.getItem("user"))?.email;
    if (!storedEmail) {
      setMessage("User not found. Please try Forgot Password again.");
      return;
    }
    setEmail(storedEmail);
  }, []);

  const handleResetPassword = async () => {
    setMessage("");
    setSuccess(false);

    if (!newPassword || !confirmPassword) {
      setMessage("Please fill in both password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    const res = await resetPassword(email, newPassword);
    setLoading(false);

    setMessage(res.message);
    setSuccess(res.success);

    if (res.success) {
      setTimeout(() => navigate("/login"), 2000);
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
          Reset Password
        </h2>

        {message && (
          <p
            className={`mb-4 p-2 rounded-[var(--radius)] text-center ${
              success
                ? "bg-green-500/10 text-green-400 animate-fade-in"
                : "bg-red-500/10 text-[#ff4d4d] animate-fade-in"
            }`}
          >
            {message}
          </p>
        )}

        {/* Fixed Email */}
        <input
          type="email"
          value={email}
          disabled
          className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[rgba(255,255,255,0.05)] text-[var(--foreground)] mb-4 cursor-not-allowed"
        />

        <input
          type="password"
          placeholder="New Password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] mb-4 transition-all duration-300 focus:border-[var(--accent)] focus:scale-[1.02]"
        />

        <input
          type="password"
          placeholder="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] mb-4 transition-all duration-300 focus:border-[var(--accent)] focus:scale-[1.02]"
        />

        <button
          className="w-full p-4 text-[1.125rem] font-semibold rounded-[var(--radius)] bg-[var(--accent)] text-white transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
          onClick={handleResetPassword}
          disabled={loading}
        >
          {loading ? "Resetting..." : "Reset Password"}
        </button>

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

export default ResetPassword;
