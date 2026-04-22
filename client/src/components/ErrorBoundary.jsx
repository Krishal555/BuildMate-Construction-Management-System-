import React from "react";
import { FaExclamationTriangle, FaSync } from "react-icons/fa";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[400px] flex items-center justify-center p-8 text-center animate-fade-in">
          <div className="max-w-md w-full space-y-6">
            <div className="w-20 h-20 bg-rose-500/10 text-rose-500 rounded-3xl flex items-center justify-center mx-auto shadow-xl">
              <FaExclamationTriangle size={32} />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-foreground tracking-tight uppercase">System Exception</h2>
              <p className="text-sm text-foreground-muted font-medium leading-relaxed">
                Something went wrong while rendering this component. Our engineers have been notified.
              </p>
              {process.env.NODE_ENV === 'development' && (
                <div className="mt-4 p-4 bg-black/40 border border-rose-500/20 rounded-xl text-left overflow-auto max-h-40">
                    <p className="text-[10px] font-mono text-rose-400 break-words">{this.state.error?.toString()}</p>
                </div>
              )}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="btn btn-primary w-full py-4 text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <FaSync /> Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
