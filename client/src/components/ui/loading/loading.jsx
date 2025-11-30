import React from "react";

const Loading = ({ message = "Loading..." }) => {
  return (
    <div
      className="
        fixed inset-0 z-[9999]
        flex flex-col items-center justify-center
        bg-gray-900/80
      "
    >
      {/* Spinner */}
      <div
        className="
          w-14 h-14
          border-4 border-white/20
          border-t-[var(--accent)]
          rounded-full
          animate-spin
          mb-4
        "
      ></div>

      {/* Loading Text */}
      <p className="text-gray-200 text-lg font-semibold">{message}</p>
    </div>
  );
};

export default Loading;
