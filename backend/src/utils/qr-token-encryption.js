import env from "../config/env.js";
import { createAesGcmCodec } from "./aes-gcm.js";

// QR tokens are stored encrypted with their own dedicated key.
const qrTokenCodec = createAesGcmCodec({
  key: env.qrTokenEncryptionKey,
  label: "encrypted QR token",
  versionField: "encryptionVersion",
  serialize: (token) => {
    if (typeof token !== "string" || !token) {
      throw new Error("Invalid QR token");
    }

    return token;
  },
  deserialize: (text) => text,
});

export const encryptQrToken = qrTokenCodec.encrypt;
export const decryptQrToken = qrTokenCodec.decrypt;
