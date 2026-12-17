import { decryptData } from "./encryption.js";

// The user fields that may be exposed to other users.
export const toUserSummary = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
});

// Return a consistent dish object with decrypted recipe contents.
export const formatDish = (id, dish) => {
  const { encryptedContent, qr, ...dishMetadata } = dish;

  const decryptedContent = encryptedContent
    ? decryptData(encryptedContent)
    : {};

  return {
    id,
    ...dishMetadata,
    ...decryptedContent,
  };
};
