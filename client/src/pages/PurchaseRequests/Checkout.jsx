import React, { useState, useEffect, useContext } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { usePermissions } from "../../hooks/usePermissions.js";

import {
  initiateKhaltiPayment,
  verifyKhaltiPayment,
  processCashPayment,
  getPurchaseRequest
} from "../../services/dashboardService.js";

import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import Card from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";

import {
  FaMoneyBillWave,
  FaShieldAlt,
  FaArrowLeft,
  FaCheckCircle,
  FaLock,
  FaBuilding,
  FaUser,
  FaBox
} from "react-icons/fa";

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
  const [processingPayment, setProcessingPayment] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const canPay =
    request?.status === "Accepted" ||
    request?.status === "PAYMENT_APPROVED";

  /* ---------------- FETCH REQUEST ---------------- */
  useEffect(() => {
    const fetchRequest = async () => {
      if (!request && id && token) {
        setLoading(true);
        try {
          const res = await getPurchaseRequest(token, id);
          const data = res?.data;

          if (!data) throw new Error("Request not found");

          setRequest(data);
        } catch (err) {
          setError(err.message || "Failed to load request");
          setTimeout(() => navigate("/dashboard/global-resources?tab=requests"), 2000);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchRequest();
  }, [request, id, token, navigate]);

  /* ---------------- KHALTI CALLBACK ---------------- */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pidx = params.get("pidx");
    const status = params.get("status");

    if (pidx && status === "Completed") {
      handleKhaltiVerify(pidx);
    }
  }, []);

  const handleKhaltiVerify = async (pidx) => {
    setLoading(true);
    try {
      const res = await verifyKhaltiPayment(token, pidx);

      if (res?.status === "Completed") {
        setSuccessMessage("Payment successful!");
        setTimeout(() => navigate("/dashboard/global-resources?tab=requests"), 1500);
      }
    } catch (err) {
      setError(err.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- PAYMENT HANDLER ---------------- */
  const handleConfirmPayment = async () => {
    if (!selectedMethod || !request) return;
    if (!verifyAction("pay", request.projectId)) return;
    if (!canPay) {
      setError("This request is not eligible for payment.");
      return;
    }

    if (processingPayment) return;
    setProcessingPayment(true);
    setError("");

    try {
      if (selectedMethod === "Khalti") {
        const res = await initiateKhaltiPayment(token, request._id);

        if (res?.payment_url) {
          window.location.assign(res.payment_url);
        } else {
          throw new Error("Failed to initiate payment");
        }
      }

      if (selectedMethod === "Cash") {
        await processCashPayment(token, request._id);
        setSuccessMessage("Cash payment initiated");
        setTimeout(() => navigate("/dashboard/global-resources?tab=requests"), 1500);
      }
    } catch (err) {
      setError(err.message || "Payment failed");
    } finally {
      setProcessingPayment(false);
    }
  };

  /* ---------------- LOADING ---------------- */
  if (loading && !request) {
    return <Loading message="Loading checkout..." />;
  }

  if (!request) {
    return (
      <ErrorNotification
        message="Request not found"
        onClose={() => navigate("/dashboard/global-resources?tab=requests")}
      />
    );
  }

  if (!canPay) {
    return (
      <ErrorNotification
        message={`Payment not allowed. Current status: ${request.status}`}
        onClose={() => navigate("/dashboard/global-resources?tab=requests")}
      />
    );
  }

  const amount = request.totalAmount || 0;

  return (
    <div className="max-w-6xl mx-auto py-6 space-y-6">

      {error && (
        <ErrorNotification message={error} onClose={() => setError("")} />
      )}
      {successMessage && (
        <SuccessNotification message={successMessage} onClose={() => setSuccessMessage("")} />
      )}

      {/* BACK */}
      <Button variant="ghost" onClick={() => navigate(-1)}>
        <FaArrowLeft /> Back
      </Button>

      {/* HEADER */}
      <PageHeader
        eyebrow="Checkout"
        title="Secure Payment"
        description={`Pay for ${request.material}`}
        actions={<FaLock className="text-emerald-500" />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT */}
        <div className="lg:col-span-2 space-y-6">

          {/* METHOD */}
          <Card className="p-6">
            <h2 className="font-bold mb-4">Select Payment Method</h2>

            <div className="grid md:grid-cols-2 gap-4">

              {/* KHALTI */}
              <button
                onClick={() => setSelectedMethod("Khalti")}
                className={`p-5 border rounded-xl ${
                  selectedMethod === "Khalti"
                    ? "border-purple-500 bg-purple-500/10"
                    : "border-border"
                }`}
              >
                <h3 className="font-bold">Khalti</h3>
                <p className="text-xs">Online Payment</p>
              </button>

              {/* CASH */}
              <button
                onClick={() => setSelectedMethod("Cash")}
                className={`p-5 border rounded-xl ${
                  selectedMethod === "Cash"
                    ? "border-green-500 bg-green-500/10"
                    : "border-border"
                }`}
              >
                <h3 className="font-bold">Cash</h3>
                <p className="text-xs">Pay on delivery</p>
              </button>

            </div>
          </Card>

          {/* DETAILS */}
          <Card className="p-6 space-y-3">
            <h2 className="font-bold">Order Details</h2>

            <p><FaUser /> {request.requesterId?.name}</p>
            <p><FaBuilding /> {request.supplierId?.name}</p>
            <p><FaBox /> {request.material}</p>
          </Card>

        </div>

        {/* RIGHT */}
        <Card className="p-6 space-y-4">

          <h2 className="font-bold">Summary</h2>

          <p className="text-xl font-bold text-emerald-500">
            NPR {amount.toLocaleString()}
          </p>

          <Button
            onClick={handleConfirmPayment}
            disabled={!selectedMethod || processingPayment}
            loading={processingPayment}
            className="w-full"
          >
            Pay with {selectedMethod || "..."}
          </Button>

        </Card>

      </div>
    </div>
  );
};

export default Checkout;