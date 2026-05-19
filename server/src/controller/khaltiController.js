import axios from "axios";
import PurchaseRequest from "../models/PurchaseRequest.js";
import PaymentTransaction from "../models/PaymentTransaction.js";
import Invoice from "../models/Invoice.js";
import Project from "../models/Project.js";
import { addResourceFromRequestToProject } from "../utils/projectMaterials.js";
import { notifyUsers } from "../utils/notifications.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";

const getKhaltiConfig = () => {
    const secretKey = process.env.KHALTI_SECRET_KEY?.trim();
    const isLive = secretKey?.startsWith("live");
    const baseUrl = isLive
        ? "https://khalti.com/api/v2"
        : "https://a.khalti.com/api/v2";

    return { secretKey, baseUrl };
};

// ==================== INITIATE KHALTI PAYMENT ====================
export const initiateKhaltiPayment = async (req, res) => {
    try {
        const { requestId } = req.body;
        const request = await PurchaseRequest.findById(requestId)
            .populate("requesterId", "name email phone")
            .populate("projectId", "title");

        if (!request) {
            return res.status(404).json({ message: "Purchase request not found" });
        }

        // Check if request is in valid state for payment
        if (request.status !== "Accepted") {
            return res.status(400).json({ 
                message: `Payment can only be initiated for accepted requests. Current status: ${request.status}` 
            });
        }

        if (request.paymentStatus === "Paid") {
            return res.status(400).json({ message: "This request has already been paid" });
        }

        if (!request.totalAmount || request.totalAmount <= 0) {
            return res.status(400).json({ message: "Invalid amount. Total amount must be greater than 0." });
        }

        const { secretKey, baseUrl } = getKhaltiConfig();

        // Amount must be an integer (rounded) and in paisa. Minimum 1000 paisa (10 NPR).
        const amountInPaisa = Math.round(request.totalAmount * 100);

        const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');

        let safePhone = (request.requesterId?.phone || "9800000000").replace(/\D/g, '');
        if (safePhone.length !== 10) safePhone = "9800000000"; // Fallback to safe 10-digit default if invalid

        const payload = {
            return_url: `${frontendUrl}/dashboard/payment-verification`,
            website_url: frontendUrl,
            amount: amountInPaisa,
            purchase_order_id: `PR_${request._id.toString()}`,
            purchase_order_name: `Material Supply - ${request.material} - ${request.projectId?.title || 'Project'}`,
            customer_info: {
                name: (request.requesterId?.name || "BuildMate User").substring(0, 49),
                email: request.requesterId?.email || "user@buildmate.com",
                phone: safePhone
            }
        };

        const response = await axios.post(
            `${baseUrl}/epayment/initiate/`,
            payload,
            {
                headers: {
                    Authorization: `Key ${secretKey}`,
                    "Content-Type": "application/json"
                }
            }
        );

        if (response.data && response.data.payment_url) {
            request.khaltiPidx = response.data.pidx;
            request.paymentMethod = "Khalti";
            await request.save();

            // Create pending payment transaction
            const transaction = await PaymentTransaction.create({
                requestId: request._id,
                projectId: request.projectId._id,
                payerId: request.requesterId._id,
                payeeId: request.supplierId._id,
                amount: request.totalAmount,
                paymentMethod: "Khalti",
                status: "Pending",
                khaltiPidx: response.data.pidx
            });

            request.paymentTransactionId = transaction._id;
            await request.save();

            res.json({
                payment_url: response.data.payment_url,
                pidx: response.data.pidx,
                transactionId: transaction._id
            });
        } else {
            res.status(400).json({ message: "Khalti failed to provide a payment URL", details: response.data });
        }
    } catch (error) {
        const errorData = error.response?.data || error.message;
        const status = error.response?.status || 500;

        if (status === 401) {
            return res.status(401).json({
                message: "Khalti Authorization Failed",
                error: "The KHALTI_SECRET_KEY in your server's .env file is either missing, invalid, or has the wrong environment prefix (must start with 'test_' for test URLs).",
                khalti_details: errorData
            });
        }

        res.status(status).json({
            message: "Failed to initiate payment with Khalti",
            error: typeof errorData === 'object' ? (errorData.message || "Unknown Khalti Error") : errorData
        });
    }
};

