import React from "react";
import { Outlet } from "react-router-dom";

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.03] via-transparent to-accent/[0.03] pointer-events-none" />
      <div className="w-full max-w-md relative">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-4 shadow-xl shadow-primary/20">
            <span className="text-white font-black text-lg tracking-wide">BM</span>
          </div>
          <h1 className="text-2xl font-black text-foreground tracking-tight">BuildMate</h1>
          <p className="text-xs text-foreground-muted mt-1 font-medium">
            Construction Management Platform
          </p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
