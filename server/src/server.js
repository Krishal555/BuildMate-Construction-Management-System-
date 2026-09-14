import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import connectDB from "./config/db_connection.js";
import http from "http";
import { initSocket } from "./utils/socket.js";
import { AppError } from "./utils/AppError.js";

// Core route imports
import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectsRoutes.js";
import materialRoutes from "./routes/materialsRoutes.js";
import supplierRoutes from "./routes/suppliersRoutes.js";
import purchaseRequestRoutes from "./routes/purchaseRequestRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import dailyMaterialLogRoutes from "./routes/dailyMaterialLogRoutes.js";
import userRoutes from "./routes/usersRoutes.js";
import auditLogRoutes from "./routes/auditLogRoutes.js";
import reportsRoutes from "./routes/reportsRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import projectMemberRoutes from "./routes/projectMemberRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import companyRoutes from "./routes/companyRoutes.js";

// Advanced modules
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

import supplierVisibilityRoutes from "./routes/supplierVisibilityRoutes.js";

// Load environment variables
dotenv.config();

// Validate critical env vars on startup
const REQUIRED_ENV = ["MONGO_URI", "JWT_SECRET"];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`FATAL: Missing required environment variables: ${missing.join(", ")}`);
  console.error("Create a .env file or set these variables in your hosting dashboard.");
  process.exit(1);
}
const PORT = process.env.PORT ? Number(process.env.PORT) : 5004;
if (process.env.NODE_ENV === "production" && !process.env.FRONTEND_URL) {
  console.warn("WARN: FRONTEND_URL not set. CORS may reject frontend requests.");
}

const app = express();

 // Request logging (method, url, status, response time)
 app.use((req, res, next) => {
   if (!req.url.startsWith("/api")) return next();
   const start = Date.now();
   res.on("finish", () => {
     const ms = Date.now() - start;
     const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "log";
     if (process.env.NODE_ENV !== "production" || level !== "log") {
       console[level](`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
     }
   });
   next();
 });

 // CORS configuration
const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.CLIENT_URL,
  process.env.VITE_API_URL,
].filter(Boolean).map((origin) => origin.replace(/\/+$/, ""));

const corsOptions = {
  credentials: true,
  origin:
    process.env.NODE_ENV === "production"
      ? (origin, callback) => {
          if (!origin) return callback(null, true);
          if (allowedOrigins.includes(origin)) return callback(null, true);
          return callback(null, false);
        }
      : allowedOrigins.length
      ? allowedOrigins
      : true,
};

app.use(cors(corsOptions));

// Security headers
app.use(helmet());

// Rate limiting — general API
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Please try again later." },
});
app.use("/api", generalLimiter);

// Stricter rate limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many auth attempts. Please try again later." },
});
app.use("/api/auth", authLimiter);

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use("/uploads", express.static(path.resolve("uploads")));

// Serve static client assets in production
if (process.env.NODE_ENV === "production") {
  const clientDist = path.resolve(__dirname, "../../client/dist");
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    // SPA fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(clientDist, "index.html"));
    });
  } else {
    console.warn("Client build not found at", clientDist, "– run `npm run build` in client.");
  }
}

// Database connection
connectDB();

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/project-members", projectMemberRoutes);
app.use("/api/materials", materialRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchase-requests", purchaseRequestRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/daily-logs", dailyMaterialLogRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reports/audit-logs", auditLogRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/companies", companyRoutes);

// Advanced module routes
app.use("/api/projects/:projectId/tasks", ganttRoutes);
app.use("/api/labour", labourRoutes);
app.use("/api/admin/verifications", verificationRoutes);
app.use("/api/projects/:projectId/risks", riskRoutes);
app.use("/api/projects/:projectId/costs", costRoutes);

// Intelligence platform routes
app.use("/api/rates", rateRoutes);
app.use("/api/contractors", contractorRoutes);
app.use("/api/estimates", estimateRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/supplier", supplierVisibilityRoutes);
app.use("/api/ai", aiRoutes);

// Lifecycle routes
app.use("/api/legal-docs", legalDocRoutes);
app.use("/api/surveys", surveyRoutes);
app.use("/api/design-permits", designPermitRoutes);
app.use("/api/boq", boqRoutes);
app.use("/api/inspections", inspectionRoutes);
app.use("/api/completion", completionRoutes);
app.use("/api/projects/:projectId/chat", chatRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "ok", service: "buildmate-api" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: "API endpoint not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Global Error Handler:", err.stack || err);

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: messages.join("; "), error: "ValidationError" });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({ success: false, message: `Duplicate ${field}`, error: "DuplicateKey" });
  }

  // Mongoose cast error (invalid ObjectId, etc.)
  if (err.name === "CastError") {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}`, error: "CastError" });
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") return res.status(401).json({ success: false, message: "Invalid token", error: "JsonWebTokenError" });
  if (err.name === "TokenExpiredError") return res.status(401).json({ success: false, message: "Token expired", error: "TokenExpiredError" });

  // Known AppError
  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : "Server error occurred";
  res.status(statusCode).json({ success: false, message, error: err.name || "Error" });
});

// Start server
const startServer = (port) => {
  const srv = http.createServer(app);
  initSocket(srv);
  srv.listen(port, () => console.log(`Server running on port ${port}`));
  srv.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${port} already in use, trying next port...`);
      startServer(port + 1);
    } else {
      console.error('Server error:', err);
    }
  });
};

startServer(PORT);
