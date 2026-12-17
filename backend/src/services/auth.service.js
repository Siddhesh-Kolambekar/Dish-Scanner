import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import env from "../config/env.js";
import {
  createUser,
  findUserByEmail,
  findUserSecurityInfo,
} from "../repositories/user.repository.js";
import HttpError from "../utils/http-error.js";
import {
  getPasswordError,
  isValidEmail,
} from "../validators/auth.validator.js";

const BCRYPT_ROUNDS = 12;
const TOKEN_LIFETIME = "1d";
const MAX_NAME_LENGTH = 50;
const MAX_EMAIL_LENGTH = 254;
const DUPLICATE_KEY_ERROR = 11000;

const invalidToken = () => new HttpError(401, "Invalid or expired token");

const isFilledString = (value) => typeof value === "string" && value.trim();

/**
 * Creates a user.
 *
 * @param {{ name: string, email: string, password: string }} input
 * @throws {HttpError} 400 on invalid input, 409 if the email is taken.
 */
export const register = async ({ name, email, password } = {}) => {
  if (
    !isFilledString(name) ||
    !isFilledString(email) ||
    typeof password !== "string" ||
    !password
  ) {
    throw new HttpError(400, "All fields are required");
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (normalizedName.length > MAX_NAME_LENGTH) {
    throw new HttpError(400, "Name cannot exceed 50 characters");
  }

  if (
    normalizedEmail.length > MAX_EMAIL_LENGTH ||
    !isValidEmail(normalizedEmail)
  ) {
    throw new HttpError(400, "Please enter a valid email address");
  }

  const passwordError = getPasswordError(password);

  if (passwordError) {
    throw new HttpError(400, passwordError);
  }

  if (await findUserByEmail(normalizedEmail)) {
    throw new HttpError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await createUser({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword,
    });

    return { id: user._id, name: user.name, email: user.email };
  } catch (error) {
    // Lost a race with a concurrent registration for the same email.
    if (error.code === DUPLICATE_KEY_ERROR) {
      throw new HttpError(409, "Email already registered");
    }

    throw error;
  }
};

/**
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ token: string, user: import("../types.js").UserSummary }>}
 * @throws {HttpError} 401 on bad credentials.
 */
export const login = async ({ email, password } = {}) => {
  if (!isFilledString(email) || typeof password !== "string" || !password) {
    throw new HttpError(400, "Email and password are required");
  }

  const user = await findUserByEmail(email.trim().toLowerCase());
  const invalidCredentials = () =>
    new HttpError(401, "Invalid email or password");

  if (!user || user.isActive !== true) throw invalidCredentials();

  if (!(await bcrypt.compare(password, user.password))) {
    throw invalidCredentials();
  }

  const token = jwt.sign(
    {
      userId: user._id.toString(),
      tokenVersion: user.tokenVersion ?? 0,
    },
    env.jwtSecret,
    { expiresIn: TOKEN_LIFETIME, algorithm: "HS256" },
  );

  return {
    token,
    user: { id: user._id, name: user.name, email: user.email },
  };
};

// Verify a JWT and confirm the user still exists, is active and holds the
// current token version. Resolves to `{ userId }`.
/**
 * Verifies a JWT and its `tokenVersion` against the stored user.
 *
 * @param {string} token
 * @throws {HttpError} 401 if the token is invalid or revoked.
 */
export const verifyAccessToken = async (token) => {
  let decoded;

  try {
    decoded = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw invalidToken();
  }

  if (
    !decoded ||
    typeof decoded.userId !== "string" ||
    !mongoose.isValidObjectId(decoded.userId) ||
    !Number.isInteger(decoded.tokenVersion)
  ) {
    throw invalidToken();
  }

  let user;

  try {
    user = await findUserSecurityInfo(decoded.userId);
  } catch (error) {
    throw new HttpError(503, "Authentication service temporarily unavailable", {
      cause: error,
    });
  }

  if (
    !user ||
    user.isActive !== true ||
    decoded.tokenVersion !== (user.tokenVersion ?? 0)
  ) {
    throw invalidToken();
  }

  return { userId: user._id.toString() };
};
