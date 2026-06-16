import React, { useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { verifyKhaltiPayment } from "../../services/dashboardService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import Card from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import { FaCheckCircle, FaExclamationCircle, FaDownload } from "react-icons/fa";
import { generateReceipt } from "../../utils/receiptGenerator.js";

const PaymentVerification = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState("verifying"); // verifying, success, error
    const [message, setMessage] = useState("Verifying your payment...");
    const [requestData, setRequestData] = useState(null);
    const hasVerified = useRef(false);

    useEffect(() => {
        const pidx = searchParams.get("pidx");
        const status_query = searchParams.get("status");

        if (pidx && status_query === "Completed") {
            if (!hasVerified.current) {
                hasVerified.current = true;
                verifyPayment(pidx);
            }
        } else {
            setStatus("error");
            setMessage("Payment was not completed or failed.");
        }
    }, [searchParams]);

    const verifyPayment = async (pidx) => {
        try {
            const token = localStorage.getItem("token");
            const res = await verifyKhaltiPayment(token, pidx);

            if (res.status === "Completed") {
                setStatus("success");
                setMessage("Payment successful! Your order is being processed.");
                // Automatically save/download receipt
                if (res.request) {
                    setRequestData(res.request);
                    generateReceipt(res.request);
                }
            } else {
                setStatus("error");
                setMessage(res.error || "Payment verification failed.");
            }
        } catch (error) {
            console.error("Verification error:", error);
            setStatus("error");
            setMessage("An error occurred during payment verification.");
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <Card className="max-w-md w-full p-8 md:p-10 text-center space-y-6 animate-fadeUp">
                <PageHeader
                    eyebrow="Payment"
                    title="Payment Verification"
                    description="We’re confirming your transaction securely."
                    className="p-0 border-0 shadow-none bg-transparent"
                />

                {status === "verifying" && (
                    <div className="space-y-4">
                        <Loading message="Verifying context..." />
                        <p className="text-foreground-muted font-medium">Please keep this window open.</p>
                    </div>
                )}

                {status === "success" && (
                    <div className="space-y-6 animate-in fade-in zoom-in duration-500">
                        <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto text-emerald-500">
                            <FaCheckCircle size={48} />
                        </div>
                        <h2 className="text-2xl font-black text-foreground">Payment Completed</h2>
                        <p className="text-foreground-muted">{message}</p>
                        <Button
                            onClick={() => navigate("/dashboard/global-resources?tab=requests")}
                            className="w-full py-3 uppercase tracking-widest"
                        >
                            Back to Requests
                        </Button>
                        {requestData && (
                            <button
                                onClick={() => generateReceipt(requestData)}
                                className="flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-500 hover:text-emerald-400 transition-colors w-full"
                            >
                                <FaDownload /> Download Receipt PDF
                            </button>
                        )}
                    </div>
                )}

                {status === "error" && (
                    <div className="space-y-6 animate-in fade-in zoom-in duration-500">
                        <div className="w-20 h-20 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto text-rose-500">
                            <FaExclamationCircle size={48} />
                        </div>
                        <h2 className="text-2xl font-black text-foreground">Payment Not Completed</h2>
                        <p className="text-foreground-muted">{message}</p>
                        <Button
                            onClick={() => navigate("/dashboard/global-resources?tab=requests")}
                            variant="secondary"
                            className="w-full py-3 uppercase tracking-widest"
                        >
                            Return to Requests
                        </Button>
                    </div>
                )}
            </Card>
        </div>
    );
};

export default PaymentVerification;
