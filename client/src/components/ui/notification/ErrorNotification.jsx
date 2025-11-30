// src/components/ui/ErrorNotification.jsx
import React from "react";

const ErrorNotification = ({ message, onClose }) => {
  if (!message) return null;

  return (
    <div
      className="fixed top-8 right-8 min-w-[250px] px-6 py-4 rounded-lg bg-red-600 border border-red-500 text-white font-semibold shadow-lg flex justify-between items-center animate-slide-in z-[9999]"
    >
      <p>{message}</p>
      <button
        onClick={onClose}
        className="text-white text-xl font-bold ml-4 hover:text-red-200 transition"
      >
        &times;
      </button>
    </div>
  );
};

export default ErrorNotification;
