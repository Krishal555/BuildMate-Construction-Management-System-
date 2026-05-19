import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { resetPassword } from "../../services/authService.js";
import {
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import Input from "../../components/ui/Input.jsx";
import Button from "../../components/ui/Button.jsx";
import AuthLayout from "../../components/auth/AuthLayout.jsx";

const ResetPassword = () => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email;
  const otp = location.state?.otp;

  useEffect(() => {
    if (!email || !otp) {
      navigate("/forgot-password");
    }
  }, [email, otp, navigate]);

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match exactly.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters for security.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await resetPassword(email, newPassword);
      if (res.success) {
        setSuccess("Success! Your password has been updated.");
        setTimeout(() => navigate("/login"), 2000);
      } else {
        setError(res.message);
      }
    } catch {
      setError("Reset failed. The code may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create new password"
      subtitle="Establish a new security key to access your architecture logs."
      onBack={() => navigate("/forgot-password")}
      backLabel="Cancel Reset"
      showLogo={true}
      backgroundImage="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop"
    >
      {loading && <Loading message="Updating Security..." />}
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {success && <SuccessNotification message={success} />}

      <form onSubmit={handleResetPassword} className="space-y-5 animate-fadeIn">
        {/* New Password */}
        <Input
          type="password"
          label="New Password"
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Min. 8 characters"
          iconLeft={<LockClosedIcon className="w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />}
          className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 placeholder:text-slate-500 rounded-xl"
        />

        {/* Confirm New Password */}
        <Input
          type="password"
          label="Confirm New Password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Repeat password"
          iconLeft={<LockClosedIcon className="w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />}
          className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 placeholder:text-slate-500 rounded-xl"
        />

        {/* Submit Button */}
        <Button
          type="submit"
          loading={loading}
          disabled={loading || !!success}
          className="w-full mt-2 py-3 rounded-xl shadow-lg shadow-primary/20 text-xs font-black uppercase tracking-[0.2em] transform active:scale-98 transition-all"
        >
          {success ? "Security Updated" : "Update Password"}
        </Button>
      </form>

      <div className="mt-8 pt-6 border-t border-white/[0.06] text-center text-[10px] text-slate-500 font-bold uppercase tracking-wider italic">
        Secure End-to-End Encryption Active
      </div>
    </AuthLayout>
  );
};

export default ResetPassword;
