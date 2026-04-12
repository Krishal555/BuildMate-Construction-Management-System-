import React, { useEffect, useState } from "react";
import { FaCheckCircle, FaTimes } from "react-icons/fa";

const SuccessNotification = ({ message, onClose, duration = 5000 }) => {
  const [progress, setProgress] = useState(100);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!message) return;

    // Scroll to top when notification appears
    window.scrollTo({ top: 0, behavior: "smooth" });

    const interval = 10;
    const step = 100 / (duration / interval);
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev <= 0) {
          clearInterval(timer);
          setClosing(true);
          setTimeout(onClose, 400);
          return 0;
        }
        return prev - step;
      });
    }, interval);
    return () => clearInterval(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  return (
    <div
      className={`fixed top-10 right-10 z-[9999] w-80 sm:w-96
        transform transition-all duration-500
        ${closing ? "opacity-0 translate-x-12 scale-90 -rotate-1" : "opacity-100 animate-slide-in-bounce"}
      `}
    >
      <div className="card p-0 bg-card/95 backdrop-blur-2xl border-emerald-500/20 shadow-2xl shadow-emerald-500/10 overflow-hidden ring-1 ring-white/5 text-left">
        <div className="p-6 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0 border border-emerald-500/20 shadow-inner">
            <FaCheckCircle size={18} />
          </div>
          <div className="flex-1 pt-1">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-500 mb-1">Success</h4>
            <p className="text-foreground text-sm font-bold leading-relaxed">{message}</p>
          </div>
          <button
            onClick={() => { setClosing(true); setTimeout(onClose, 400); }}
            className="text-foreground-muted hover:text-foreground transition-colors"
          >
            <FaTimes />
          </button>
        </div>
        <div
          className="h-1 bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-[0_0_10px_rgba(16,185,129,0.5)] transition-all duration-[10ms] linear"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

export default SuccessNotification;
