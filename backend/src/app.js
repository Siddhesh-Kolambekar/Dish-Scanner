import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import authRoutes from "./routes/authRoutes.js";
import dishRoutes from "./routes/dishRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const app = express();

// HTTP security headers
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Request body parsing
app.use(express.json({ limit: "1mb" }));

// General API rate limiter
// const apiLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   limit: 300,
//   standardHeaders: "draft-8",
//   legacyHeaders: false,
//   message: {
//     message: "Too many requests. Please try again later.",
//   },
// });

// app.use("/api", apiLimiter);

// API routes
app.use("/api", authRoutes);
app.use("/api/dishes", dishRoutes);
app.use("/api/users", userRoutes);

// Health check
app.get("/", (req, res) => {
  res.json({
    message: "Dish Scanner API is running",
  });
});

// Handle unknown routes
app.use((req, res, next) => {
  res.status(404).json({
    message: "Route not found",
  });
});

// Centralized error handler
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  // Invalid JSON request body
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      message: "Invalid JSON request body",
    });
  }

  // Request body exceeds configured limit
  if (error.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body is too large",
    });
  }

  // Log unexpected server errors
  console.error("Unhandled Express error:", {
    message: error.message,
    method: req.method,
    path: req.originalUrl,
    timestamp: new Date().toISOString(),
  });

  const statusCode =
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode < 500
      ? error.statusCode
      : 500;

  return res.status(statusCode).json({
    message:
      statusCode === 500
        ? "Internal server error"
        : error.message || "Request failed",
  });
});

export default app;