// ==================== VERIFY KHALTI PAYMENT ====================
export const verifyKhaltiPayment = async (req, res) => {
    try {
        const { pidx } = req.body;

        // --- DEV MODE BYPASS FOR KHALTI 504 ERRORS ---
        if (pidx && pidx.startsWith("SIMULATED_")) {
            const requestId = pidx.replace("SIMULATED_", "");
            const request = await PurchaseRequest.findById(requestId)
                .populate("projectId", "title")
                .populate("requesterId", "name email")
                .populate("supplierId", "name email");

            if (request) {
                const alreadyPaid = request.paymentStatus === "Paid";
                
                request.paymentStatus = "Paid";
                request.status = "Paid";
                request.paymentMethod = "Khalti";
                request.khaltiPidx = pidx;
                request.paidAt = new Date();
                await request.save();

                if (!alreadyPaid) {
                    await addResourceFromRequestToProject(request);
                    
                    // Update or create payment transaction
                    if (request.paymentTransactionId) {
                        await PaymentTransaction.findByIdAndUpdate(request.paymentTransactionId, {
                            status: "Completed",
                            paidAt: new Date(),
                            khaltiPidx: pidx
                        });
                    }

                    // Update invoice
                    if (request.invoiceId) {
                        await Invoice.findByIdAndUpdate(request.invoiceId, {
                            status: "Paid",
                            paidDate: new Date(),
                            paymentTransactionId: request.paymentTransactionId
                        });
                        await Invoice.findById(request.invoiceId).then(inv => 
                            inv?.addHistory("Paid", request.requesterId._id, "Payment completed via Khalti (simulated)")
                        );
                    }

                    const project = await Project.findById(request.projectId._id || request.projectId);
                    const stakeholders = project ? [
                        project.user, ...(project.clients || []), project.projectManager, ...(project.engineers || [])
                    ] : [];
                    const supplierId = request.supplierId._id || request.supplierId;

                    await notifyUsers(
                        [...stakeholders, supplierId], 
                        "Payment Successful", 
                        `Simulated Payment of Rs. ${request.totalAmount} for project ${request.projectId.title || "Project"} was successful.`, 
                        "Payment"
                    );
                }
                return res.json({ message: "Simulated Payment successful", status: "Completed", request });
            }
            return res.status(404).json({ message: "Purchase request matching this payment not found" });
        }
        // --- END DEV MODE BYPASS ---

        const { secretKey, baseUrl } = getKhaltiConfig();

        const response = await axios.post(
            `${baseUrl}/epayment/lookup/`,
            { pidx },
            {
                headers: {
                    Authorization: `Key ${secretKey}`,
                    "Content-Type": "application/json"
                }
            }
        );

        if (response.data.status === "Completed") {
            const request = await PurchaseRequest.findOne({ khaltiPidx: pidx })
                .populate("projectId", "title")
                .populate("requesterId", "name email")
                .populate("supplierId", "name email");
                
            if (request) {
                // To avoid duplicate additions, check current status before updating
                const alreadyPaid = request.paymentStatus === "Paid";

                request.paymentStatus = "Paid";
                request.status = "Paid";
                request.paidAt = new Date();
                await request.save();

                if (!alreadyPaid) {
                    await addResourceFromRequestToProject(request);

                    // Update payment transaction
                    if (request.paymentTransactionId) {
                        await PaymentTransaction.findByIdAndUpdate(request.paymentTransactionId, {
                            status: "Completed",
                            paidAt: new Date(),
                            khaltiPidx: pidx,
                            khaltiResponse: response.data
                        });
                    }

                    // Update invoice
                    if (request.invoiceId) {
                        await Invoice.findByIdAndUpdate(request.invoiceId, {
                            status: "Paid",
                            paidDate: new Date(),
                            paymentTransactionId: request.paymentTransactionId
                        });
                        await Invoice.findById(request.invoiceId).then(inv => 
                            inv?.addHistory("Paid", request.requesterId._id, "Payment completed via Khalti")
                        );
                    }

                    // Notify stakeholders & supplier
                    const project = await Project.findById(request.projectId._id || request.projectId);

                    const stakeholders = project ? [
                        project.user,
                        ...(project.clients || []),
                        project.projectManager,
                        ...(project.engineers || [])
                    ] : [];

                    const supplierId = request.supplierId._id || request.supplierId;

                    await notifyUsers(
                        [...stakeholders, supplierId],
                        "Payment Successful",
                        `Payment of Rs. ${request.totalAmount} for project ${request.projectId.title || "Project"} was successful via Khalti.`,
                        "success"
                    );
                }

                return res.json({ message: "Payment successful", status: "Completed", request });
            } else {
                return res.status(404).json({ message: "Purchase request matching this payment not found" });
            }
        }

        res.status(400).json({ message: `Payment is in ${response.data.status} state`, status: response.data.status });
    } catch (error) {
        const errorData = error.response?.data || error.message;
        res.status(error.response?.status || 500).json({
            message: "Failed to verify payment with Khalti",
            error: typeof errorData === 'object' ? (errorData.message || "Unknown Khalti Error") : errorData
        });
    }
};

// ==================== GET PAYMENT STATUS ====================
export const getPaymentStatus = async (req, res) => {
    try {
        const { requestId } = req.params;
        
        const request = await PurchaseRequest.findById(requestId)
            .populate("paymentTransactionId")
            .populate("invoiceId");
            
        if (!request) {
            return res.status(404).json({ message: "Purchase request not found" });
        }

        res.json({
            success: true,
            data: {
                requestId: request._id,
                status: request.status,
                paymentStatus: request.paymentStatus,
                paymentMethod: request.paymentMethod,
                totalAmount: request.totalAmount,
                transaction: request.paymentTransactionId,
                invoice: request.invoiceId,
                paidAt: request.paidAt
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch payment status" });
    }
};