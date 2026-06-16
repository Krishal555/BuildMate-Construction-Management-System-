import React from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

export default function AuthLayout({
  children,
  title,
  subtitle,
  step = null,
  maxSteps = null,
  onBack = null,
  backLabel = "Back",
  showLogo = true,
  className = "",
  backgroundImage = "",
}) {
  const navigate = useNavigate();
  const progress = step && maxSteps ? (step / maxSteps) * 100 : 0;

  return (
    <div className="min-h-screen w-full relative flex flex-col items-center justify-center overflow-x-hidden py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-primary/30 selection:text-primary-hover">
      {/* SaaS Premium Ambient Grid Background */}
      <div className="fixed inset-0 -z-20 bg-[#030712] pointer-events-none">
        {backgroundImage && (
          <img
            src={backgroundImage}
            alt="Construction background"
            className="absolute inset-0 w-full h-full object-cover opacity-35 filter brightness-[0.35] contrast-[1.15] transition-opacity duration-700"
          />
        )}
        {/* Soft dark uniform overlay to blend and protect text contrast */}
        <div className="absolute inset-0 bg-[#030712]/40"></div>
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_80%,transparent_100%)] opacity-70"></div>
        {/* High-end ambient glows */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 blur-[120px] rounded-full [mask-image:radial-gradient(circle_at_center,white_30%,transparent_70%)] animate-floatIdle"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-blue-500/5 blur-[140px] rounded-full [mask-image:radial-gradient(circle_at_center,white_30%,transparent_70%)] animate-floatIdle delay-300"></div>
      </div>

      <div className="w-full max-w-[480px] z-10 flex flex-col items-center">
        {/* Brand Header */}
        {showLogo && (
          <button
            onClick={() => navigate("/")}
            className="flex flex-col items-center gap-2 group mb-8 transition-transform hover:scale-102 duration-300"
          >
            <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20 group-hover:shadow-primary/35 transition-all duration-300 transform group-hover:rotate-3">
              <span className="text-white font-black text-lg tracking-wider">BM</span>
            </div>
            <div className="text-center">
              <h1 className="text-xl font-black text-white tracking-tight leading-none group-hover:text-primary transition-colors duration-300">
                BuildMate
              </h1>
              <p className="text-[9px] font-black text-primary uppercase tracking-[0.25em] mt-1.5 opacity-80">
                Enterprise Workspace
              </p>
            </div>
          </button>
        )}

        {/* Premium Form Card */}
        <div
          className={`w-full bg-slate-950/40 backdrop-blur-2xl rounded-3xl border border-white/[0.06] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] overflow-hidden transition-all duration-500 ease-spring ${className}`}
        >
          {/* Top Multi-step progress bar */}
          {step && maxSteps && (
            <div className="w-full h-1 bg-white/[0.03] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-amber-500 transition-all duration-500 ease-out-expo"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          )}

          <div className="p-8 sm:p-10 flex flex-col">
            {/* Back Button */}
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-white transition-colors duration-200 mb-6 group self-start"
              >
                <ChevronLeftIcon className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform duration-200" />
                {backLabel}
              </button>
            )}

            {/* Header Content */}
            {(title || subtitle) && (
              <div className="mb-8">
                {title && (
                  <h2 className="text-2xl font-black text-white tracking-tight leading-tight">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-sm text-slate-400 mt-2 font-medium leading-relaxed">
                    {subtitle}
                  </p>
                )}
              </div>
            )}

            {/* Form Fields & Children */}
            {children}
          </div>
        </div>

        {/* Footer legalities / feedback */}
        <footer className="mt-8 text-center text-[10px] text-slate-500 uppercase tracking-widest font-semibold flex flex-col gap-2">
          <div>BuildMate v2.4.0 • Secure Session Active</div>
          <div className="flex items-center justify-center gap-4 text-slate-600">
            <a href="#" className="hover:text-slate-400 transition-colors">Privacy Policy</a>
            <span>•</span>
            <a href="#" className="hover:text-slate-400 transition-colors">Terms of Service</a>
            <span>•</span>
            <a href="mailto:support@buildmate.com" className="hover:text-slate-400 transition-colors">Support</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
