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

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await loginUser(form.email, form.password);
      if (!response || !response.success) {
        setError(response?.message || "Invalid login credentials");
        setLoading(false);
        return;
      }

      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
      if (setUser) setUser(response.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Server error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => navigate("/");

  return (
    <div
      className="flex justify-start items-center h-screen bg-cover bg-center font-['Roboto'] pl-[5%]"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(0,0,0,0.65), rgba(0,0,0,0.65)), url(${constructionImg})`,
      }}
    >
      <div className="w-[50%] max-w-[600px] flex justify-center items-center">
        <div className="bg-[rgba(20,20,20,0.75)] backdrop-blur-[12px] p-12 rounded-[var(--radius)] shadow-[0_15px_25px_rgba(0,0,0,0.15)] w-full max-w-[550px] transition-all duration-300 hover:-translate-y-[5px] hover:shadow-[0_20px_40px_rgba(0,0,0,0.25)] text-center">
          <h2 className="text-[2.5rem] font-bold mb-8 text-[var(--foreground)] uppercase tracking-[1px]">
            Login
          </h2>

          {error && (
            <p className="text-[#ff4d4d] mb-4 p-2 rounded-[var(--radius)] bg-[rgba(255,77,77,0.1)] text-center animate-[fadeIn_0.4s_ease-in-out]">
              {error}
            </p>
          )}

          <form onSubmit={handleLogin}>
            <div className="flex flex-wrap gap-6">
              <div className="flex-1 min-w-[100%] flex flex-col">
                <label
                  htmlFor="email"
                  className="font-semibold mb-2 text-[var(--foreground)] text-left text-[0.95rem] transition-colors duration-300"
                >
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  id="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                  className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-[0.95rem] mb-4 transition-all duration-300 focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_8px_rgba(251,146,60,0.5)] focus:scale-[1.02]"
                />
              </div>

              <div className="flex-1 min-w-[100%] flex flex-col">
                <label
                  htmlFor="password"
                  className="font-semibold mb-2 text-[var(--foreground)] text-left text-[0.95rem] transition-colors duration-300"
                >
                  Password
                </label>
                <input
                  type="password"
                  name="password"
                  id="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="********"
                  required
                  className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-[0.95rem] mb-4 transition-all duration-300 focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_8px_rgba(251,146,60,0.5)] focus:scale-[1.02]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full p-4 text-[1.125rem] font-semibold rounded-[var(--radius)] cursor-pointer bg-[var(--accent)] text-white border-none transition-all duration-300 mt-4 hover:bg-[#f97316] hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_6px_15px_rgba(0,0,0,0.25)]"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="mt-6 text-base text-[#aaa]">
            Don’t have an account?{" "}
            <a
              href="/register"
              className="text-[var(--accent)] font-semibold no-underline hover:underline"
            >
              Register
            </a>
          </p>

          <button
            className="p-[0.75rem_1.5rem] bg-transparent text-[var(--accent)] border-2 border-[var(--accent)] rounded-[var(--radius)] cursor-pointer w-full mt-4 transition-all duration-300 hover:bg-[var(--accent)] hover:text-[var(--background)] hover:-translate-y-1"
            onClick={handleBack}
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}

export default Login;
