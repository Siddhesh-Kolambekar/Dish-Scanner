import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

// Verify JWT and confirm that the user exists and is active.
const verifyToken = async (token) => {
  if (!process.env.JWT_SECRET) {
    const error = new Error("JWT_SECRET is not configured");
    error.code = "JWT_SECRET_MISSING";
    throw error;
  }

  // Restrict JWT verification to HS256.
  const decoded = jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ["HS256"],
  });

  // Validate JWT payload.
  if (
    !decoded ||
    typeof decoded.userId !== "string" ||
    !mongoose.isValidObjectId(decoded.userId) ||
    !Number.isInteger(decoded.tokenVersion)
  ) {
    const error = new Error("Invalid token payload");
    error.code = "INVALID_TOKEN";
    throw error;
  }

  // Fetch current account security information.
  const user = await User.findById(decoded.userId)
    .select("_id isActive tokenVersion")
    .lean();

  if (!user) {
    const error = new Error("User no longer exists");
    error.code = "USER_NOT_FOUND";
    throw error;
  }

  // Reject deactivated accounts.
  if (user.isActive !== true) {
    const error = new Error("Account is inactive");
    error.code = "ACCOUNT_INACTIVE";
    throw error;
  }

  // Reject tokens issued before the latest security change.
  if (decoded.tokenVersion !== (user.tokenVersion ?? 0)) {
    const error = new Error("Token version mismatch");
    error.code = "TOKEN_VERSION_MISMATCH";
    throw error;
  }

  return {
    userId: user._id.toString(),
  };
};

// Handle authentication errors consistently.
const handleAuthError = (error, res) => {
  if (error.code === "JWT_SECRET_MISSING") {
    console.error(error.message);

    return res.status(500).json({
      message: "Authentication service unavailable",
    });
  }

  if (
    [
      "INVALID_TOKEN",
      "USER_NOT_FOUND",
      "ACCOUNT_INACTIVE",
      "TOKEN_VERSION_MISMATCH",
    ].includes(error.code) ||
    ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(
      error.name,
    )
  ) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }

  // Database or unexpected authentication failure.
  console.error("Authentication verification error:", error);

  return res.status(503).json({
    message: "Authentication service temporarily unavailable",
  });
};

// Required authentication middleware.
export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token || token.split(/\s+/).length !== 1) {
      return res.status(401).json({
        message: "Invalid authorization format",
      });
    }

    req.user = await verifyToken(token);
    next();
  } catch (error) {
    return handleAuthError(error, res);
  }
};

// Optional authentication middleware.
export const optionalAuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return next();
    }

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Invalid authorization format",
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token || token.split(/\s+/).length !== 1) {
      return res.status(401).json({
        message: "Invalid authorization format",
      });
    }

    req.user = await verifyToken(token);

    next();
  } catch (error) {
    return handleAuthError(error, res);
  }
};
