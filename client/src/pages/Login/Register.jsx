import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { registerUser } from "../../services/authService.js";
import constructionImg from "../../assets/Construction.jpeg";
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
    <div
  className="flex justify-start items-center h-screen bg-cover bg-center font-['Roboto'] pl-[5%]"
  style={{
    backgroundImage: `linear-gradient(135deg, rgba(0,0,0,0.65), rgba(0,0,0,0.65)), url(${constructionImg})`,
  }}
>
      <div className="w-[50%] max-w-[600px] flex justify-center items-center">
        <div className="bg-[rgba(20,20,20,0.75)] backdrop-blur-[12px] p-12 rounded-[var(--radius)] shadow-[0_15px_25px_rgba(0,0,0,0.15)] w-full max-w-[550px] transition-all duration-300 hover:-translate-y-[5px] hover:shadow-[0_20px_40px_rgba(0,0,0,0.25)] text-center">
          <h2 className="text-[2.5rem] font-bold mb-8 text-[var(--foreground)] uppercase tracking-[1px]">Register</h2>

          {error && (
            <p className="text-[#ff4d4d] mb-4 p-2 rounded-[var(--radius)] bg-[rgba(255,77,77,0.1)] text-center animate-[fadeIn_0.4s_ease-in-out]">
              {error}
            </p>
          )}

          <form onSubmit={handleRegister}>
            {/* Grid for inputs: 2 per row */}
            <div className="flex flex-wrap gap-6">
              <div className="flex-1 min-w-[calc(50%-0.75rem)] flex flex-col">
                <label htmlFor="name" className="font-semibold mb-2 text-[var(--foreground)] text-left text-[0.95rem] transition-colors duration-300">
                  Name
                </label>
                <input
                  type="text"
                  name="name"
                  id="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Full Name"
                  required
                  className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-[0.95rem] mb-4 transition-all duration-300 focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_8px_rgba(251,146,60,0.5)] focus:scale-[1.02]"
                />
              </div>

              <div className="flex-1 min-w-[calc(50%-0.75rem)] flex flex-col">
                <label htmlFor="email" className="font-semibold mb-2 text-[var(--foreground)] text-left text-[0.95rem] transition-colors duration-300">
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

              <div className="flex-1 min-w-[calc(50%-0.75rem)] flex flex-col">
                <label htmlFor="password" className="font-semibold mb-2 text-[var(--foreground)] text-left text-[0.95rem] transition-colors duration-300">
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

              <div className="flex-1 min-w-[calc(50%-0.75rem)] flex flex-col">
                <label htmlFor="confirmPassword" className="font-semibold mb-2 text-[var(--foreground)] text-left text-[0.95rem] transition-colors duration-300">
                  Confirm Password
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  id="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="********"
                  required
                  className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-[0.95rem] mb-4 transition-all duration-300 focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_8px_rgba(251,146,60,0.5)] focus:scale-[1.02]"
                />
              </div>

              <div className="flex-1 min-w-[calc(50%-0.75rem)] flex flex-col">
                <label htmlFor="role" className="font-semibold mb-2 text-[var(--foreground)] text-left text-[0.95rem] transition-colors duration-300">
                  Role
                </label>
                <select
                  name="role"
                  id="role"
                  value={form.role}
                  onChange={handleChange}
                  className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-[0.95rem] mb-4 transition-all duration-300 focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_8px_rgba(251,146,60,0.5)] focus:scale-[1.02]"
                >
                  <option value="owner">Owner</option>
                  <option value="contractor">Contractor</option>
                  <option value="engineer">Engineer</option>
                  <option value="supplier">Supplier</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="flex-1 min-w-[calc(50%-0.75rem)] flex flex-col">
                <label htmlFor="company" className="font-semibold mb-2 text-[var(--foreground)] text-left text-[0.95rem] transition-colors duration-300">
                  Company (Optional)
                </label>
                <input
                  type="text"
                  name="company"
                  id="company"
                  value={form.company}
                  onChange={handleChange}
                  placeholder="Company Name"
                  className="w-full p-[0.9rem_1rem] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-[0.95rem] mb-4 transition-all duration-300 focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_8px_rgba(251,146,60,0.5)] focus:scale-[1.02]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full p-4 text-[1.125rem] font-semibold rounded-[var(--radius)] cursor-pointer bg-[var(--accent)] text-white border-none transition-all duration-300 mt-4 hover:bg-[#f97316] hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_6px_15px_rgba(0,0,0,0.25)]"
            >
              Register
            </button>
          </form>

          <p className="mt-6 text-base text-[#aaa]">
            Already have an account?{" "}
            <a href="/login" className="text-[var(--accent)] font-semibold no-underline hover:underline">
              Login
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

export default Register;
