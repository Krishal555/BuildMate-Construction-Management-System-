import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import path from "path";
import fs from "fs";
import connectDB from "./config/db_connection.js";
import http from "http";
import { initSocket } from "./utils/socket.js";

// Import routes
import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectsRoutes.js";
import materialRoutes from "./routes/materialsRoutes.js";
import supplierRoutes from "./routes/suppliersRoutes.js";
import purchaseRequestRoutes from "./routes/purchaseRequestRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import companyRoutes from "./routes/companyRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import dailyMaterialLogRoutes from "./routes/dailyMaterialLogRoutes.js";
import userRoutes from "./routes/usersRoutes.js";
import auditLogRoutes from "./routes/auditLogRoutes.js";
import reportsRoutes from "./routes/reportsRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

// Newly Added Advanced Modules
import ganttRoutes from "./routes/ganttRoutes.js";
import labourRoutes from "./routes/labourRoutes.js";
import verificationRoutes from "./routes/verificationRoutes.js";
import riskRoutes from "./routes/riskRoutes.js";
import costRoutes from "./routes/costRoutes.js";

// Nepal Intelligence Platform
import rateRoutes from "./routes/rateRoutes.js";
import contractorRoutes from "./routes/contractorRoutes.js";
import estimateRoutes from "./routes/estimateRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

// Nepal Construction Lifecycle Modules
import legalDocRoutes from "./routes/legalDocRoutes.js";
import surveyRoutes from "./routes/surveyRoutes.js";
import designPermitRoutes from "./routes/designPermitRoutes.js";
import boqRoutes from "./routes/boqRoutes.js";
import inspectionRoutes from "./routes/inspectionRoutes.js";
import completionRoutes from "./routes/completionRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
dotenv.config();
const app = express();

// -------------------- Middleware --------------------
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use("/uploads", express.static("uploads"));

// -------------------- Connect MongoDB --------------------
connectDB();

// -------------------- API Routes --------------------
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/materials", materialRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchase-requests", purchaseRequestRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/companies", companyRoutes); // ✅ Companies CRUD
app.use("/api/payment", paymentRoutes);
app.use("/api/daily-logs", dailyMaterialLogRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reports/audit-logs", auditLogRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/notifications", notificationRoutes);

// Advanced Modules
app.use("/api/projects/:projectId/tasks", ganttRoutes);
app.use("/api/labour", labourRoutes);
app.use("/api/admin/verifications", verificationRoutes);
app.use("/api/projects/:projectId/risks", riskRoutes);
app.use("/api/projects/:projectId/costs", costRoutes);

// Nepal Intelligence Platform Modules
app.use("/api/rates", rateRoutes);
app.use("/api/contractors", contractorRoutes);
app.use("/api/estimates", estimateRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/ai", aiRoutes);

// ─── Nepal Construction Lifecycle Routes ─────────────────────────────────────
app.use("/api/legal-docs", legalDocRoutes);
app.use("/api/surveys", surveyRoutes);
app.use("/api/design-permits", designPermitRoutes);
app.use("/api/boq", boqRoutes);
app.use("/api/inspections", inspectionRoutes);
app.use("/api/completion", completionRoutes);
app.use("/api/projects/:projectId/chat", chatRoutes);
// -------------------- 404 Handler --------------------
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: "API endpoint not found" });
});

// -------------------- Global Error Handler --------------------
app.use((err, req, res, next) => {
  console.error("Global Error Handler:", err.stack || err);
  res.status(500).json({ success: false, message: "Server error occurred" });
});

// -------------------- Start Server --------------------
const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Initialize Socket.io
initSocket(server);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  // Log all registered routes
  if (app._router && app._router.stack) {
    console.log("Registered routes:");
    app._router.stack
      .filter((r) => r.route)
      .forEach((r) => {
        const methods = Object.keys(r.route.methods)
          .map((m) => m.toUpperCase())
          .join(", ");
        console.log(`${methods} ${r.route.path}`);
      });
  }
});
