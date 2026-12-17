import express from "express";
import { rateLimit } from "express-rate-limit";

import { register, login } from "../controllers/auth.controller.js";

const router = express.Router();

// Authentication rate limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message:
      "Too many authentication attempts. Please try again after 15 minutes.",
  },
});

// Apply rate limiting to authentication endpoints
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);

export default router;
