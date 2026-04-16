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
  UserIcon,
  PhoneIcon,
  PhotoIcon,
  IdentificationIcon
} from "@heroicons/react/24/outline";

const COUNTRY_CODES = [
  { code: "+977", country: "Nepal" },
  { code: "+1", country: "USA" },
  { code: "+44", country: "UK" },
  { code: "+91", country: "India" },
  { code: "+61", country: "Australia" },
];
import { AuthContext } from "../../context/AuthContext.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";

/* ─────────────────────────────────────────
   INTERNAL HELPERS
───────────────────────────────────────── */
const FieldLabel = ({ children }) => (
  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted ml-1 mb-1.5 block">
    {children}
  </label>
);

const InputField = ({ label, icon: Icon, value, ...props }) => (
  <div className="space-y-1.5 text-left">
    {label && <FieldLabel>{label}</FieldLabel>}
    <div className="relative group">
      {Icon && !value && (
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
      )}
      <input
        {...props}
        value={value}
        className={`w-full ${Icon && !value ? 'pl-12' : 'pl-4'} pr-4 py-3.5 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold text-sm placeholder:text-gray-600/50`}
      />
    </div>
  </div>
);

const SelectField = ({ label, value, children, ...props }) => (
  <div className="space-y-1.5 text-left">
    {label && <FieldLabel>{label}</FieldLabel>}
    <select
      {...props}
      value={value}
      className="w-full px-4 py-3.5 font-bold text-xs uppercase"
    >
      {children}
    </select>
  </div>
);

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
    phoneNumber: "",
    countryCode: "+977",
    panNumber: "",
  });
  const [certificationPhoto, setCertificationPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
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

    if (["supplier", "engineer", "contractor"].includes(form.role) && !certificationPhoto) {
      return setMessage({ type: "error", text: "Certification photo is required for your role." });
    }

    setLoading(true);
    const res = await registerUser({ ...form, certificationPhoto });
    setLoading(false);

    if (!res.success) return setMessage({ type: "error", text: res.message });

    if (["supplier", "engineer", "contractor"].includes(form.role)) {
      setMessage({ type: "success", text: "Registration successful! Your account is pending admin verification." });
      // Wait a bit before login and redirect so they can read the message
      setTimeout(() => {
        login(res.user, res.token);
        navigate("/dashboard");
      }, 2000);
      return;
    }

    login(res.user, res.token);
    navigate("/dashboard");
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 bg-cover bg-center font-sans relative overflow-hidden"
      style={{
        backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.92), rgba(15, 23, 42, 0.92)), url(${constructionImg})`,
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-accent/10 pointer-events-none"></div>

      <div className="w-full max-w-2xl card bg-slate-900/60 backdrop-blur-3xl p-8 sm:p-12 border-border shadow-2xl animate-scale-in relative z-10 text-center rounded-[2.5rem]">

        {/* Navigation Button */}
        <button
          onClick={() => step > 1 ? setStep(step - 1) : navigate("/login")}
          className="absolute top-8 left-8 flex items-center gap-1.5 text-foreground-muted hover:text-foreground transition-all group font-bold text-[10px] uppercase tracking-wider"
        >
          <ChevronLeftIcon className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          {step > 1 ? "Back" : "Login"}
        </button>

        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-[1.25rem] bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner mt-4">
            <UserPlusIcon className="w-8 h-8" />
          </div>
        </div>

        <h2 className="text-4xl font-bold text-foreground mb-2 tracking-tight">Create Account</h2>
        <p className="text-foreground-muted text-sm mb-12">
          {step === 1 && "Start by verifying your email address"}
          {step === 2 && "Enter the 6-digit code sent to your email"}
          {step === 3 && "Tell us more about yourself"}
        </p>

        {loading && <Loading message={
          step === 1 ? "Sending Verification Code..." :
            step === 2 ? "Verifying Code..." :
              "Creating Your Account..."
        } />}

        <div className="max-w-md mx-auto relative">
          {message.text && message.type === "error" && (
            <ErrorNotification message={message.text} onClose={() => setMessage({ ...message, text: "" })} />
          )}

          {message.text && message.type === "success" && (
            <SuccessNotification message={message.text} onClose={() => setMessage({ ...message, text: "" })} />
          )}
        </div>

        {/* STEP 1: Email */}
        {step === 1 && (
          <div className="space-y-6 max-w-sm mx-auto">
            <InputField
              label="Email Address"
              icon={EnvelopeIcon}
              type="email"
              name="email"
              placeholder="       you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
            <button
              className="btn btn-primary w-full py-4 text-sm font-bold shadow-xl shadow-primary/20 flex items-center justify-center gap-2 group active:scale-[0.98] transition-transform rounded-2xl"
              onClick={sendOTP}
              disabled={loading}
            >
              {loading ? "Sending..." : <>Continue <ArrowRightIcon className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
            </button>
          </div>
        )}

        {/* STEP 2: OTP */}
        {step === 2 && (
          <div className="space-y-6 max-w-sm mx-auto">
            <InputField
              label="Verification Code"
              icon={ShieldCheckIcon}
              type="text"
              placeholder="       000000"
              maxLength="6"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              className="w-full pl-12 pr-4 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none transition-all font-bold text-base text-center tracking-[0.5em] placeholder:text-gray-600"
            />
            <button
              className="btn btn-primary w-full py-4 text-sm font-bold shadow-xl shadow-primary/20 flex items-center justify-center gap-2 group active:scale-[0.98] transition-transform rounded-2xl"
              onClick={verifyOTP}
              disabled={loading}
            >
              {loading ? "Verifying..." : <>Verify Code <ArrowRightIcon className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
            </button>
          </div>
        )}

        {/* STEP 3: Full registration */}
        {step === 3 && (
          <form onSubmit={register} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 text-left">
            <div className="md:col-span-2">
              <InputField
                label="Full Name"
                icon={UserIcon}
                type="text"
                name="name"
                placeholder="John Doe"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="md:col-span-2">
              <FieldLabel>Phone Number</FieldLabel>
              <div className="flex gap-2">
                <select
                  name="countryCode"
                  value={form.countryCode}
                  onChange={handleChange}
                  className="select-compact font-bold text-xs"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.country})
                    </option>
                  ))}
                </select>
                <div className="relative group flex-1">
                  {!form.phoneNumber && (
                    <PhoneIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted group-focus-within:text-primary transition-colors pointer-events-none" />
                  )}
                  <input
                    type="tel"
                    name="phoneNumber"
                    placeholder="9841000000"
                    value={form.phoneNumber}
                    onChange={handleChange}
                    className={`w-full ${!form.phoneNumber ? 'pl-12' : 'pl-4'} pr-4 py-3.5 bg-foreground/5 border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none font-semibold text-sm placeholder:text-gray-600/50`}
                    required
                  />
                </div>
              </div>
            </div>

            <div className={`md:col-span-2 grid grid-cols-1 ${form.role !== "client" ? "md:grid-cols-2" : ""} gap-5 animate-in fade-in duration-500`}>
              <SelectField
                label="Account Role"
                name="role"
                value={form.role}
                onChange={handleChange}
              >
                <option value="project_manager" className="bg-gray-950">Project Manager</option>
                <option value="client" className="bg-gray-950">Individual Client / User</option>
                <option value="engineer" className="bg-gray-950">Professional Engineer</option>
                <option value="contractor" className="bg-gray-950">Registered Contractor</option>
                <option value="supplier" className="bg-gray-950">Material Supplier</option>
              </SelectField>

              {form.role !== "client" && (
                <div className="animate-in slide-in-from-right-2 duration-300">
                  <InputField
                    label="Organization / Company"
                    icon={BuildingOfficeIcon}
                    type="text"
                    name="company"
                    placeholder="e.g. BuildMate Infra"
                    value={form.company}
                    onChange={handleChange}
                  />
                </div>
              )}
            </div>

            {/* Conditional fields for Supplier/Engineer/Contractor */}
            {(form.role === "supplier" || form.role === "engineer" || form.role === "contractor") && (
              <div className="md:col-span-2 space-y-5 animate-in fade-in slide-in-from-top-2 duration-300">
                <InputField
                  label={form.role === "supplier" || form.role === "contractor" ? "PAN / Registration Number" : "License / Certification ID"}
                  icon={IdentificationIcon}
                  type="text"
                  name="panNumber"
                  placeholder={form.role === "supplier" || form.role === "contractor" ? "Enter PAN/Registration" : "License ID"}
                  value={form.panNumber}
                  onChange={handleChange}
                  required
                />

                <div className="space-y-1.5">
                  <FieldLabel>Verification Document (Photo)</FieldLabel>
                  <div className="relative group border-2 border-dashed border-border rounded-2xl p-8 hover:border-primary/50 transition-all text-center cursor-pointer bg-foreground/5 overflow-hidden">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setCertificationPhoto(file);
                          setPhotoPreview(URL.createObjectURL(file));
                        }
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer z-20"
                    />
                    {photoPreview ? (
                      <div className="space-y-3 relative z-10">
                        <img src={photoPreview} alt="Preview" className="h-40 mx-auto rounded-xl object-cover shadow-2xl ring-4 ring-primary/20" />
                        <div className="flex items-center justify-center gap-2 text-primary">
                          <PhotoIcon className="w-4 h-4" />
                          <p className="text-xs font-black uppercase tracking-widest">Change Document</p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 relative z-10">
                        <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                          <PhotoIcon className="w-8 h-8 text-foreground-muted group-hover:text-primary transition-colors" />
                        </div>
                        <p className="text-xs text-foreground-muted font-bold">Upload certification photo</p>
                        <p className="text-[9px] text-foreground-muted/40 uppercase tracking-[0.2em]">Supported: JPG, PNG • Max 5MB</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-5 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
              <InputField
                label="Password"
                icon={LockClosedIcon}
                type="password"
                name="password"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                required
              />
              <InputField
                label="Confirm Password"
                icon={LockClosedIcon}
                type="password"
                name="confirmPassword"
                placeholder="••••••••"
                value={form.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full py-4 text-sm font-bold shadow-2xl shadow-primary/30 md:col-span-2 mt-6 active:scale-[0.98] transition-transform rounded-2xl uppercase tracking-widest"
              disabled={loading}
            >
              {loading ? "Finalizing..." : "Complete Registration"}
            </button>
          </form>
        )}

        <div className="mt-12 text-center text-[10px] font-bold text-foreground-muted uppercase tracking-[0.2em] pt-8 border-t border-border/50">
          Already have an account?{" "}
          <button
            className="text-primary hover:text-primary/80 transition-colors"
            onClick={() => navigate("/login")}
          >
            Sign In Now
          </button>
        </div>
      </div>
    </div>
  );
}

export default Register;
