import { verifyAccessToken } from "../services/auth.service.js";
import HttpError from "../utils/http-error.js";
import asyncHandler from "./async-handler.js";

const BEARER_PREFIX = "Bearer ";

const invalidFormat = () => new HttpError(401, "Invalid authorization format");

// Pull the token out of a `Bearer <token>` header value.
const extractBearerToken = (authHeader) => {
  const token = authHeader.slice(BEARER_PREFIX.length).trim();

  if (!token || token.split(/\s+/).length !== 1) throw invalidFormat();

  return token;
};

// Required authentication.
export const authMiddleware = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith(BEARER_PREFIX)) {
    throw new HttpError(401, "Authentication required");
  }

  req.user = await verifyAccessToken(extractBearerToken(authHeader));
  next();
});

// Authentication when a header is present; anonymous otherwise.
export const optionalAuthMiddleware = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) return next();

  if (!authHeader.startsWith(BEARER_PREFIX)) throw invalidFormat();

  req.user = await verifyAccessToken(extractBearerToken(authHeader));
  next();
});
