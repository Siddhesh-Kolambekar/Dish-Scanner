import { createHash, randomBytes } from "crypto";

import * as dishRepository from "../repositories/dish.repository.js";
import { canAccessDish } from "../utils/dish-access.js";
import { formatDish } from "../utils/formatters.js";
import HttpError from "../utils/http-error.js";
import {
  decryptQrToken,
  encryptQrToken,
} from "../utils/qr-token-encryption.js";
import {
  isSha256Hex,
  isValidDishId,
  isValidQrToken,
} from "../validators/dish.validator.js";
import { getDishOrThrow, getOwnedDishOrThrow } from "./dish.service.js";

const QR_RECORD_VERSION = 1;

const invalidQr = () => new HttpError(404, "Invalid or unavailable QR code");

const generateQrToken = () => randomBytes(32).toString("base64url");

const hashQrToken = (token) => createHash("sha256").update(token).digest("hex");

// Create a new QR token for a dish, replacing any previous one.
/**
 * Creates (or replaces) the QR token for a dish the user owns.
 *
 * @param {string} id
 * @param {string} userId
 */
export const generateQr = async (id, userId) => {
  const dish = await getOwnedDishOrThrow(
    id,
    userId,
    "Only the dish owner can generate a QR code",
  );

  const token = generateQrToken();
  const previousTokenHash = dish.qr?.tokenHash;

  await dishRepository.saveQr(
    id,
    {
      tokenHash: hashQrToken(token),
      // The token is stored encrypted; only its hash is indexed.
      encryptedToken: encryptQrToken(token),
      createdAt: Date.now(),
      version: QR_RECORD_VERSION,
    },
    isSha256Hex(previousTokenHash) ? previousTokenHash : undefined,
  );

  return token;
};

// Return a dish's current QR token if the user may access the dish.
/**
 * @param {string} id
 * @param {string} userId Must be the owner.
 */
export const getQr = async (id, userId) => {
  const dish = await getDishOrThrow(id);

  if (!canAccessDish(dish, userId)) {
    throw new HttpError(404, "Dish not found");
  }

  if (
    !dish.qr ||
    typeof dish.qr.tokenHash !== "string" ||
    !dish.qr.encryptedToken
  ) {
    throw new HttpError(404, "QR code has not been generated");
  }

  const token = decryptQrToken(dish.qr.encryptedToken);

  // Verify that the encrypted token matches its stored hash.
  if (hashQrToken(token) !== dish.qr.tokenHash) {
    throw new HttpError(500, "QR token verification failed");
  }

  return token;
};

/**
 * @param {string} id
 * @param {string} userId Must be the owner.
 */
export const revokeQr = async (id, userId) => {
  const dish = await getOwnedDishOrThrow(
    id,
    userId,
    "Only the dish owner can revoke its QR code",
  );

  const tokenHash = dish.qr?.tokenHash;

  await dishRepository.removeQr(
    id,
    isSha256Hex(tokenHash) ? tokenHash : undefined,
  );
};

// Resolve a scanned token to its dish. `userId` is optional (anonymous scan).
/**
 * Resolves a QR token to its dish.
 *
 * @param {string} token
 * @param {string} [userId]
 * @throws {HttpError} 404 for unknown or revoked tokens.
 */
export const scanQr = async (token, userId) => {
  if (!isValidQrToken(token)) throw invalidQr();

  // Only the token's hash is ever looked up.
  const tokenHash = hashQrToken(token);
  const dishId = await dishRepository.findDishIdByQrTokenHash(tokenHash);

  if (dishId === null || !isValidDishId(dishId)) throw invalidQr();

  const dish = await dishRepository.findDishById(dishId);

  if (!dish) throw invalidQr();

  // Verify that the token is still the dish's active token.
  if (dish.qr?.tokenHash !== tokenHash) throw invalidQr();

  if (!canAccessDish(dish, userId)) throw invalidQr();

  // Decrypt only after access authorization.
  return formatDish(dishId, dish);
};
