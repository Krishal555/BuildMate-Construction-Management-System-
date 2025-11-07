// src/server.js
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db_connection.js";

// Import routes
import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectsRoutes.js";
import materialRoutes from "./routes/materialsRoutes.js";
import supplierRoutes from "./routes/suppliersRoutes.js";
import purchaseRequestRoutes from "./routes/purchaseRequestRoutes.js";

dotenv.config();
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
connectDB();

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/materials", materialRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchase-requests", purchaseRequestRoutes);

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
    
  // Log all registered routes safely
  if (app._router && app._router.stack) {
    console.log("Registered routes:");
    app._router.stack
      .filter(r => r.route) // only routes with path
      .forEach(r => {
        const methods = Object.keys(r.route.methods)
          .map(m => m.toUpperCase())
          .join(", ");
        console.log(`${methods} ${r.route.path}`);
      });
  }
});
