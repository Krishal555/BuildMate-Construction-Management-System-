import React, { useState } from "react";
import { FaStar, FaRegStar, FaPaperPlane, FaQuoteLeft } from "react-icons/fa";
import api from "../../services/apiClient.js";
import SuccessNotification from "../ui/notification/SuccessNotification.jsx";
import ErrorNotification from "../ui/notification/ErrorNotification.jsx";

const ClientFeedback = ({ type, id, initialFeedback, initialRating, onSuccess }) => {
    const [feedback, setFeedback] = useState(initialFeedback || "");
    const [rating, setRating] = useState(initialRating || 0);
    const [hover, setHover] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [msg, setMsg] = useState({ type: "", text: "" });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!rating) {
            setMsg({ type: "error", text: "Please select a star rating before submitting." });
            return;
        }
        try {
            setSubmitting(true);
            const endpoint = type === 'log' ? `daily-logs/${id}/feedback` : `purchase-requests/${id}/feedback`;

            const result = await api.post(endpoint, { feedback, rating });
            if (!result.success) {
                setMsg({ type: "error", text: result.message || "Failed to publish feedback." });
                return;
            }

            setMsg({ type: "success", text: "Feedback published successfully!" });
            setTimeout(() => {
                onSuccess?.();
            }, 1000);
        } catch (_err) {
            setMsg({ type: "error", text: "Failed to publish feedback." });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="card p-6 border border-primary/20 bg-primary/5 mt-6 animate-fade-in rounded-3xl relative">
            <header className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                    <FaQuoteLeft size={10} />
                </div>
                <h4 className="text-[10px] font-black uppercase tracking-widest text-primary leading-none">Stakeholder Feedback Protocol</h4>
            </header>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            className={`transition-all duration-300 transform ${star <= (hover || rating) ? 'text-amber-500 scale-125' : 'text-gray-600'}`}
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHover(star)}
                            onMouseLeave={() => setHover(0)}
                        >
                            {star <= (hover || rating) ? <FaStar size={20} /> : <FaRegStar size={20} />}
                        </button>
                    ))}
                </div>

                <div className="relative group">
                    <textarea
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        placeholder="Log your qualitative observations or instructions for this archive..."
                        className="w-full bg-neutral-900/50 border border-border rounded-2xl p-4 text-xs font-medium text-gray-300 min-h-[100px] outline-none transition-all focus:border-primary/40"
                    />
                </div>

                <button
                    disabled={submitting || !rating}
                    className="btn btn-primary w-full py-4 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-50 disabled:grayscale transition-all active:scale-95"
                >
                    {submitting ? "Processing Registry..." : "Publish Feedback"}
                    <FaPaperPlane size={12} className={submitting ? 'animate-ping' : ''} />
                </button>
            </form>

            {msg.text && (
                <div className="fixed bottom-8 right-8 z-[9000]">
                    {msg.type === "success" ? (
                        <SuccessNotification message={msg.text} onClose={() => setMsg({ ...msg, text: "" })} />
                    ) : (
                        <ErrorNotification message={msg.text} onClose={() => setMsg({ ...msg, text: "" })} />
                    )}
                </div>
            )}
        </div>
    );
};

export default ClientFeedback;
