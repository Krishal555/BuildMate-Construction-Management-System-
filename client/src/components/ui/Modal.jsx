import React, { useEffect } from "react";

export default function Modal({ title, open, onClose, children, footer = null }) {
  // Prevent body scrolling when modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <button
        aria-label="Close modal overlay"
        className="fixed inset-0 w-full h-full bg-slate-950/40 backdrop-blur-sm transition-opacity duration-300 animate-in fade-in"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-lg rounded-3xl border border-border/80 dark:border-border/30 bg-card p-6 md:p-8 shadow-modal animate-in fade-in zoom-in-95 slide-in-from-bottom-8 duration-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4 mb-5 shrink-0">
          <h2 className="text-xl font-bold text-foreground tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-foreground-muted hover:bg-foreground/5 hover:text-foreground hover:scale-105 active:scale-95 transition-all"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto pr-1 -mr-1 flex-1 py-1 custom-scrollbar">
          {children}
        </div>

        {/* Footer */}
        {footer ? (
          <div className="mt-6 flex justify-end gap-2.5 pt-4 border-t border-border shrink-0">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
