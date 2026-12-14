import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const KEY_LENGTH = 32;
const KEY_VERSION = 1;

// Load and validate the encryption key.
const getEncryptionKey = () => {
  const key = process.env.DISH_ENCRYPTION_KEY;

  if (!key) {
    throw new Error("DISH_ENCRYPTION_KEY is not configured");
  }

  const decodedKey = Buffer.from(key, "base64");

  if (
    decodedKey.length !== KEY_LENGTH ||
    decodedKey.toString("base64") !== key
  ) {
    throw new Error("DISH_ENCRYPTION_KEY must be a valid 32-byte Base64 key");
  }

  return decodedKey;
};

// Encrypt recipe contents using AES-256-GCM.
export const encryptData = (data) => {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(data), "utf8"),
    cipher.final(),
  ]);

  return {
    version: KEY_VERSION,
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
};

// Decrypt recipe contents and verify their authentication tag.
export const decryptData = (encryptedData) => {
  const key = getEncryptionKey();

  if (
    !encryptedData ||
    encryptedData.version !== KEY_VERSION ||
    typeof encryptedData.iv !== "string" ||
    typeof encryptedData.authTag !== "string" ||
    typeof encryptedData.ciphertext !== "string"
  ) {
    throw new Error("Invalid encrypted data format");
  }

  const iv = Buffer.from(encryptedData.iv, "base64");
  const authTag = Buffer.from(encryptedData.authTag, "base64");
  const ciphertext = Buffer.from(encryptedData.ciphertext, "base64");

  if (
    iv.length !== IV_LENGTH ||
    authTag.length !== 16 ||
    iv.toString("base64") !== encryptedData.iv ||
    authTag.toString("base64") !== encryptedData.authTag ||
    ciphertext.toString("base64") !== encryptedData.ciphertext
  ) {
    throw new Error("Invalid encrypted data");
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv);

  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return JSON.parse(decrypted.toString("utf8"));
};
