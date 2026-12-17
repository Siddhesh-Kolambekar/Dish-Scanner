import * as dishRepository from "../repositories/dish.repository.js";
import { findUserSummaries } from "../repositories/user.repository.js";
import HttpError from "../utils/http-error.js";
import { parseUserIdList } from "../validators/share.validator.js";
import { assertValidDishId, getOwnedDishOrThrow } from "./dish.service.js";

// Share a dish with registered users (owner only).
/**
 * Shares a dish the caller owns with other users.
 *
 * @param {{ id: string, ownerId: string, userIds: unknown }} input
 * @throws {HttpError} 400, 403 or 404.
 */
export const shareDish = async ({ id, ownerId, userIds }) => {
  assertValidDishId(id);

  const recipientIds = parseUserIdList(userIds);

  if (recipientIds.includes(ownerId.toLowerCase())) {
    throw new HttpError(400, "You cannot share a dish with yourself");
  }

  await getOwnedDishOrThrow(id, ownerId, "Only the dish owner can share it");

  // Verify that all recipients exist and are active.
  const recipients = await findUserSummaries(recipientIds, {
    activeOnly: true,
  });

  if (recipients.length !== recipientIds.length) {
    throw new HttpError(
      404,
      "One or more recipients were not found or are inactive",
    );
  }

  const validRecipientIds = recipients.map((user) => user.id);

  const { committed, ownerChanged, alreadySharedIds } =
    await dishRepository.addRecipients(id, ownerId, validRecipientIds);

  if (ownerChanged) {
    throw new HttpError(403, "Only the dish owner can share it");
  }

  if (!committed) {
    if (alreadySharedIds.length === validRecipientIds.length) {
      throw new HttpError(
        409,
        "Dish is already shared with all selected users",
        {
          details: { alreadySharedIds },
        },
      );
    }

    throw new HttpError(404, "Dish could not be shared");
  }

  const newRecipientIds = validRecipientIds.filter(
    (userId) => !alreadySharedIds.includes(userId),
  );

  await dishRepository.addSharedIndexEntries(id, newRecipientIds);

  return {
    sharedCount: newRecipientIds.length,
    alreadySharedCount: alreadySharedIds.length,
    sharedUsers: recipients.filter((user) => newRecipientIds.includes(user.id)),
    alreadySharedIds,
  };
};

// Revoke access for one or multiple users (owner only).
/**
 * Stops sharing a dish the caller owns with the given users.
 *
 * @param {{ id: string, ownerId: string, userIds: unknown }} input
 * @throws {HttpError} 400, 403 or 404.
 */
export const unshareDish = async ({ id, ownerId, userIds }) => {
  assertValidDishId(id);

  const recipientIds = parseUserIdList(userIds);

  const initialDish = await getOwnedDishOrThrow(
    id,
    ownerId,
    "Only the dish owner can manage sharing",
  );

  const { committed, ownerChanged, dish } =
    await dishRepository.removeRecipients(id, ownerId, recipientIds);

  if (ownerChanged) {
    throw new HttpError(403, "Only the dish owner can manage sharing");
  }

  if (!committed) {
    throw new HttpError(404, "Dish could not be updated");
  }

  // Determine which users actually lost access.
  const originallySharedWith = new Set(
    (initialDish.sharedWith || []).map((sharedId) => sharedId.toLowerCase()),
  );

  // Firebase drops an empty list, so `sharedWith` may be missing.
  const remainingIds = new Set(
    (dish.sharedWith || []).map((sharedId) => sharedId.toLowerCase()),
  );

  const revokedUserIds = recipientIds.filter(
    (recipientId) =>
      originallySharedWith.has(recipientId) && !remainingIds.has(recipientId),
  );

  if (revokedUserIds.length > 0) {
    await dishRepository.removeSharedIndexEntries(id, revokedUserIds);
  }

  return {
    revokedCount: revokedUserIds.length,
    notSharedCount: recipientIds.length - revokedUserIds.length,
    revokedUserIds,
  };
};
