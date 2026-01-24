import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendOtp, verifyOtp, registerUser } from "../../services/authService.js";
import constructionImg from "../../assets/Construction.jpeg";
import {
  UserPlusIcon,
  ArrowRightIcon,
  ShieldCheckIcon,
  EnvelopeIcon,
  LockClosedIcon,
  ChevronLeftIcon,
  BuildingOfficeIcon,
  UserIcon
} from "@heroicons/react/24/outline";

function Register({ setUser }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "manager",
    company: "",
  });
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const sendOTP = async () => {
    setMessage({ type: "", text: "" });
    if (!form.email) return setMessage({ type: "error", text: "Please enter your email address" });

    setLoading(true);
    const res = await sendOtp(form.email, "register");
    setLoading(false);

    if (res.success) {
      setStep(2);
      setMessage({ type: "success", text: res.message });
    } else {
      setMessage({ type: "error", text: res.message });
    }
  };

  const verifyOTP = async () => {
    setMessage({ type: "", text: "" });
    if (!otp) return setMessage({ type: "error", text: "Please enter the verification code" });

    setLoading(true);
    const res = await verifyOtp(form.email, otp, "register");
    setLoading(false);

    if (res.success) {
      setStep(3);
      setMessage({ type: "success", text: res.message });
    } else {
      setMessage({ type: "error", text: res.message });
    }
  };

  const register = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (form.password !== form.confirmPassword) {
      return setMessage({ type: "error", text: "Passwords do not match" });
    }

    setLoading(true);
    const res = await registerUser(form);
    setLoading(false);

    if (!res.success) return setMessage({ type: "error", text: res.message });

    localStorage.setItem("token", res.token);
    localStorage.setItem("user", JSON.stringify(res.user));
    setUser?.(res.user);
    navigate("/dashboard");
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 bg-cover bg-center font-sans relative overflow-hidden"
      style={{
        backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.9)), url(${constructionImg})`,
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-accent/5 pointer-events-none"></div>

      <div className="w-full max-w-2xl card bg-[#0f172a]/60 backdrop-blur-3xl p-8 sm:p-12 border-white/5 shadow-2xl animate-scale-in relative z-10 text-center">

        {/* Navigation Button */}
        <button
          onClick={() => step > 1 ? setStep(step - 1) : navigate("/login")}
          className="absolute top-6 left-6 flex items-center gap-1.5 text-gray-500 hover:text-white transition-all group font-bold text-[10px] uppercase tracking-wider"
        >
          <ChevronLeftIcon className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          {step > 1 ? "Back" : "Login"}
        </button>

        <div className="flex justify-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner mt-4">
            <UserPlusIcon className="w-7 h-7" />
          </div>
        </div>

        <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Create Account</h2>
        <p className="text-gray-400 text-sm mb-10">
          {step === 1 && "We'll send a code to your email"}
          {step === 2 && "Check your email for the code"}
          {step === 3 && "Complete your profile"}
        </p>

        {message.text && (
          <div className={`mb-8 p-4 text-xs font-bold rounded-2xl border ${message.type === "error" ? "text-rose-400 bg-rose-500/10 border-rose-500/20" : "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
            } animate-fade-in flex items-center gap-3 justify-center`}>
            <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${message.type === 'error' ? 'bg-rose-500' : 'bg-emerald-500'}`}></div>
            {message.text}
          </div>
        )}

        {/* STEP 1: Email - Fixed icon spacing */}
        {step === 1 && (
          <div className="space-y-6 max-w-sm mx-auto">
            <div className="space-y-2 text-left">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 ml-1">Email Address</label>
              <div className="relative group">
                <EnvelopeIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                  type="email"
                  name="email"
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={handleChange}
                  className="w-full pl-20 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold text-sm placeholder:text-gray-600"
                />
              </div>
            </div>
            <button
              className="btn btn-primary w-full py-4 text-sm font-bold shadow-xl shadow-primary/10 flex items-center justify-center gap-2 group active:scale-[0.98] transition-transform"
              onClick={sendOTP}
              disabled={loading}
            >
              {loading ? "Sending..." : <>Continue <ArrowRightIcon className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
            </button>
          </div>
        )}

        {/* STEP 2: OTP - Fixed icon spacing */}
        {step === 2 && (
          <div className="space-y-6 max-w-sm mx-auto">
            <div className="space-y-2 text-left">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 ml-1">Verification Code</label>
              <div className="relative group">
                <ShieldCheckIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                  type="text"
                  placeholder="000000"
                  maxLength="6"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-20 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-bold text-base text-center tracking-[0.5em] placeholder:text-gray-600"
                />
              </div>
            </div>
            <button
              className="btn btn-primary w-full py-4 text-sm font-bold shadow-xl shadow-primary/10 flex items-center justify-center gap-2 group active:scale-[0.98] transition-transform"
              onClick={verifyOTP}
              disabled={loading}
            >
              {loading ? "Verifying..." : <>Verify Code <ArrowRightIcon className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
            </button>
          </div>
        )}

        {/* STEP 3: Full registration - Fixed icon spacing */}
        {step === 3 && (
          <form onSubmit={register} className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 ml-1">Full Name</label>
              <div className="relative group">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                  type="text"
                  name="name"
                  placeholder="Your name"
                  value={form.name}
                  onChange={handleChange}
                  className="w-full pl-14 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-semibold text-sm placeholder:text-gray-600"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 ml-1">Password</label>
              <div className="relative group">
                <LockClosedIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-semibold text-sm placeholder:text-gray-600"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 ml-1">Confirm Password</label>
              <div className="relative group">
                <LockClosedIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                  type="password"
                  name="confirmPassword"
                  placeholder="••••••••"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-semibold text-sm placeholder:text-gray-600"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 ml-1">Company</label>
              <div className="relative group">
                <BuildingOfficeIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                  type="text"
                  name="company"
                  placeholder="BuildMate Ltd."
                  value={form.company}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-semibold text-sm placeholder:text-gray-600"
                />
              </div>
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 ml-1">Role</label>
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                className="w-full px-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-bold text-xs uppercase appearance-none cursor-pointer"
              >
                <option value="manager" className="bg-gray-950">Project Manager</option>
                <option value="contractor" className="bg-gray-950">Contractor</option>
                <option value="engineer" className="bg-gray-950">Engineer</option>
                <option value="supplier" className="bg-gray-950">Supplier</option>
              </select>
            </div>
            <button
              type="submit"
              className="btn btn-primary w-full py-4 text-sm font-bold shadow-xl shadow-primary/10 md:col-span-2 mt-4 active:scale-[0.98] transition-transform"
              disabled={loading}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>
        )}

        <div className="mt-10 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Already have an account?{" "}
          <button
            className="text-primary font-bold hover:underline transition-all"
            onClick={() => navigate("/login")}
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
}

export default Register;
