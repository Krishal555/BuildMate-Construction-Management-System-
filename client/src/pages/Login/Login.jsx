import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../../services/authService.js";
import constructionImg from "../../assets/Construction.jpeg";

function Login({ setUser }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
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
      className="min-h-screen flex items-center justify-center px-4 bg-cover bg-center font-['Roboto']"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(0,0,0,0.7), rgba(0,0,0,0.7)), url(${constructionImg})`,
      }}
    >
      <div className="w-full max-w-md bg-[rgba(20,20,20,0.8)] backdrop-blur-xl p-8 rounded-[var(--radius)] shadow-xl animate-fade-in">
        
        {/* Back Button */}
        <button
          onClick={() => navigate("/")}
          className="
            mb-6 flex items-center 
            text-[var(--accent)] font-medium 
            hover:text-white hover:bg-[rgba(37,99,235,0.2)] 
            focus:text-white focus:bg-[rgba(37,99,235,0.2)] 
            focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-1
            rounded-md px-3 py-2 transition-all duration-200
            animate-slideUp
            cursor-pointer
          "
        >
          ← 
        </button>

        {/* Welcome Heading */}
        <h1 className="text-3xl font-extrabold text-center mb-6">
          Welcome Back
        </h1>

        {error && (
          <div className="mb-4 p-3 text-sm text-red-400 bg-red-500/10 rounded-md animate-fade-in">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block mb-1 font-medium">Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
              className="w-full p-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)] transition-all duration-200"
            />
          </div>

          <div>
            <label className="block mb-1 font-medium">Password</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="********"
              required
              className="w-full p-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)] transition-all duration-200"
            />
            <p
              className="mt-1 text-right text-sm text-[var(--accent)] cursor-pointer hover:underline transition-all duration-200"
              onClick={() => navigate("/forgot-password")}
            >
              Forgot password?
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-accent w-full"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-400">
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
