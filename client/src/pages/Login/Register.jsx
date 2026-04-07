import React, { useState, useContext } from "react";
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
import { AuthContext } from "../../context/AuthContext.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";

function Register() {
  const { login } = useContext(AuthContext);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "client",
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

    login(res.user, res.token);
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

      <div className="w-full max-w-2xl card bg-[#0f172a]/60 backdrop-blur-3xl p-8 sm:p-12 border-border shadow-2xl animate-scale-in relative z-10 text-center">

        {/* Navigation Button */}
        <button
          onClick={() => step > 1 ? setStep(step - 1) : navigate("/login")}
          className="absolute top-6 left-6 flex items-center gap-1.5 text-foreground-muted hover:text-foreground transition-all group font-bold text-[10px] uppercase tracking-wider"
        >
          <ChevronLeftIcon className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          {step > 1 ? "Back" : "Login"}
        </button>

        <div className="flex justify-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner mt-4">
            <UserPlusIcon className="w-7 h-7" />
          </div>
        </div>

        <h2 className="text-3xl font-bold text-foreground mb-2 tracking-tight">Create Account</h2>
        <p className="text-foreground-muted text-sm mb-10">
          {step === 1 && "We'll send a code to your email"}
          {step === 2 && "Check your email for the code"}
          {step === 3 && "Complete your profile"}
        </p>

        {loading && <Loading message={
          step === 1 ? "Sending Verification Code..." :
            step === 2 ? "Verifying Code..." :
              "Creating Your Account..."
        } />}

        {message.text && message.type === "error" && (
          <ErrorNotification message={message.text} onClose={() => setMessage({ ...message, text: "" })} />
        )}

        {message.text && message.type === "success" && (
          <SuccessNotification message={message.text} onClose={() => setMessage({ ...message, text: "" })} />
        )}

        {/* STEP 1: Email - Fixed icon spacing */}
        {step === 1 && (
          <div className="space-y-6 max-w-sm mx-auto">
            <div className="space-y-2 text-left">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted ml-1">Email Address</label>
              <div className="relative group">
                {!form.email && (
                  <EnvelopeIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                )}
                <input
                  type="email"
                  name="email"
                  placeholder="       you@company.com"
                  value={form.email}
                  onChange={handleChange}
                  className={`w-full ${!form.email ? 'pl-12' : 'pl-4'} pr-4 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold text-sm placeholder:text-gray-600`}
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
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted ml-1">Verification Code</label>
              <div className="relative group">
                {!otp && (
                  <ShieldCheckIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                )}
                <input
                  type="text"
                  placeholder="000000"
                  maxLength="6"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className={`w-full ${!otp ? 'pl-12' : 'pl-4'} pr-4 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-bold text-base text-center tracking-[0.5em] placeholder:text-gray-600`}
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
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted ml-1">Full Name</label>
              <div className="relative group">
                {!form.name && (
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                )}
                <input
                  type="text"
                  name="name"
                  placeholder="       Your name"
                  value={form.name}
                  onChange={handleChange}
                  className={`w-full ${!form.name ? 'pl-12' : 'pl-4'} pr-4 py-3.5 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-semibold text-sm placeholder:text-gray-600`}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted ml-1">Password</label>
              <div className="relative group">
                {!form.password && (
                  <LockClosedIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                )}
                <input
                  type="password"
                  name="password"
                  placeholder="       •••••••"
                  value={form.password}
                  onChange={handleChange}
                  className={`w-full ${!form.password ? 'pl-12' : 'pl-4'} pr-4 py-3.5 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-semibold text-sm placeholder:text-gray-600`}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted ml-1">Confirm Password</label>
              <div className="relative group">
                {!form.confirmPassword && (
                  <LockClosedIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                )}
                <input
                  type="password"
                  name="confirmPassword"
                  placeholder="       •••••••"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  className={`w-full ${!form.confirmPassword ? 'pl-12' : 'pl-4'} pr-4 py-3.5 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-semibold text-sm placeholder:text-gray-600`}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted ml-1">Company</label>
              <div className="relative group">
                {!form.company && (
                  <BuildingOfficeIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                )}
                <input
                  type="text"
                  name="company"
                  placeholder="       Example Company Ltd."
                  value={form.company}
                  onChange={handleChange}
                  className={`w-full ${!form.company ? 'pl-12' : 'pl-4'} pr-4 py-3.5 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-semibold text-sm placeholder:text-gray-600`}
                />
              </div>
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted ml-1">Role</label>
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                className="w-full px-4 py-3.5 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-bold text-xs uppercase appearance-none cursor-pointer"
              >
                <option value="project_manager" className="bg-gray-950">Project Manager</option>
                <option value="client" className="bg-gray-950">User/Client</option>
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

        <div className="mt-10 text-center text-xs font-semibold text-foreground-muted uppercase tracking-wide">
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
