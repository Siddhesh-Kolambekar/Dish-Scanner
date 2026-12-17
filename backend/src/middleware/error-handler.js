import HttpError from "../utils/http-error.js";
import logger from "../utils/logger.js";

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    message: "Route not found",
  });
};

// Centralized error handler.
export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof HttpError) {
    if (error.statusCode >= 500) {
      logger.error(
        `${req.method} ${req.originalUrl} failed: ${error.message}`,
        error.cause ?? error,
      );
    }

    return res
      .status(error.statusCode)
      .json({ message: error.message, ...error.details });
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

  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, error);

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
};
