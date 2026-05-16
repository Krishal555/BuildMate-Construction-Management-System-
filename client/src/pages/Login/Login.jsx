import React, { useState, useEffect, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../../services/authService.js";
import {
  EyeIcon,
  EyeSlashIcon,
  EnvelopeIcon,
  LockClosedIcon,
  ArrowRightOnRectangleIcon,
  ChevronLeftIcon,
  ShieldCheckIcon
} from "@heroicons/react/24/outline";
import { AuthContext } from "../../context/AuthContext.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";


function Login() {
  const { login } = useContext(AuthContext);
  const [form, setForm] = useState({ email: "", password: "", rememberMe: false });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    if (token && userStr) {
      try {
        const parsedUser = JSON.parse(userStr);
        if (parsedUser.role === 'admin') {
          navigate("/admin/dashboard");
        } else {
          navigate("/dashboard");
        }
      } catch (e) {
        navigate("/dashboard");
      }
    }
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await loginUser(form.email, form.password);
      if (!response?.success) {
        setError(response?.message || "Invalid email or password. Please try again.");
        return;
      }

      login(response.user, response.token);
      if (response.user.role === "admin") {
        navigate("/admin/dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch {
      setError("Server connection failed. Check your internet and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full relative flex items-center justify-center bg-background overflow-hidden page-container">
      {/* Structural Minimalist Background */}
      <div className="fixed inset-0 -z-20 bg-[#020617]">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_20%_30%,rgba(249,115,22,0.05)_0%,transparent_50%),radial-gradient(circle_at_80%_70%,rgba(37,99,235,0.05)_0%,transparent_50%)]"></div>
      </div>

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 bg-card/40 backdrop-blur-3xl rounded-[3rem] border border-border shadow-[0_40px_100px_rgba(0,0,0,0.5)] overflow-hidden animate-fade-up relative z-10 m-4 sm:m-8">

        {/* Branding Pane (Desktop Only) */}
        <div className="hidden lg:flex flex-col justify-between p-16 bg-gradient-to-br from-primary/10 via-background to-blue-500/5 relative overflow-hidden border-r border-border">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-primary blur-[120px] rounded-full"></div>
          </div>

          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-3 group relative z-10"
          >
            <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="text-white font-black text-lg">BM</span>
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground tracking-tighter leading-none">BuildMate</h1>
              <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mt-1">Enterprise Solution</p>
            </div>
          </button>

          <div className="relative z-10">
            <h2 className="text-4xl font-black text-foreground tracking-tighter leading-[1.1] mb-6">Precision Core for <br /><span className="text-primary italic">Modern Infrastructure.</span></h2>
            <div className="space-y-6">
              {[
                "Real-time Phase Tracking",
                "Automated Financial Audits",
                "Verified Stakeholder Chain"
              ].map(item => (
                <div key={item} className="flex items-center gap-3 text-xs font-bold text-foreground-muted uppercase tracking-widest">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(249,115,22,0.8)]"></div>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.3em] relative z-10 opacity-40">BuildMate v2.4.0 • Trusted Architecture</p>
        </div>

        {/* Form Pane */}
        <div className="p-8 sm:p-16 flex flex-col justify-center">
          <div className="max-w-md mx-auto w-full">
            <div className="lg:hidden text-center mb-10">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 mx-auto mb-6">
                <ShieldCheckIcon className="w-8 h-8" />
              </div>
            </div>

            <div className="mb-10">
              <h3 className="text-3xl font-black text-foreground tracking-tighter mb-2">Initialize Session.</h3>
              <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] opacity-60">Authorized personnel only</p>
            </div>

            {loading && <Loading message="Authenticating..." />}
            {error && <ErrorNotification message={error} onClose={() => setError("")} />}

            <form onSubmit={handleLogin} className="space-y-6">
              {/* Email Input */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] ml-1">Email Address</label>
                <div className="relative group">
                  <EnvelopeIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                  <input
                    type="email"
                    name="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="email@example.com"
                    className="w-full pl-14 pr-6 py-4 bg-foreground/[0.03] border border-border rounded-2xl focus:border-primary/50 focus:bg-foreground/[0.05] outline-none transition-all font-medium text-sm"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em]">Password</label>
                  <Link to="/forgot-password" className="text-[10px] font-black text-primary/80 hover:text-primary transition-colors uppercase tracking-widest px-1">
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative group">
                  <LockClosedIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    required
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••••••"
                    className="w-full pl-14 pr-14 py-4 bg-foreground/[0.03] border border-border rounded-2xl focus:border-primary/50 focus:bg-foreground/[0.05] outline-none transition-all font-medium text-sm"
                  />
                  <button
                    type="button"
                    className="absolute right-5 top-1/2 -translate-y-1/2 p-2 text-foreground-muted hover:text-primary transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* UX Feature: Remember Me */}
              <div className="flex items-center gap-3 px-1">
                <label className="relative flex items-center cursor-pointer group">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={form.rememberMe}
                    onChange={handleChange}
                    className="sr-only peer"
                  />
                  <div className="w-4 h-4 rounded border border-border bg-foreground/[0.03] peer-checked:bg-primary peer-checked:border-primary transition-all flex items-center justify-center">
                    <div className="w-2 h-2 rounded-[1px] bg-white opacity-0 peer-checked:opacity-100 transition-opacity"></div>
                  </div>
                  <span className="ml-3 text-[10px] font-black text-foreground-muted uppercase tracking-widest group-hover:text-foreground transition-colors">Remember this device</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-5 bg-primary hover:bg-primary-dark text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-50 mt-4"
              >
                {loading ? "Verifying..." : <>Sign In <ArrowRightOnRectangleIcon className="w-5 h-5" /></>}
              </button>
            </form>

            <div className="mt-12 pt-8 border-t border-border/40 text-center flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="text-left">
                <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] mb-1">New to the platform?</p>
                <p className="text-xs font-bold text-foreground opacity-60">Access construction intelligence</p>
              </div>
              <button
                className="px-8 py-3 rounded-xl bg-foreground/5 border border-border text-primary font-black text-[10px] uppercase tracking-widest hover:border-primary/40 hover:bg-primary/5 transition-all whitespace-nowrap"
                onClick={() => navigate("/register")}
              >
                Register Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
