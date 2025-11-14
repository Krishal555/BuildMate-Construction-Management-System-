import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../styles/register.css";
import { registerUser } from "../../services/authService.js";

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "owner",
    company: "",
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match!");
      return;
    }

    try {
      const response = await registerUser({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        company: form.company,
      });

      if (!response.success) {
        setError(response.message || "Registration failed. Please try again.");
        return;
      }

      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));

      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Server error. Please try again.");
    }
  };

  const handleBack = () => {
    navigate("/"); // Navigate to the landing page
  };

  return (
    <div className="auth-container">
      <div className="auth-form-wrapper">
        <div className="auth-card">
          <h2 className="auth-title">Register</h2>

          {error && <p className="auth-error">{error}</p>}

          <form onSubmit={handleRegister}>
            {/* Grid for inputs: 2 per row */}
            <div className="input-grid">
              <div className="form-group">
                <label htmlFor="name">Name</label>
                <input
                  type="text"
                  name="name"
                  id="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Full Name"
                  required
                  className="input-field"
                />
              </div>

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

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  id="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="********"
                  required
                  className="input-field"
                />
              </div>

              <div className="form-group">
                <label htmlFor="role">Role</label>
                <select
                  name="role"
                  id="role"
                  value={form.role}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="owner">Owner</option>
                  <option value="contractor">Contractor</option>
                  <option value="engineer">Engineer</option>
                  <option value="supplier">Supplier</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="company">Company (Optional)</label>
                <input
                  type="text"
                  name="company"
                  id="company"
                  value={form.company}
                  onChange={handleChange}
                  placeholder="Company Name"
                  className="input-field"
                />
              </div>
            </div>

            <button type="submit" className="btn-accent">
              Register
            </button>
          </form>

          <p className="auth-bottom-text">
            Already have an account? <a href="/login">Login</a>
          </p>

          <button className="btn-back" onClick={handleBack}>
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}

export default Register;
