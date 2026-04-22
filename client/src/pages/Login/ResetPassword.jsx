import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { resetPassword } from "../../services/authService.js";

import { 
    ChevronLeftIcon, 
    LockClosedIcon, 
    ArrowRightIcon,
    ShieldCheckIcon,
    CheckCircleIcon
} from "@heroicons/react/24/outline";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";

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
                    <ShieldCheckIcon className="w-6 h-6" />
                </div>
                <h1 className="text-xl font-black text-foreground tracking-tighter">Security.</h1>
            </button>

            <div className="relative z-10">
                <h2 className="text-3xl font-black text-foreground tracking-tighter leading-tight mb-4">Reset Your <br/><span className="text-primary italic">Key.</span></h2>
                <p className="text-xs font-bold text-foreground-muted leading-relaxed uppercase tracking-widest opacity-60">
                    Update your security <br/>credentials to maintain <br/>end-to-end encrypted <br/>site logs.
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
                Cancel Reset
            </button>

            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border mx-auto mb-6 shadow-xl transition-all duration-700 ${success ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-primary/10 text-primary border-primary/20 shadow-primary/5'}`}>
                {success ? <CheckCircleIcon className="w-8 h-8 animate-in zoom-in duration-500" /> : <ShieldCheckIcon className="w-8 h-8" />}
            </div>
            <h2 className="text-3xl font-black text-foreground tracking-tighter mb-2">New Password.</h2>
            <p className="text-xs text-foreground-muted font-medium uppercase tracking-widest opacity-60">Authorize your new security key</p>
        </div>

        {loading && <Loading message="Updating Security..." />}
        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {success && <SuccessNotification message={success} />}

        <form onSubmit={handleResetPassword} className="space-y-8">
          <div className="space-y-6">
            <div className="space-y-2">
                <label className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] ml-1">New Password</label>
                <div className="relative group">
                <LockClosedIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="w-full pl-14 pr-6 py-4 bg-foreground/[0.03] border border-border rounded-2xl focus:border-primary/50 outline-none transition-all font-medium text-sm"
                />
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] ml-1">Confirm New Password</label>
                <div className="relative group">
                <LockClosedIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full pl-14 pr-6 py-4 bg-foreground/[0.03] border border-border rounded-2xl focus:border-primary/50 outline-none transition-all font-medium text-sm"
                />
                </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-5 bg-primary text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
            disabled={loading || !!success}
          >
            {loading ? "Finalizing..." : success ? "Security Updated" : <>Update Password <ArrowRightIcon className="w-5 h-5" /></>}
          </button>
        </form>

        <div className="mt-12 text-center text-[10px] font-black text-foreground-muted uppercase tracking-widest opacity-40 italic">
            Secure End-to-End Encryption Active
        </div>
        </div>
      </div>
    </div>
  </div>
  );
};

export default ResetPassword;
