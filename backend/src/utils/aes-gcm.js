import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const VERSION = 1;

const isCanonicalBase64 = (buffer, text) => buffer.toString("base64") === text;

/**
 * Build an AES-256-GCM encrypt/decrypt pair.
 *
 * @param {object} options
 * @param {string} options.key Base64-encoded 32-byte key.
 * @param {string} options.label Used in error messages ("encrypted data").
 * @param {string} options.versionField Name of the version field in the stored payload.
 * @param {(value: any) => string} options.serialize Value -> plaintext string.
 * @param {(text: string) => any} options.deserialize Plaintext string -> value.
 */
export const createAesGcmCodec = ({
  key,
  label,
  versionField,
  serialize,
  deserialize,
}) => {
  const keyBuffer = Buffer.from(key, "base64");

  if (keyBuffer.length !== KEY_LENGTH || !isCanonicalBase64(keyBuffer, key)) {
    throw new Error(
      `Encryption key for ${label} must be a valid 32-byte Base64 key`,
    );
  }

  const encrypt = (value) => {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, keyBuffer, iv);

    const encrypted = Buffer.concat([
      cipher.update(serialize(value), "utf8"),
      cipher.final(),
    ]);

    return {
      [versionField]: VERSION,
      iv: iv.toString("base64"),
      authTag: cipher.getAuthTag().toString("base64"),
      ciphertext: encrypted.toString("base64"),
    };
  };

  const decrypt = (payload) => {
    if (
      !payload ||
      payload[versionField] !== VERSION ||
      typeof payload.iv !== "string" ||
      typeof payload.authTag !== "string" ||
      typeof payload.ciphertext !== "string"
    ) {
      throw new Error(`Invalid ${label} format`);
    }

    const iv = Buffer.from(payload.iv, "base64");
    const authTag = Buffer.from(payload.authTag, "base64");
    const ciphertext = Buffer.from(payload.ciphertext, "base64");

    if (
      iv.length !== IV_LENGTH ||
      authTag.length !== AUTH_TAG_LENGTH ||
      !isCanonicalBase64(iv, payload.iv) ||
      !isCanonicalBase64(authTag, payload.authTag) ||
      !isCanonicalBase64(ciphertext, payload.ciphertext)
    ) {
      throw new Error(`Invalid ${label}`);
    }

    const decipher = createDecipheriv(ALGORITHM, keyBuffer, iv);

    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);

    return deserialize(decrypted.toString("utf8"));
  };

  return { encrypt, decrypt };
};
