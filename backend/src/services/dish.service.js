import * as dishRepository from "../repositories/dish.repository.js";
import { findUserSummaries } from "../repositories/user.repository.js";
import {
  canAccessDish,
  isDishOwner,
  isDishSharedWith,
} from "../utils/dish-access.js";
import { decryptData, encryptData } from "../utils/encryption.js";
import { formatDish } from "../utils/formatters.js";
import HttpError from "../utils/http-error.js";
import {
  isNonEmptyArray,
  isSha256Hex,
  isValidDishId,
  isValidDishItems,
} from "../validators/dish.validator.js";

const INVALID_ITEMS_MESSAGE =
  "Each item must have a valid name, quantity, and calories";

const dishNotFound = () => new HttpError(404, "Dish not found");

const assertValidDishItems = (items) => {
  if (!isValidDishItems(items)) {
    throw new HttpError(400, INVALID_ITEMS_MESSAGE);
  }
};

const assertOptionalBoolean = (value, fieldName) => {
  if (value !== undefined && typeof value !== "boolean") {
    throw new HttpError(400, `${fieldName} must be a boolean`);
  }
};

/**
 * @param {string} id
 * @throws {HttpError} 400 if the ID is not a valid dish key.
 */
export const assertValidDishId = (id) => {
  if (!isValidDishId(id)) throw dishNotFound();
};

// Load a raw dish record by id, or throw 404.
/**
 * @param {string} id
 * @returns {Promise<import("../types.js").Dish>}
 * @throws {HttpError} 404 if the dish does not exist.
 */
export const getDishOrThrow = async (id) => {
  assertValidDishId(id);

  const dish = await dishRepository.findDishById(id);

  if (!dish) throw dishNotFound();

  return dish;
};

// Load a dish and require the user to own it, or throw 403.
/**
 * Like `getDishOrThrow`, but 403 with `forbiddenMessage` unless `userId` owns it.
 *
 * @param {string} id
 * @param {string} userId
 * @param {string} forbiddenMessage
 */
export const getOwnedDishOrThrow = async (id, userId, forbiddenMessage) => {
  const dish = await getDishOrThrow(id);

  if (!isDishOwner(dish, userId)) {
    throw new HttpError(403, forbiddenMessage);
  }

  return dish;
};

// Replace each dish's `sharedWith` user IDs with `{ id, name, email }`.
const attachSharedUsers = async (dishes) => {
  const userIds = [
    ...new Set(
      dishes.flatMap((dish) =>
        Array.isArray(dish.sharedWith) ? dish.sharedWith : [],
      ),
    ),
  ];

  const users = await findUserSummaries(userIds);
  const usersById = new Map(users.map((user) => [user.id, user]));

  return dishes.map((dish) => ({
    ...dish,
    sharedWith: (Array.isArray(dish.sharedWith) ? dish.sharedWith : [])
      .map((userId) => usersById.get(userId.toString()))
      .filter(Boolean),
  }));
};

const formatEntries = (entries) =>
  entries.map(([id, dish]) => formatDish(id, dish));

const formatSharedEntries = (entries, userId) =>
  entries
    .filter(([, dish]) => isDishSharedWith(dish, userId))
    .map(([id, dish]) => formatDish(id, dish));

/**
 * @param {{ ownerId: string, dishName: string, items: import("../types.js").DishItem[], isPublic?: boolean }} input
 * @throws {HttpError} 400 on invalid input.
 */
export const createDish = async ({ ownerId, dishName, items, isPublic }) => {
  if (
    typeof dishName !== "string" ||
    !dishName.trim() ||
    !isNonEmptyArray(items)
  ) {
    throw new HttpError(400, "Valid dish name and items are required");
  }

  assertValidDishItems(items);
  assertOptionalBoolean(isPublic, "isPublic");

  const normalizedDishName = dishName.trim();
  const isDishPublic = isPublic ?? false;

  const newDish = {
    ownerId,
    isPublic: isDishPublic,
    sharedWith: [],
  };

  if (isDishPublic) {
    // Public recipes remain readable for public discovery.
    newDish.dishName = normalizedDishName;
    newDish.items = items;
  } else {
    // Private recipe contents are encrypted before storage.
    newDish.encryptedContent = encryptData({
      dishName: normalizedDishName,
      items,
    });
  }

  const id = await dishRepository.createDish(newDish);

  return {
    id,
    ...newDish,
    dishName: normalizedDishName,
    items,
  };
};

export const getPublicDishes = async () =>
  attachSharedUsers(
    formatEntries(await dishRepository.findPublicDishEntries()),
  );

export const getPrivateDishes = async (userId) => {
  const entries = await dishRepository.findDishEntriesByOwner(userId);

  return attachSharedUsers(
    formatEntries(entries.filter(([, dish]) => dish.isPublic === false)),
  );
};

