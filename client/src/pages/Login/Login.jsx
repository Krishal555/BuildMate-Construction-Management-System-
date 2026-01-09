import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../../services/authService.js";
import constructionImg from "../../assets/Construction.jpeg";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";

function Login({ setUser }) {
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
        setError(response?.message || "Invalid credentials");
        return;
      }

      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
      setUser?.(response.user);
      navigate("/dashboard");
    } catch {
      setError("Server error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 bg-cover bg-center font-['Roboto']"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(0,0,0,0.7), rgba(0,0,0,0.7)), url(${constructionImg})`,
      }}
    >
      <div className="w-full max-w-md bg-[rgba(20,20,20,0.85)] backdrop-blur-xl p-10 rounded-2xl shadow-2xl animate-fade-in">

        {/* Back Button */}
        <div className="mb-6">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-[var(--accent)] font-medium hover:text-white hover:bg-[rgba(37,99,235,0.2)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-1 rounded-lg px-3 py-2 transition-all duration-200"
          >
            <span className="text-xl">←</span>
            <span className="text-sm sm:text-base">Back to Home</span>
          </button>
        </div>

        {/* Heading */}
        <h1 className="text-3xl sm:text-4xl font-extrabold text-center text-[var(--foreground)] mb-8 leading-snug animate-fade-in-up">
          Welcome Back
        </h1>

        {/* Error Message */}
        {error && (
          <div className="mb-5 p-3 text-sm text-red-400 bg-red-500/10 rounded-lg animate-fade-in">
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-6">
          {/* Email */}
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Email"
            className="w-full p-4 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-all duration-200"
          />

          {/* Password */}
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Password"
              className="w-full p-4 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-all duration-200"
            />
            <span
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer hover:text-[var(--accent)] transition-colors duration-200"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeSlashIcon className="w-5 h-5" />
              ) : (
                <EyeIcon className="w-5 h-5" />
              )}
            </span>
          </div>

          {/* Forgot Password */}
          <p
            className="text-right text-sm text-[var(--accent)] cursor-pointer hover:underline transition-all duration-200"
            onClick={() => navigate("/forgot-password")}
          >
            Forgot password?
          </p>

          {/* Login Button - uses global CSS class */}
          <button type="submit" disabled={loading} className="btn btn-accent w-full">
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* Footer */}
        <p className="mt-8 text-center text-sm text-gray-400 animate-fade-in-up">
          Don’t have an account?{" "}
          <span
            className="text-[var(--accent)] cursor-pointer hover:underline transition-all duration-200"
            onClick={() => navigate("/register")}
          >
            Register
          </span>
        </p>
      </div>
    </div>
  );
}

export default Login;
