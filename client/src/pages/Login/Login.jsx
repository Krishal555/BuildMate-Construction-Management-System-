import React, { useState, useEffect, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../../services/authService.js";
import {
  EyeIcon,
  EyeSlashIcon,
  EnvelopeIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import { AuthContext } from "../../context/AuthContext.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import Input from "../../components/ui/Input.jsx";
import Button from "../../components/ui/Button.jsx";
import AuthLayout from "../../components/auth/AuthLayout.jsx";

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
    <AuthLayout
      title="Sign in to your workspace"
      subtitle="Enter your credentials to access your BuildMate dashboard."
      showLogo={true}
      onBack={() => navigate("/")}
      backLabel="Back to Landing Page"
      backgroundImage="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=1600&auto=format&fit=crop"
    >
      {loading && <Loading message="Authenticating..." />}
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}

      <form onSubmit={handleLogin} className="space-y-5 animate-fadeIn">
        {/* Email Input */}
        <Input
          type="email"
          name="email"
          label="Email Address"
          required
          value={form.email}
          onChange={handleChange}
          placeholder="email@example.com"
          iconLeft={<EnvelopeIcon className="w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />}
          className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 placeholder:text-slate-500 rounded-xl"
        />

        {/* Password Input */}
        <Input
          type={showPassword ? "text" : "password"}
          name="password"
          label="Password"
          required
          value={form.password}
          onChange={handleChange}
          placeholder="••••••••••••"
          iconLeft={<LockClosedIcon className="w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />}
          iconRight={
            <button
              type="button"
              className="p-1 text-slate-400 hover:text-white transition-colors"
              onClick={() => setShowPassword(!showPassword)}
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
            </button>
          }
          className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 placeholder:text-slate-500 rounded-xl"
        />

        {/* Remember Me & Forgot Password */}
        <div className="flex items-center justify-between pt-1">
          <label className="relative flex items-center cursor-pointer group select-none">
            <input
              type="checkbox"
              name="rememberMe"
              checked={form.rememberMe}
              onChange={handleChange}
              className="sr-only peer"
            />
            <div className="w-4 h-4 rounded border border-white/10 bg-slate-950/60 peer-checked:bg-primary peer-checked:border-primary transition-all flex items-center justify-center">
              <svg className="w-2.5 h-2.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="ml-2 text-xs text-slate-400 group-hover:text-slate-200 transition-colors">Remember this device</span>
          </label>

          <Link to="/forgot-password" className="text-xs font-semibold text-primary hover:text-primary-hover transition-colors">
            Forgot Password?
          </Link>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          loading={loading}
          disabled={loading}
          className="w-full mt-2 py-3 rounded-xl shadow-lg shadow-primary/20 text-xs font-black uppercase tracking-[0.2em] transform active:scale-98 transition-all"
        >
          Sign In
        </Button>
      </form>

      {/* Footer Registration Link */}
      <div className="mt-8 pt-6 border-t border-white/[0.06] text-center">
        <p className="text-xs text-slate-400">
          New to the platform?{" "}
          <Link to="/register" className="font-semibold text-primary hover:text-primary-hover transition-colors">
            Register Account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

export default Login;

