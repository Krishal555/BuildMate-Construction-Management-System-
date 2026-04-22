import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { sendOtp, verifyOtp, registerUser } from "../../services/authService.js";
import {
  UserPlusIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  ShieldCheckIcon,
  EnvelopeIcon,
  LockClosedIcon,
  ChevronLeftIcon,
  BuildingOfficeIcon,
  UserIcon,
  PhoneIcon,
  PhotoIcon,
  IdentificationIcon
} from "@heroicons/react/24/outline";
import { AuthContext } from "../../context/AuthContext.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";


const Register = () => {
  const { login } = useContext(AuthContext);
  const [step, setStep] = useState(1);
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

  const progress = (step / 3) * 100;

  return (
    <div className="min-h-screen w-full relative flex items-center justify-center bg-background overflow-hidden page-container py-12">
      {/* Structural Minimalist Background */}
      <div className="fixed inset-0 -z-20 bg-[#020617]">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_10%_20%,rgba(249,115,22,0.05)_0%,transparent_50%),radial-gradient(circle_at_90%_80%,rgba(37,99,235,0.05)_0%,transparent_50%)]"></div>
      </div>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-5 bg-card/40 backdrop-blur-3xl rounded-[3rem] border border-border shadow-[0_40px_100px_rgba(0,0,0,0.5)] overflow-hidden animate-fade-up relative z-10 m-4">

        {/* Branding Pane (Desktop Only) */}
        <div className="hidden lg:flex lg:col-span-2 flex-col justify-between p-16 bg-gradient-to-br from-primary/10 via-background to-blue-500/5 relative overflow-hidden border-r border-border">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-primary blur-[160px] rounded-full"></div>
          </div>

          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-3 group relative z-10"
          >
            <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="text-white font-black text-lg">BM</span>
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground tracking-tighter leading-none">BuildMate</h1>
              <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mt-1">Onboarding Center</p>
            </div>
          </button>

          <div className="relative z-10">
            <h2 className="text-4xl font-black text-foreground tracking-tighter leading-[1.1] mb-6">Join Nepal's <br /><span className="text-primary italic">Digital Skyline.</span></h2>
            <div className="space-y-8">
              {[
                { t: "Verified Ecosystem", d: "Join a network of vetted professionals and trusted suppliers." },
                { t: "Live Logistics", d: "Order materials with transparent, localized DUDBC rates." },
                { t: "Lifecycle Control", d: "Manage everything from legal surveys to completion certs." }
              ].map(item => (
                <div key={item.t} className="group">
                  <h4 className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">{item.t}</h4>
                  <p className="text-xs font-bold text-foreground-muted leading-relaxed">{item.d}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 relative z-10 opacity-60">
            <div className="flex -space-x-3">
              {[1, 2, 3, 4].map(i => <div key={i} className="w-8 h-8 rounded-full border-2 border-background bg-foreground/10" />)}
            </div>
            <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest">Joined by 1.2k+ Builders</p>
          </div>
        </div>

        {/* Form Pane */}
        <div className="lg:col-span-3 p-8 sm:p-16 flex flex-col justify-center relative">
          <div className="max-w-xl mx-auto w-full">
            {/* Mobile Progress */}
            <div className="absolute top-0 left-0 w-full h-1 bg-foreground/5 lg:hidden overflow-hidden">
              <div className="h-full bg-primary transition-all duration-700" style={{ width: `${progress}%` }} />
            </div>


            {/* Back navigation */}
            <button
              onClick={() => step > 1 ? setStep(step - 1) : navigate("/login")}
              className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-foreground-muted hover:text-primary transition-all mb-8 group"
            >
              {step > 1 ? <ArrowLeftIcon className="w-3 h-3 group-hover:-translate-x-1 transition-transform" /> : <ChevronLeftIcon className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />}
              {step > 1 ? "Previous Step" : "Back to Login"}
            </button>

            <div className="text-center mb-10">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 mx-auto mb-6">
                <UserPlusIcon className="w-8 h-8" />
              </div>
              <h2 className="text-3xl font-black text-foreground tracking-tighter mb-2">Create Account.</h2>
              <div className="flex items-center justify-center gap-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className={`h-1 rounded-full transition-all duration-500 ${step >= i ? 'w-8 bg-primary' : 'w-4 bg-foreground/10'}`} />
                ))}
              </div>
            </div>

            {loading && <Loading message="Processing..." />}
            {error && <ErrorNotification message={error} onClose={() => setError("")} />}
            {success && <SuccessNotification message={success} />}

            {/* STEP 1: Email Identification */}
            {step === 1 && (
              <form onSubmit={handleSendOtp} className="space-y-8 max-w-md mx-auto">
                <div className="grid grid-cols-1 gap-6">
                  <InputField
                    label="Email Address"
                    icon={EnvelopeIcon}
                    type="email"
                    name="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="email@example.com"
                  />
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] ml-1">Account Role</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-semibold">
                      {["client", "contractor", "engineer", "supplier"].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setForm({ ...form, role: r })}
                          className={`px-2 sm:px-4 py-3 rounded-xl border text-[9px] sm:text-[10px] uppercase tracking-widest transition-all ${form.role === r ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20 scale-105 z-10' : 'bg-foreground/[0.03] border-border text-foreground-muted hover:border-primary/40'}`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-primary text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
                >
                  Send Verification Code <ArrowRightIcon className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* STEP 2: OTP Verification */}
            {step === 2 && (
              <form onSubmit={handleVerifyOtp} className="space-y-8 max-w-md mx-auto">
                <div className="text-center bg-primary/5 p-6 rounded-3xl border border-primary/10">
                  <p className="text-sm text-foreground mb-1">Verification code sent to:</p>
                  <p className="font-bold text-primary">{form.email}</p>
                </div>
                <InputField
                  label="Enter 6-digit Code"
                  icon={ShieldCheckIcon}
                  type="text"
                  name="otp"
                  required
                  value={form.otp}
                  onChange={handleChange}
                  placeholder="0 0 0 0 0 0"
                  className="text-center tracking-[0.5em] text-xl font-black"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-primary text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
                >
                  Verify & Continue <ArrowRightIcon className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* STEP 3: Detailed Profile */}
            {step === 3 && (
              <form onSubmit={register} className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left animate-fade-in">
                <div className="md:col-span-2">
                  <InputField label="Full Name" icon={UserIcon} type="text" name="name" required value={form.name} onChange={handleChange} placeholder="First Last" />
                </div>

                <InputField label="Password" icon={LockClosedIcon} type="password" name="password" required value={form.password} onChange={handleChange} placeholder="••••••••••••" />
                <InputField label="Phone Number" icon={PhoneIcon} type="text" name="phone" required value={form.phone} onChange={handleChange} placeholder="+977-XXXXXXXXXX" />

                {form.role !== "client" && (
                  <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border/40">
                    <InputField label="Company / Organization" icon={BuildingOfficeIcon} type="text" name="company" value={form.company} onChange={handleChange} placeholder="Business Name" />
                    <InputField label="PAN Number" icon={IdentificationIcon} type="text" name="panNumber" value={form.panNumber} onChange={handleChange} placeholder="Digital ID" />

                    <div className="md:col-span-2">
                      <label className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] mb-3 block ml-1">Professional Certification</label>
                      <label className="group relative flex flex-col items-center justify-center w-full h-44 bg-foreground/[0.03] border-2 border-dashed border-border rounded-[2rem] hover:bg-foreground/[0.05] hover:border-primary/40 transition-all cursor-pointer overflow-hidden">
                        <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
                        {photoPreview ? (
                          <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <div className="text-center">
                            <PhotoIcon className="w-10 h-10 text-foreground-muted group-hover:text-primary transition-colors mx-auto mb-2" />
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest">Click to upload photo/ID</p>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-5 bg-primary text-white text-xs font-black uppercase tracking-[0.3em] shadow-xl shadow-primary/20 md:col-span-2 mt-6 active:scale-[0.98] transition-all rounded-2xl"
                  disabled={loading}
                >
                  {loading ? "Initializing..." : "Complete Registration"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const InputField = ({ label, icon: Icon, className = "", ...props }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] ml-1">{label}</label>
    <div className="relative group">
      {Icon && <Icon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />}
      <input
        {...props}
        className={`w-full ${Icon ? 'pl-14' : 'px-6'} pr-6 py-4 bg-foreground/[0.03] border border-border rounded-2xl focus:border-primary/50 focus:bg-foreground/[0.05] outline-none transition-all font-medium text-sm ${className}`}
      />
    </div>
  </div>
);

export default Register;
