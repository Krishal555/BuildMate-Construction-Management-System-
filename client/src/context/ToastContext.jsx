import React, { createContext, useState, useContext, useCallback } from "react";
import { FaCheckCircle, FaExclamationTriangle, FaTimes, FaInfoCircle, FaArrowRight } from "react-icons/fa";

export const ToastContext = createContext();

export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((message, type = "success", duration = 5000, options = {}) => {
        const id = Math.random().toString(36).substring(2, 9);
        setToasts(prev => [{ id, message, type, duration, ...options }, ...prev]);
        setTimeout(() => removeToast(id), duration);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-4 pointer-events-none w-80 sm:w-96">
                {toasts.map((toast, index) => (
                    <ToastItem
                        key={toast.id}
                        toast={toast}
                        onClose={() => removeToast(toast.id)}
                        index={index}
                    />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

const ToastItem = ({ toast, onClose, index }) => {
    const [closing, setClosing] = useState(false);

    const handleClose = () => {
        setClosing(true);
        setTimeout(onClose, 400);
    };

    const handleActionClick = (e) => {
        e.preventDefault();
        if (toast.actionUrl) {
            window.location.assign(toast.actionUrl);
        }
        handleClose();
    };

    const config = {
        success: {
            icon: <FaCheckCircle />,
            color: "emerald",
            label: "Success",
            bg: "bg-[#0a1a0f]/95"
        },
        error: {
            icon: <FaExclamationTriangle />,
            color: "rose",
            label: "Error",
            bg: "bg-[#1a0a0d]/95"
        },
        info: {
            icon: <FaInfoCircle />,
            color: "blue",
            label: "Alert",
            bg: "bg-[#0a141a]/95"
        }
    }[toast.type] || {
        icon: <FaInfoCircle />,
        color: "primary",
        label: "Notice",
        bg: "bg-card/95"
    };

    return (
        <div
            className={`pointer-events-auto transform transition-all duration-600 cubic-bezier(0.23, 1, 0.32, 1)
                ${closing ? "opacity-0 translate-x-32 scale-95" : "opacity-100 translate-x-0 animate-slide-in-bounce"}
            `}
            style={{ transitionDelay: `${index * 50}ms` }}
        >
            <div className={`card p-0 ${config.bg} backdrop-blur-3xl border-${config.color}-500/20 shadow-2xl overflow-hidden`}>
                <div className="p-5 flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-xl bg-${config.color}-500/10 flex items-center justify-center text-${config.color}-500 shrink-0 border border-${config.color}-500/20`}>
                        {config.icon}
                    </div>
                    <div className="flex-1 pt-0.5">
                        <h4 className={`text-[9px] font-black uppercase tracking-[0.3em] text-${config.color}-500 mb-1`}>
                            {toast.title || config.label}
                        </h4>
                        <p className="text-white text-sm font-bold leading-tight">{toast.message}</p>
                        
                        {toast.actionLabel && toast.actionUrl && (
                            <button
                                onClick={handleActionClick}
                                className={`mt-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-${config.color}-500 text-white hover:bg-${config.color}-400 text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg pointer-events-auto cursor-pointer`}
                            >
                                {toast.actionLabel} <FaArrowRight size={10} />
                            </button>
                        )}
                    </div>
                    <button onClick={handleClose} className="text-gray-500 hover:text-white transition-colors p-1 pointer-events-auto cursor-pointer">
                        <FaTimes size={12} />
                    </button>
                </div>
                <div className={`h-1 bg-${config.color}-500 animate-shrink-width`} style={{ animationDuration: `${toast.duration}ms` }} />
            </div>
        </div>
    );
};
