import React, { useState, useEffect, useContext } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { usePermissions } from "../../hooks/usePermissions.js";
import { 
  initiateKhaltiPayment, 
  verifyKhaltiPayment, 
  processCashPayment,
  getPaymentStatus 
} from "../../services/dashboardService.js";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import Card from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import { FaMoneyBillWave, FaShieldAlt, FaArrowLeft, FaCheckCircle, FaLock, FaBuilding, FaUser, FaBox } from "react-icons/fa";

const Checkout = () => {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const { verifyAction } = usePermissions();
    const token = localStorage.getItem("token");

    const [request, setRequest] = useState(location.state?.request || null);
    const [selectedMethod, setSelectedMethod] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    // Fetch request details if not provided in state
    useEffect(() => {
        if (!request && id) {
            // Could fetch from API if needed
            navigate("/dashboard/requests", { replace: true });
        }
    }, [request, id, navigate]);

    // Handle URL callback from Khalti
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const pidx = params.get("pidx");
        const status = params.get("status");

        if (pidx && status === "Completed") {
            handleKhaltiVerification(pidx);
        }
    }, []);

    const handleKhaltiVerification = async (pidx) => {
        setLoading(true);
        setError("");
        try {
            const res = await verifyKhaltiPayment(token, pidx);
            if (res.status === "Completed") {
                setSuccessMessage("Payment successful! Your order is now complete.");
                setTimeout(() => navigate("/dashboard/requests"), 2000);
            }
        } catch (err) {
            setError(err.message || "Payment verification failed. Please contact support.");
        } finally {
            setLoading(false);
        }
    };

    const handleConfirmPayment = async () => {
        if (!selectedMethod || !request) return;
        if (!verifyAction("pay", request.projectId)) return;

        setLoading(true);
        setError("");

        if (selectedMethod === "Khalti") {
            try {
                const res = await initiateKhaltiPayment(token, request._id);
                if (res.payment_url) {
                    // Redirect to Khalti payment page
                    window.location.href = res.payment_url;
                } else {
                    setError(res.error || "Payment initiation failed.");
                    setLoading(false);
                }
            } catch (err) {
                setError(err.message || "Payment initiation failed. Please try again.");
                setLoading(false);
            }
        } else if (selectedMethod === "Cash") {
            try {
                await processCashPayment(token, request._id);
                setSuccessMessage(`Cash payment initiated for ${request.material}. The supplier will verify upon delivery.`);
                setTimeout(() => navigate("/dashboard/requests"), 2000);
            } catch (err) {
                setError(err.message || "Failed to process cash payment. Please retry.");
                setLoading(false);
            }
        }
    };

    if (!request) return null;

    // Check if request is in valid state for payment
    if (request.status !== "Accepted") {
        return (
            <div className="max-w-6xl mx-auto py-6">
                <ErrorNotification 
                    message={`This request cannot be paid yet. Current status: ${request.status}`} 
                    onClose={() => navigate("/dashboard/requests")} 
                />
            </div>
        );
    }

    const amount = request.totalAmount || 0;
    const isDev = import.meta.env.DEV;

    return (
        <div className="max-w-6xl mx-auto py-6 animate-fadeUp space-y-6">
            {error && <ErrorNotification message={error} onClose={() => setError("")} />}
            {successMessage && <SuccessNotification message={successMessage} onClose={() => setSuccessMessage("")} />}

            <div className="flex items-center">
              <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="pl-0">
                <FaArrowLeft /> Back to Requests
              </Button>
            </div>

            <PageHeader
              eyebrow="Checkout"
              title="Secure Checkout"
              description={`Complete payment for ${request.material}. Your order details are locked and encrypted for checkout.`}
              actions={<FaLock className="text-emerald-500" size={18} aria-hidden="true" />}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left pane: Checkout Options */}
                <div className="lg:col-span-2 space-y-6">
                    <Card className="p-8">
                        <h2 className="text-xl font-black text-foreground mb-6 flex items-center gap-2">
                            <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-sm">1</span>
                            Select Payment Method
                        </h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <button
                                onClick={() => setSelectedMethod("Khalti")}
                                className={`group relative flex flex-col p-6 rounded-2xl border transition-all text-left overflow-hidden ${
                                    selectedMethod === "Khalti" 
                                        ? "bg-purple-600/10 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.2)]" 
                                        : "bg-foreground/5 border-border hover:border-purple-500/50 hover:bg-foreground/5"
                                }`}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className="w-12 h-12 rounded-xl bg-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                                        <img src="https://khalti.com/static/img/logo1.png" alt="Khalti" className="w-8 brightness-0 invert" />
                                    </div>
                                    {selectedMethod === "Khalti" && <FaCheckCircle className="text-purple-500 text-xl" />}
                                </div>
                                <h4 className="text-foreground font-black text-lg">Khalti Digital Wallet</h4>
                                <p className="text-foreground-muted text-xs font-bold uppercase tracking-widest mt-1">Instant Payment</p>
                                <p className="text-[10px] text-foreground-muted mt-2">Pay now with Khalti wallet or linked bank account.</p>
                            </button>

                            <button
                                onClick={() => setSelectedMethod("Cash")}
                                className={`group relative flex flex-col p-6 rounded-2xl border transition-all text-left overflow-hidden ${
                                    selectedMethod === "Cash" 
                                        ? "bg-emerald-500/10 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]" 
                                        : "bg-foreground/5 border-border hover:border-emerald-500/50 hover:bg-foreground/5"
                                }`}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center">
                                        <FaMoneyBillWave size={20} />
                                    </div>
                                    {selectedMethod === "Cash" && <FaCheckCircle className="text-emerald-500 text-xl" />}
                                </div>
                                <h4 className="text-foreground font-black text-lg">Cash on Delivery</h4>
                                <p className="text-foreground-muted text-xs font-bold uppercase tracking-widest mt-1">Pay When Delivered</p>
                                <p className="text-[10px] text-foreground-muted mt-2">Pay in cash at delivery. Supplier confirms payment after handoff.</p>
                            </button>
                        </div>
                    </Card>

                    <Card className="p-8">
                         <h2 className="text-xl font-black text-foreground mb-6 flex items-center gap-2">
                            <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-sm">2</span>
                            Order Details
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-foreground/5 p-6 rounded-2xl border border-border">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted mb-2 flex items-center gap-2">
                                    <FaUser className="text-primary"/> Requested By
                                </p>
                                <p className="font-bold text-foreground text-sm">{request.requesterId?.name || "System Request"}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted mb-2 flex items-center gap-2">
                                    <FaBuilding className="text-primary"/> Supplier
                                </p>
                                <p className="font-bold text-foreground text-sm">{request.supplierId?.name || "Global Network"}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted mb-2">Project</p>
                                <p className="font-bold text-foreground text-sm">{request.projectId?.title || "Internal Project"}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted mb-2">Request Date</p>
                                <p className="font-bold text-foreground text-sm">{new Date(request.createdAt).toLocaleDateString()}</p>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Right pane: Order Summary */}
                <div className="lg:col-span-1">
                    <Card className="p-8 sticky top-24 bg-gradient-to-b from-background to-primary/5">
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

                        <div className="border-t border-border pt-4 space-y-4 mb-6">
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

                        <Button
                            onClick={handleConfirmPayment}
                            disabled={!selectedMethod || loading}
                            loading={loading}
                            variant={selectedMethod === "Khalti" ? "primary" : "success"}
                            className="w-full py-5 font-black uppercase tracking-widest text-xs shadow-2xl flex items-center justify-center gap-3"
                        >
                            {selectedMethod === 'Khalti' && <img src="https://khalti.com/static/img/logo1.png" alt="Khalti" className="h-4 brightness-0 invert" />}
                            {selectedMethod === 'Cash' && <FaMoneyBillWave />}
                            {selectedMethod ? `Pay with ${selectedMethod}` : 'Select Payment Method'}
                        </Button>
                        
                        {/* Dev Mode Bypass for Khalti */}
                        {selectedMethod === 'Khalti' && isDev && (
                            <button
                                onClick={() => {
                                    navigate(`/dashboard/payment-verification?pidx=SIMULATED_${request._id}&status=Completed`);
                                }}
                                className="w-full mt-4 py-3 border-2 border-dashed border-purple-500/50 text-purple-400 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-purple-500/10 transition-colors"
                            >
                                Simulate Khalti Success (Development)
                            </button>
                        )}

                        <div className="flex items-center justify-center gap-2 mt-6 text-[9px] font-black uppercase tracking-[0.1em] text-foreground-muted">
                            <FaShieldAlt className="text-emerald-500" /> Secure encrypted transaction
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