export const getDishesSharedWithUser = async (userId) =>
  attachSharedUsers(
    formatSharedEntries(
      await dishRepository.findIndexedSharedDishEntries(userId),
      userId,
    ),
  );

// Public, owned and shared dishes, without duplicates.
export const getAccessibleDishes = async (userId) => {
  const [publicEntries, ownedEntries, sharedEntries] = await Promise.all([
    dishRepository.findPublicDishEntries(),
    dishRepository.findDishEntriesByOwner(userId),
    dishRepository.findIndexedSharedDishEntries(userId),
  ]);

  const dishesById = new Map();

  [...formatEntries(publicEntries), ...formatEntries(ownedEntries)].forEach(
    (dish) => dishesById.set(dish.id, dish),
  );

  formatSharedEntries(sharedEntries, userId).forEach((dish) =>
    dishesById.set(dish.id, dish),
  );

  return Array.from(dishesById.values());
};

export const getDishesSharedByUser = async (ownerId) => {
  const entries = await dishRepository.findDishEntriesByOwner(ownerId);

  // Keep only dishes shared with at least one user.
  const sharedEntries = entries.filter(
    ([, dish]) => Array.isArray(dish.sharedWith) && dish.sharedWith.length > 0,
  );

  const recipientIds = [
    ...new Set(sharedEntries.flatMap(([, dish]) => dish.sharedWith)),
  ];

  const recipients = await findUserSummaries(recipientIds, {
    activeOnly: true,
  });
  const recipientsById = new Map(recipients.map((user) => [user.id, user]));

  return sharedEntries
    .map(([id, dish]) => {
      const sharedWith = [...new Set(dish.sharedWith)]
        .map((userId) => recipientsById.get(userId.toString()))
        .filter(Boolean);

      return {
        ...formatDish(id, dish),
        sharedCount: sharedWith.length,
        sharedWith,
      };
    })
    .filter((dish) => dish.sharedCount > 0);
};

/**
 * Returns a dish the user may access.
 *
 * @param {string} id
 * @param {string} [userId] Absent for logged-out requests.
 * @throws {HttpError} 403 or 404.
 */
export const getDishById = async (id, userId) => {
  const dish = await getDishOrThrow(id);

  if (!canAccessDish(dish, userId)) throw dishNotFound();

  return formatDish(id, dish);
};

export const updateDish = async ({
  id,
  userId,
  dishName,
  items,
  isPublic,
  touchesProtectedFields,
}) => {
  const dish = await getOwnedDishOrThrow(
    id,
    userId,
    "Only the dish owner can update it",
  );

  if (touchesProtectedFields) {
    throw new HttpError(400, "ownerId and sharedWith cannot be modified");
  }

  if (
    dishName !== undefined &&
    (typeof dishName !== "string" || !dishName.trim())
  ) {
    throw new HttpError(400, "Invalid dish name");
  }

  if (items !== undefined) {
    if (!isNonEmptyArray(items)) {
      throw new HttpError(400, "Items must be a non-empty array");
    }

    assertValidDishItems(items);
  }

  assertOptionalBoolean(isPublic, "isPublic");

  if (dishName === undefined && items === undefined && isPublic === undefined) {
    throw new HttpError(400, "At least one valid field is required");
  }

  // Read existing contents, supporting encrypted and older plaintext dishes.
  const currentContent = dish.encryptedContent
    ? decryptData(dish.encryptedContent)
    : { dishName: dish.dishName, items: dish.items };

  const updatedContent = {
    dishName:
      dishName !== undefined ? dishName.trim() : currentContent.dishName,
    items: items !== undefined ? items : currentContent.items,
  };

  const nextIsPublic = isPublic ?? dish.isPublic === true;

  const fields = { isPublic: nextIsPublic };

  if (nextIsPublic) {
    // Public recipe contents remain readable.
    fields.dishName = updatedContent.dishName;
    fields.items = updatedContent.items;
    fields.encryptedContent = null;
  } else {
    // Private recipe contents remain encrypted.
    fields.dishName = null;
    fields.items = null;
    fields.encryptedContent = encryptData(updatedContent);
  }

  await dishRepository.updateDish(id, fields);

  return formatDish(id, await dishRepository.findDishById(id));
};

/**
 * @param {string} id
 * @param {string} userId Must be the owner.
 * @throws {HttpError} 403 or 404.
 */
export const deleteDish = async (id, userId) => {
  const dish = await getOwnedDishOrThrow(
    id,
    userId,
    "Only the dish owner can delete it",
  );

  const qrTokenHash = dish.qr?.tokenHash;

  await dishRepository.deleteDish(id, {
    qrTokenHash: isSha256Hex(qrTokenHash) ? qrTokenHash : undefined,
    sharedWithUserIds: (Array.isArray(dish.sharedWith)
      ? dish.sharedWith
      : []
    ).filter((sharedUserId) => typeof sharedUserId === "string"),
  });
};
