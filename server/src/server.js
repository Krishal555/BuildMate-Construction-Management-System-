import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import session from "express-session";
import MongoStore from "connect-mongo"; // for session storage in MongoDB
import connectDB from "./config/db_connection.js";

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

dotenv.config();
const app = express();

// -------------------- Middleware --------------------
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Session setup (optional if using JWT)
app.use(
  session({
    secret: process.env.SESSION_SECRET || "your-session-secret",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  })
);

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
app.listen(PORT, () => {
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
