import React, { useEffect, useState } from "react";

const SuccessNotification = ({ message, onClose, duration = 4000 }) => {
  const [progress, setProgress] = useState(100);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!message) return;

    const interval = 10;
    const step = 100 / (duration / interval);

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev <= 0) {
          clearInterval(timer);
          setClosing(true);
          setTimeout(onClose, 300); // fade-out duration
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
      className={`fixed top-8 right-8 z-[9999] min-w-[280px] max-w-sm
        transform transition-all duration-300
        ${closing ? "opacity-0 translate-x-6 scale-95" : "opacity-100 animate-slide-in-bounce"}
      `}
    >
      {/* Notification card */}
      <div className="relative bg-green-500 border border-green-500 rounded-lg shadow-lg flex justify-between items-center px-6 py-4 overflow-hidden">
        <p className="flex-1 text-white font-semibold">{message}</p>
        <button
          onClick={() => {
            setClosing(true);
            setTimeout(onClose, 300);
          }}
          className="text-white text-xl font-bold ml-4 hover:text-green-200 transition"
        >
          &times;
        </button>

        {/* Bottom progress bar */}
        <div
          className="absolute bottom-0 left-0 h-1 bg-white/60 rounded-r-full transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

export default SuccessNotification;
