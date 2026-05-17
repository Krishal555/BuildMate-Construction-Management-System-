import React, { useState, useEffect, useContext } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { initiateKhaltiPayment, updatePurchaseRequest } from "../../services/dashboardService.js";
import { generateReceipt } from "../../utils/receiptGenerator.js";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import { FaMoneyBillWave, FaShieldAlt, FaArrowLeft, FaCheckCircle, FaLock, FaBuilding, FaUser, FaBox } from "react-icons/fa";

const Checkout = () => {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const token = localStorage.getItem("token");

    const [request, setRequest] = useState(location.state?.request || null);
    const [selectedMethod, setSelectedMethod] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    // If no request in state, we redirect back or would fetch it.
    useEffect(() => {
        if (!request) {
            // we could fetch by ID here if we had an endpoint, but since we don't usually load it independently, redirect back
            navigate("/dashboard/requests", { replace: true });
        }
    }, [request, navigate]);

    const handleConfirmPayment = async () => {
        if (!selectedMethod || !request) return;

        setLoading(true);
        setError("");

        if (selectedMethod === "Khalti") {
            try {
                const res = await initiateKhaltiPayment(token, request._id);
                if (res.payment_url) {
                    window.location.href = res.payment_url;
                } else {
                    setError(res.error || "Payment initiation failed.");
                    setLoading(false);
                }
            } catch (err) {
                setError("Payment initiation failed. Please try again.");
                setLoading(false);
            }
        } else if (selectedMethod === "Cash") {
            try {
                const updates = {
                    paymentMethod: "Cash",
                    paymentStatus: "Pending Verification"
                };
                await updatePurchaseRequest(token, request._id, updates);
                setSuccessMessage(`Cash payment request for ${request.material} has been updated.`);
                
                // Generate receipt with the latest status
                generateReceipt({ ...request, ...updates });
                
                setTimeout(() => navigate("/dashboard/receipts"), 2000);
            } catch (err) {
                setError("Failed to process cash payment. Please retry.");
                setLoading(false);
            }
        }
    };

    if (!request) return null;

    const amount = request.totalAmount || 0;

    return (
        <div className="max-w-6xl mx-auto py-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {error && <ErrorNotification message={error} onClose={() => setError("")} />}
            {successMessage && <SuccessNotification message={successMessage} onClose={() => setSuccessMessage("")} />}

            <header className="mb-8 flex items-center justify-between">
                <div>
                    <button 
                        onClick={() => navigate(-1)} 
                        className="flex items-center gap-2 text-foreground-muted hover:text-foreground transition-colors mb-4 text-xs font-black uppercase tracking-widest"
                    >
                        <FaArrowLeft /> Back to Requests
                    </button>
                    <h1 className="text-3xl font-black text-foreground tracking-tight flex items-center gap-3">
                        Secure Checkout
                        <FaLock className="text-emerald-500" size={20} />
                    </h1>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left pane: Checkout Options */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="card p-8 border-border">
                        <h2 className="text-xl font-black text-foreground mb-6 flex items-center gap-2">
                            <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-sm">1</span>
                            Payment Method
                        </h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <button
                                onClick={() => setSelectedMethod("Khalti")}
                                className={`group relative flex flex-col p-6 rounded-2xl border transition-all text-left overflow-hidden ${selectedMethod === "Khalti" ? "bg-purple-600/10 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.2)]" : "bg-foreground/5 border-border hover:border-purple-500/50 hover:bg-foreground/5"}`}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className="w-12 h-12 rounded-xl bg-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                                        <img src="https://khalti.com/static/img/logo1.png" alt="Khalti" className="w-8 brightness-0 invert" />
                                    </div>
                                    {selectedMethod === "Khalti" && <FaCheckCircle className="text-purple-500 text-xl" />}
                                </div>
                                <h4 className="text-foreground font-black text-lg">Khalti Digital Wallet</h4>
                                <p className="text-foreground-muted text-xs font-bold uppercase tracking-widest mt-1">Instant Activation</p>
                            </button>

                            <button
                                onClick={() => setSelectedMethod("Cash")}
                                className={`group relative flex flex-col p-6 rounded-2xl border transition-all text-left overflow-hidden ${selectedMethod === "Cash" ? "bg-emerald-500/10 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]" : "bg-foreground/5 border-border hover:border-emerald-500/50 hover:bg-foreground/5"}`}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center">
                                        <FaMoneyBillWave size={20} />
                                    </div>
                                    {selectedMethod === "Cash" && <FaCheckCircle className="text-emerald-500 text-xl" />}
                                </div>
                                <h4 className="text-foreground font-black text-lg">Cash on Delivery</h4>
                                <p className="text-foreground-muted text-xs font-bold uppercase tracking-widest mt-1">Manual Verification</p>
                            </button>
                        </div>
                    </div>

                    <div className="card p-8 border-border">
                         <h2 className="text-xl font-black text-foreground mb-6 flex items-center gap-2">
                            <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-sm">2</span>
                            Billing Information
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-foreground/5 p-6 rounded-2xl border border-border">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted mb-2 flex items-center gap-2"><FaUser className="text-primary"/> Requester</p>
                                <p className="font-bold text-foreground text-sm">{request.requesterId?.name || "System Request"}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted mb-2 flex items-center gap-2"><FaBuilding className="text-primary"/> Supplier</p>
                                <p className="font-bold text-foreground text-sm">{request.supplierId?.name || "Global Network"}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right pane: Order Summary */}
                <div className="lg:col-span-1">
                    <div className="card p-8 border-border sticky top-24 bg-gradient-to-b from-background to-primary/5">
                        <h2 className="text-xl font-black text-foreground mb-6 border-b border-border pb-4">Order Summary</h2>
                        
                        <div className="space-y-4 mb-6">
                            <div className="flex justify-between items-start">
                                <div className="flex gap-3 items-center">
                                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary border border-primary/20">
                                        <FaBox />
                                    </div>
                                    <div>
                                        <p className="font-bold text-foreground text-sm">{request.material || "Bulk Material"}</p>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">Qty: {request.quantity}</p>
                                    </div>
                                </div>
                                <p className="font-bold text-emerald-500">NPR {amount.toLocaleString()}</p>
                            </div>
                        </div>

                        <div className="border-t border-border pt-4 space-y-4 mb-8">
                            <div className="flex justify-between text-sm">
                                <span className="text-foreground-muted font-bold tracking-widest uppercase text-[10px]">Subtotal</span>
                                <span className="font-bold text-foreground">NPR {amount.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-foreground-muted font-bold tracking-widest uppercase text-[10px]">Taxes & Fees</span>
                                <span className="font-bold text-foreground">NPR 0</span>
                            </div>
                            <div className="flex justify-between items-center bg-foreground/5 p-4 rounded-xl border border-border mt-2">
                                <span className="text-xs font-black tracking-widest uppercase text-foreground">Total Amount</span>
                                <span className="font-black text-emerald-500 text-xl font-mono">NPR {amount.toLocaleString()}</span>
                            </div>
                        </div>

                        <button
                            onClick={handleConfirmPayment}
                            disabled={!selectedMethod || loading}
                            className={`btn w-full py-5 font-black uppercase tracking-widest text-xs shadow-2xl transition-all hover:scale-[1.02] flex items-center justify-center gap-3 ${
                                !selectedMethod ? 'bg-foreground/5 text-foreground-muted cursor-not-allowed border-none' 
                                : selectedMethod === 'Khalti'
                                ? 'bg-purple-600 hover:bg-purple-700 text-foreground shadow-purple-500/20 border-purple-500'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-foreground shadow-emerald-500/20 border-emerald-500'
                            } ${loading ? 'opacity-70 cursor-wait' : ''}`}
                        >
                            {loading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-border border-t-white rounded-full animate-spin"></div>
                                    Processing Payment...
                                </>
                            ) : (
                                selectedMethod ? `Pay with ${selectedMethod}` : 'Select a Payment Method'
                            )}
                        </button>
                        
                        {selectedMethod === 'Khalti' && (
                            <button
                                onClick={() => {
                                    // Bypass Khalti timeout in dev
                                    navigate(`/dashboard/payment-verification?pidx=SIMULATED_${request._id}&status=Completed`);
                                }}
                                className="w-full mt-4 py-3 border-2 border-dashed border-purple-500/50 text-purple-400 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-purple-500/10 transition-colors"
                            >
                                Simulate Khalti Success (Dev Mode Bypass)
                            </button>
                        )}

                        
                        <div className="flex items-center justify-center gap-2 mt-6 text-[9px] font-black uppercase tracking-[0.1em] text-foreground-muted">
                            <FaShieldAlt className="text-emerald-500" /> Secure encrypted transaction
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
