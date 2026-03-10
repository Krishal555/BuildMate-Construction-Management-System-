import React, { useState } from "react";
import { FaMoneyBillWave, FaTimes, FaArrowLeft, FaShieldAlt } from "react-icons/fa";

const PaymentModal = ({ isOpen, onClose, onSelectMethod, amount, materialName, loading = false }) => {
    const [selectedMethod, setSelectedMethod] = useState(null);

    if (!isOpen) return null;

    const handleClose = () => {
        if (loading) return;
        setSelectedMethod(null);
        onClose();
    };

    const handleConfirm = () => {
        onSelectMethod(selectedMethod);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-[#121212] border border-white/10 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden transform transition-all animate-scale-in">
                <div className="relative p-8 font-bold">
                    {/* Close Button */}
                    {!loading && (
                        <button
                            onClick={handleClose}
                            className="absolute top-6 right-6 p-2 rounded-full bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                        >
                            <FaTimes size={16} />
                        </button>
                    )}

                    {!selectedMethod ? (
                        <>
                            {/* Header */}
                            <div className="mb-8">
                                <h2 className="text-3xl font-black text-white tracking-tight mb-2">Select Payment</h2>
                                <p className="text-foreground-muted text-sm font-medium">
                                    Choose your preferred method to settle the invoice for <span className="text-primary font-bold">{materialName}</span>.
                                </p>
                            </div>

                            {/* Order Summary */}
                            <div className="bg-white/5 rounded-2xl p-6 border border-white/5 mb-8">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Total Amount</span>
                                    <span className="text-[10px] font-bold text-primary uppercase tracking-widest">BuildMate Secure</span>
                                </div>
                                <div className="text-3xl font-black text-emerald-500 font-mono">
                                    NPR {amount?.toLocaleString()}
                                </div>
                            </div>

                            {/* Options */}
                            <div className="grid gap-4">
                                <button
                                    onClick={() => setSelectedMethod("Khalti")}
                                    className="group relative flex items-center gap-6 p-6 rounded-2xl bg-gradient-to-br from-purple-600/20 to-purple-900/40 border border-purple-500/20 hover:border-purple-500/50 hover:scale-[1.02] transition-all text-left overflow-hidden"
                                >
                                    <div className="w-14 h-14 rounded-2xl bg-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20 group-hover:scale-110 transition-transform">
                                        <img src="https://khalti.com/static/img/logo1.png" alt="Khalti" className="w-10 brightness-0 invert" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="text-white font-black text-lg leading-tight">Khalti Digital Wallet</h4>
                                        <p className="text-purple-300/60 text-[10px] font-bold uppercase tracking-widest">Instant Activation</p>
                                    </div>
                                </button>

                                <button
                                    onClick={() => setSelectedMethod("Cash")}
                                    className="group relative flex items-center gap-6 p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-primary/50 hover:bg-primary/5 hover:scale-[1.02] transition-all text-left overflow-hidden"
                                >
                                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-white transition-all">
                                        <FaMoneyBillWave size={24} />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="text-white font-black text-lg leading-tight">Cash on Delivery</h4>
                                        <p className="text-foreground-muted text-[10px] font-bold uppercase tracking-widest">Manual Verification</p>
                                    </div>
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="animate-fade-in py-4">
                            {!loading && (
                                <button
                                    onClick={() => setSelectedMethod(null)}
                                    className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-primary hover:text-white transition-colors mb-6"
                                >
                                    <FaArrowLeft /> Back to selection
                                </button>
                            )}

                            <h3 className="text-2xl font-black text-white mb-2 uppercase">Confirm {selectedMethod}</h3>
                            <p className="text-foreground-muted text-sm mb-8">You are about to process a <span className="text-white font-bold">{selectedMethod}</span> payment of <span className="text-emerald-500 font-bold">NPR {amount?.toLocaleString()}</span>.</p>

                            <div className="bg-white/5 rounded-2xl p-6 border border-white/5 mb-8 space-y-4">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-gray-500 uppercase font-bold tracking-widest">Material</span>
                                    <span className="text-white font-black truncate max-w-[150px] font-bold">{materialName}</span>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-gray-500 uppercase font-bold tracking-widest">Method</span>
                                    <span className={`font-black uppercase tracking-widest ${selectedMethod === 'Khalti' ? 'text-purple-500' : 'text-emerald-500'}`}>{selectedMethod}</span>
                                </div>
                                <div className="pt-4 border-t border-white/5 flex justify-between items-center">
                                    <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Grand Total</span>
                                    <span className="text-xl font-black text-emerald-500 font-mono">NPR {amount?.toLocaleString()}</span>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 p-4 bg-primary/5 rounded-2xl border border-primary/10 mb-8">
                                <FaShieldAlt className="text-primary mt-1 shrink-0" />
                                <p className="text-[9px] font-medium text-primary/70 uppercase leading-relaxed tracking-wider">
                                    BuildMate Encrypted Secure Checkout active. By confirming, you agree to our procurement terms.
                                </p>
                            </div>

                            <button
                                onClick={handleConfirm}
                                disabled={loading}
                                className={`btn w-full py-5 font-black uppercase tracking-widest text-xs shadow-2xl transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3 ${selectedMethod === 'Khalti'
                                    ? 'bg-purple-600 text-white shadow-purple-500/20'
                                    : 'bg-emerald-600 text-white shadow-emerald-500/20'
                                    } ${loading ? 'opacity-70 cursor-wait' : ''}`}
                            >
                                {loading ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        Processing Transaction...
                                    </>
                                ) : (
                                    `Confirm & Pay Now`
                                )}
                            </button>
                        </div>
                    )}

                    {/* Footer Note */}
                    {!selectedMethod && (
                        <p className="mt-8 text-center text-[9px] font-bold text-gray-600 uppercase tracking-[0.2em]">
                            All transactions are protected by BuildMate Secure™
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PaymentModal;
