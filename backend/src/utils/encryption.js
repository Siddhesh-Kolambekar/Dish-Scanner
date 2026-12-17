import env from "../config/env.js";
import { createAesGcmCodec } from "./aes-gcm.js";

// Private recipe contents (dish name and items).
const recipeCodec = createAesGcmCodec({
  key: env.dishEncryptionKey,
  label: "encrypted data",
  versionField: "version",
  serialize: JSON.stringify,
  deserialize: JSON.parse,
});

export const encryptData = recipeCodec.encrypt;
export const decryptData = recipeCodec.decrypt;
