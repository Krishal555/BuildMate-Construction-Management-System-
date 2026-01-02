import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendOtp, verifyOtp, registerUser } from "../../services/authService.js";
import constructionImg from "../../assets/Construction.jpeg";

function Register({ setUser }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "owner",
    company: "",
  });
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1);
  const [message, setMessage] = useState({ type: "", text: "" }); 
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  // STEP 1: Send OTP for registration
  const sendOTP = async () => {
    if (!form.email)
      return setMessage({ type: "error", text: "Enter email first." });

    setLoading(true);
    const res = await sendOtp(form.email, "register"); // ✅ explicitly pass type
    setLoading(false);

    if (res.success) {
      setStep(2);
      setMessage({ type: "success", text: res.message });
    } else {
      setMessage({ type: "error", text: res.message });
    }
  };

  // STEP 2: Verify OTP
  const verifyOTP = async () => {
    if (!otp) return setMessage({ type: "error", text: "Enter the OTP." });

    setLoading(true);
    const res = await verifyOtp(form.email, otp, "register"); // ✅ explicitly pass type
    setLoading(false);

    if (res.success) {
      setStep(3);
      setMessage({ type: "success", text: res.message });
    } else {
      setMessage({ type: "error", text: res.message });
    }
  };

  // STEP 3: Complete Registration
  const register = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      return setMessage({ type: "error", text: "Passwords do not match." });
    }

    setLoading(true);
    const res = await registerUser(form);
    setLoading(false);

    if (!res.success) return setMessage({ type: "error", text: res.message });

    localStorage.setItem("token", res.token);
    localStorage.setItem("user", JSON.stringify(res.user));
    setUser?.(res.user);
    setMessage({ type: "success", text: "Registration successful!" });
    navigate("/dashboard");
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 bg-cover bg-center"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(0,0,0,0.7), rgba(0,0,0,0.7)), url(${constructionImg})`,
      }}
    >
      <div className="w-full max-w-lg bg-[rgba(20,20,20,0.85)] backdrop-blur-xl p-8 rounded-[var(--radius)] shadow-xl animate-fade-in">
        <h1 className="text-3xl font-extrabold text-center mb-6">Create Account</h1>

        {message.text && (
          <div
            className={`mb-4 p-3 text-sm rounded-md ${
              message.type === "error" ? "text-red-400 bg-red-500/10" : "text-green-400 bg-green-500/10"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* STEP 1: Email */}
        {step === 1 && (
          <>
            <input
              type="email"
              name="email"
              placeholder="Email address"
              value={form.email}
              onChange={handleChange}
              className="w-full p-3 rounded-md mb-4 bg-gray-900 text-white"
            />
            <button
              className="btn-accent w-full"
              onClick={sendOTP}
              disabled={loading}
            >
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </>
        )}

        {/* STEP 2: OTP */}
        {step === 2 && (
          <>
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full p-3 rounded-md mb-4 bg-gray-900 text-white"
            />
            <button
              className="btn-accent w-full"
              onClick={verifyOTP}
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </>
        )}

        {/* STEP 3: Full registration form */}
        {step === 3 && (
          <form onSubmit={register} className="space-y-4">
            <input
              name="name"
              placeholder="Full name"
              onChange={handleChange}
              className="w-full p-3 rounded-md bg-gray-900 text-white"
            />
            <input
              type="password"
              name="password"
              placeholder="Password"
              onChange={handleChange}
              className="w-full p-3 rounded-md bg-gray-900 text-white"
            />
            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm password"
              onChange={handleChange}
              className="w-full p-3 rounded-md bg-gray-900 text-white"
            />
            <select
              name="role"
              onChange={handleChange}
              className="w-full p-3 rounded-md bg-gray-900 text-white"
            >
              <option value="owner">Owner</option>
              <option value="contractor">Contractor</option>
              <option value="engineer">Engineer</option>
              <option value="supplier">Supplier</option>
            </select>
            <input
              name="company"
              placeholder="Company (optional)"
              onChange={handleChange}
              className="w-full p-3 rounded-md bg-gray-900 text-white"
            />
            <button type="submit" className="btn-accent w-full" disabled={loading}>
              {loading ? "Registering..." : "Register"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-gray-400">
          Already have an account?{" "}
          <span
            className="text-[var(--accent)] cursor-pointer hover:underline"
            onClick={() => navigate("/login")}
          >
            Login
          </span>
        </p>
      </div>
    </div>
  );
}

export default Register;
