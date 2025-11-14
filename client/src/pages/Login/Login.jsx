// src/pages/Login/Login.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../styles/login.css";
import { loginUser } from "../../services/authService.js";

function Login({ setUser }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await loginUser(form.email, form.password);

      if (!response.success) {
        setError(response.message);
        return;
      }

      // Save token and user in localStorage
      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));

      // Update App state
      if (setUser) setUser(response.user);

      // Redirect to dashboard
      navigate("/dashboard");
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message || "Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/"); // Navigate to landing page
  };

  return (
    <div className="auth-container">
      <div className="auth-form-wrapper">
        <div className="auth-card">
          <h2 className="auth-title">Login</h2>

          {error && <p className="auth-error">{error}</p>}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                name="email"
                id="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
                className="input-field"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                name="password"
                id="password"
                value={form.password}
                onChange={handleChange}
                placeholder="********"
                required
                className="input-field"
              />
            </div>

            <button type="submit" className="btn-accent" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="auth-bottom-text">
            Don't have an account? <a href="/register">Register</a>
          </p>

          <button className="btn-back" onClick={handleBack}>
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}

export default Login;
