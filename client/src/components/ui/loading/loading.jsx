import React from "react";

const Loading = ({ message = "Loading..." }) => {
  return (
    <div
      className="
        fixed inset-0 z-[9999]
        flex flex-col items-center justify-center
        bg-background/90 backdrop-blur-xl animate-fade-in
      "
    >
      <div className="relative mb-10 group">
        {/* Layered Spinners for complex premium look */}
        <div className="w-24 h-24 border-4 border-primary/20 rounded-[2rem] animate-[spin_3s_linear_infinite]"></div>
        <div className="absolute inset-0 w-24 h-24 border-t-4 border-primary rounded-[2rem] animate-[spin_1s_ease-in-out_infinite]"></div>
        <div className="absolute inset-4 w-16 h-16 border-b-4 border-accent rounded-full animate-[spin_2s_linear_infinite_reverse] opacity-50"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-2 h-2 bg-primary rounded-full animate-pulse shadow-lg shadow-primary"></div>
        </div>
      </div>

      <div className="text-center space-y-3">
        <p className="text-foreground text-sm font-bold uppercase tracking-[0.4em] animate-pulse">
          {message}
        </p>
        <div className="flex gap-1 justify-center">
          <div className="w-1 h-1 bg-primary/40 rounded-full animate-bounce delay-75"></div>
          <div className="w-1 h-1 bg-primary/60 rounded-full animate-bounce delay-150"></div>
          <div className="w-1 h-1 bg-primary/80 rounded-full animate-bounce delay-225"></div>
        </div>
      </div>
    </div>
  );
};

export default Loading;
