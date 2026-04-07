import React, { useState, useEffect, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../../services/authService.js";
import constructionImg from "../../assets/Construction.jpeg";
import {
  EyeIcon,
  EyeSlashIcon,
  EnvelopeIcon,
  LockClosedIcon,
  ArrowRightOnRectangleIcon,
  ChevronLeftIcon
} from "@heroicons/react/24/outline";
import { AuthContext } from "../../context/AuthContext.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";

function Login() {
  const { login } = useContext(AuthContext);
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");
    if (token && user) navigate("/dashboard");
  }, [navigate]);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await loginUser(form.email, form.password);
      if (!response?.success) {
        setError(response?.message || "Invalid email or password");
        return;
      }

      login(response.user, response.token);
      navigate("/dashboard");
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 bg-cover bg-center font-sans relative overflow-hidden"
      style={{
        backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.9)), url(${constructionImg})`,
      }}
    >
      {/* Subtle background overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-accent/5 pointer-events-none"></div>

      <div className="w-full max-w-md card bg-[#0f172a]/60 backdrop-blur-3xl p-8 sm:p-12 border-border shadow-2xl animate-scale-in relative z-10 text-center">

        {/* Back Button */}
        <button
          onClick={() => navigate("/")}
          className="absolute top-6 left-6 flex items-center gap-1.5 text-foreground-muted hover:text-foreground transition-all group font-bold text-[10px] uppercase tracking-wider"
        >
          <ChevronLeftIcon className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          Back
        </button>

        {/* Brand Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner mt-4">
            <ArrowRightOnRectangleIcon className="w-7 h-7" />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-foreground mb-2 tracking-tight">Welcome Back</h1>
        <p className="text-foreground-muted text-sm mb-10">Sign in to your account</p>

        {loading && <Loading message="Authenticating..." />}
        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        <form onSubmit={handleLogin} className="space-y-6 text-left">
          {/* Email Input */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-[0.2em] ml-1">Email Address</label>
            <div className="relative group">
              {!form.email && (
                <EnvelopeIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
              )}
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="       you@company.com"
                className={`w-full ${!form.email ? 'pl-12' : 'pl-4'} pr-4 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold text-sm placeholder:text-gray-600`}
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="space-y-2">
            <div className="flex justify-between items-center px-1">
              <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-[0.2em]">Password</label>
              <Link to="/forgot-password" className="text-[10px] font-bold text-primary/80 hover:text-primary hover:underline transition-colors uppercase tracking-wider">
                Forgot Password?
              </Link>
            </div>
            <div className="relative group">
              {!form.password && (
                <LockClosedIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
              )}
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                required
                value={form.password}
                onChange={handleChange}
                placeholder="       Enter your password"
                className={`w-full ${!form.password ? 'pl-12' : 'pl-4'} pr-14 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold text-sm placeholder:text-gray-600`}
              />
              <button
                type="button"
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-foreground-muted hover:text-foreground transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full py-4 text-sm font-bold shadow-xl shadow-primary/10 mt-2 flex items-center justify-center gap-2 group active:scale-[0.98] transition-transform"
          >
            {loading ? "Signing in..." : <>Sign In <ArrowRightOnRectangleIcon className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
          </button>
        </form>

        <p className="mt-10 text-center text-xs font-semibold text-foreground-muted uppercase tracking-wide">
          Need an account?{" "}
          <button
            className="text-primary font-bold hover:underline transition-all"
            onClick={() => navigate("/register")}
          >
            Sign Up
          </button>
        </p>
      </div>
    </div>
  );
}

export default Login;
