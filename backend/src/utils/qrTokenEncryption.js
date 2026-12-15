import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const KEY_LENGTH = 32;
const AUTH_TAG_LENGTH = 16;
const VERSION = 1;

// Load and validate the dedicated QR encryption key.
const getQrEncryptionKey = () => {
  const key = process.env.QR_TOKEN_ENCRYPTION_KEY;

  if (!key) {
    throw new Error("QR_TOKEN_ENCRYPTION_KEY is not configured");
  }

  const decodedKey = Buffer.from(key, "base64");

  if (
    decodedKey.length !== KEY_LENGTH ||
    decodedKey.toString("base64") !== key
  ) {
    throw new Error(
      "QR_TOKEN_ENCRYPTION_KEY must be a valid 32-byte Base64 key",
    );
  }

  return decodedKey;
};

// Encrypt a QR token using AES-256-GCM.
export const encryptQrToken = (token) => {
  if (typeof token !== "string" || !token) {
    throw new Error("Invalid QR token");
  }

  const key = getQrEncryptionKey();
  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final(),
  ]);

  return {
    encryptionVersion: VERSION,
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
};

// Decrypt an existing QR token.
export const decryptQrToken = (encryptedData) => {
  const key = getQrEncryptionKey();

  if (
    !encryptedData ||
    encryptedData.encryptionVersion !== VERSION ||
    typeof encryptedData.iv !== "string" ||
    typeof encryptedData.authTag !== "string" ||
    typeof encryptedData.ciphertext !== "string"
  ) {
    throw new Error("Invalid encrypted QR token format");
  }

  const iv = Buffer.from(encryptedData.iv, "base64");
  const authTag = Buffer.from(encryptedData.authTag, "base64");
  const ciphertext = Buffer.from(encryptedData.ciphertext, "base64");

  if (
    iv.length !== IV_LENGTH ||
    authTag.length !== AUTH_TAG_LENGTH ||
    iv.toString("base64") !== encryptedData.iv ||
    authTag.toString("base64") !== encryptedData.authTag ||
    ciphertext.toString("base64") !== encryptedData.ciphertext
  ) {
    throw new Error("Invalid encrypted QR token");
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv);

  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
};
