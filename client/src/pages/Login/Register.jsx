import React, { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { sendOtp, verifyOtp, registerUser } from "../../services/authService.js";
import {
  ShieldCheckIcon,
  EnvelopeIcon,
  LockClosedIcon,
  BuildingOfficeIcon,
  UserIcon,
  PhoneIcon,
  PhotoIcon,
  IdentificationIcon,
  EyeIcon,
  EyeSlashIcon
} from "@heroicons/react/24/outline";
import { AuthContext } from "../../context/AuthContext.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import Input from "../../components/ui/Input.jsx";
import Button from "../../components/ui/Button.jsx";
import AuthLayout from "../../components/auth/AuthLayout.jsx";

const Register = () => {
  const { login } = useContext(AuthContext);
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [photoPreview, setPhotoPreview] = useState(null);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "client",
    phone: "",
    otp: "",
    company: "",
    panNumber: "",
    photo: null
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setForm({ ...form, photo: file });
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await sendOtp(form.email);
      if (res.success) setStep(2);
      else setError(res.message);
    } catch {
      setError("Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await verifyOtp(form.email, form.otp);
      if (res.success) setStep(3);
      else setError(res.message);
    } catch {
      setError("Invalid OTP. Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const register = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await registerUser({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        company: form.company,
        phoneNumber: form.phone,
        certificationPhoto: form.photo,
        panNumber: form.panNumber,
      });
      if (res.success) {
        setSuccess("Account initialized successfully!");
        setTimeout(() => {
          login(res.user, res.token);
          navigate("/dashboard");
        }, 1500);
      } else {
        setError(res.message);
      }
    } catch {
      setError("Registration failed. Please check your inputs.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={
        step === 1
          ? "Create account"
          : step === 2
            ? "Verification required"
            : "Complete onboarding"
      }
      subtitle={
        step === 1
          ? "Join Nepal's digital construction workspace."
          : step === 2
            ? `We've sent a 6-digit security code to ${form.email}.`
            : "Fill in workspace profile details to initialize access."
      }
      step={step}
      maxSteps={3}
      onBack={step > 1 ? () => setStep(step - 1) : () => navigate("/login")}
      backLabel={step > 1 ? "Previous Step" : "Back to Login"}
      showLogo={true}
      className={step === 3 && form.role !== "client" ? "!max-w-[560px]" : ""}
      backgroundImage="https://images.unsplash.com/photo-1504307651254-35680f356dfd?q=80&w=1600&auto=format&fit=crop"
    >
      {loading && <Loading message="Processing..." />}
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {success && <SuccessNotification message={success} />}

      {/* STEP 1: Email Identification */}
      {step === 1 && (
        <form onSubmit={handleSendOtp} className="space-y-6 animate-fadeIn">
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

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 select-none">
              Workspace Role
            </label>
            <div className="grid grid-cols-2 gap-3">
              {["client", "contractor", "engineer", "supplier"].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setForm({ ...form, role: r })}
                  className={`px-3 py-3 rounded-xl border text-[10px] uppercase tracking-widest font-black transition-all duration-300 ${form.role === r
                    ? "bg-primary border-primary text-white shadow-lg shadow-primary/25 scale-[1.02] z-10"
                    : "bg-slate-900/50 border-white/[0.08] text-slate-400 hover:text-white hover:border-white/20"
                    }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            loading={loading}
            disabled={loading}
            className="w-full mt-2 py-3 rounded-xl shadow-lg shadow-primary/20 text-xs font-black uppercase tracking-[0.2em] transform active:scale-98 transition-all"
          >
            Send Verification Code
          </Button>
        </form>
      )}

      {/* STEP 2: OTP Verification */}
      {step === 2 && (
        <form onSubmit={handleVerifyOtp} className="space-y-6 animate-fadeIn">
          <Input
            type="text"
            name="otp"
            label="6-Digit Verification Code"
            required
            value={form.otp}
            onChange={handleChange}
            placeholder="0 0 0 0 0 0"
            iconLeft={<ShieldCheckIcon className="w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />}
            className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 placeholder:text-slate-500 rounded-xl text-center text-lg font-black tracking-[0.3em]"
          />

          <Button
            type="submit"
            loading={loading}
            disabled={loading}
            className="w-full mt-2 py-3 rounded-xl shadow-lg shadow-primary/20 text-xs font-black uppercase tracking-[0.2em] transform active:scale-98 transition-all"
          >
            Verify & Continue
          </Button>
        </form>
      )}

      {/* STEP 3: Detailed Profile */}
      {step === 3 && (
        <form onSubmit={register} className="space-y-5 animate-fadeIn">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Full Name"
                name="name"
                required
                value={form.name}
                onChange={handleChange}
                placeholder="First Last"
                iconLeft={<UserIcon className="w-4 h-4 text-slate-400" />}
                className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 rounded-xl"
              />
            </div>

            <Input
              type={showPassword ? "text" : "password"}
              label="Password"
              name="password"
              required
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••••••"
              iconLeft={<LockClosedIcon className="w-4 h-4 text-slate-400" />}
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
              className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 rounded-xl"
            />

            <Input
              type="text"
              label="Phone Number"
              name="phone"
              required
              value={form.phone}
              onChange={handleChange}
              placeholder="+977-XXXXXXXXXX"
              iconLeft={<PhoneIcon className="w-4 h-4 text-slate-400" />}
              className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 rounded-xl"
            />

            {form.role !== "client" && (
              <>
                <Input
                  label="Company / Organization"
                  name="company"
                  value={form.company}
                  onChange={handleChange}
                  placeholder="Business Name"
                  iconLeft={<BuildingOfficeIcon className="w-4 h-4 text-slate-400" />}
                  className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 rounded-xl"
                />

                <Input
                  label="PAN Number"
                  name="panNumber"
                  value={form.panNumber}
                  onChange={handleChange}
                  placeholder="Digital ID"
                  iconLeft={<IdentificationIcon className="w-4 h-4 text-slate-400" />}
                  className="w-full bg-slate-900/50 border-white/[0.08] text-white focus:bg-slate-900 focus:border-primary/60 rounded-xl"
                />

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 select-none mb-1.5 block">
                    Professional Certification
                  </label>
                  <label className="group relative flex flex-col items-center justify-center w-full h-36 bg-slate-900/30 border-2 border-dashed border-white/[0.08] rounded-2xl hover:bg-slate-900/50 hover:border-primary/50 transition-all duration-300 cursor-pointer overflow-hidden">
                    <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover animate-zoomIn" />
                    ) : (
                      <div className="text-center p-4">
                        <PhotoIcon className="w-8 h-8 text-slate-400 group-hover:text-primary transition-colors duration-300 mx-auto mb-1.5" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-slate-200 transition-colors duration-300">
                          Upload ID or pan document
                        </span>
                      </div>
                    )}
                  </label>
                </div>
              </>
            )}
          </div>

          <Button
            type="submit"
            loading={loading}
            disabled={loading}
            className="w-full mt-4 py-3 rounded-xl shadow-lg shadow-primary/20 text-xs font-black uppercase tracking-[0.2em] transform active:scale-98 transition-all"
          >
            Complete Registration
          </Button>
        </form>
      )}

      {/* Footer login link */}
      {step === 1 && (
        <div className="mt-8 pt-6 border-t border-white/[0.06] text-center">
          <p className="text-xs text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-primary hover:text-primary-hover transition-colors">
              Sign In
            </Link>
          </p>
        </div>
      )}
    </AuthLayout>
  );
};

export default Register;

