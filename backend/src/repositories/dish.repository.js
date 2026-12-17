import firebaseDB from "../config/firebase.js";

// All Firebase Realtime Database access for dishes lives here.
const dishesRef = firebaseDB.ref("Dishes");
const userSharedDishesRef = firebaseDB.ref("UserSharedDishes");
const qrTokensRef = firebaseDB.ref("DishQrTokens");

const toEntries = (snapshot) => Object.entries(snapshot.val() || {});

const applyUpdates = (updates) => firebaseDB.ref().update(updates);

// ---- Reads. Dishes are returned as raw stored records (still encrypted).

/**
 * @param {string} id
 * @returns {Promise<import("../types.js").Dish|null>}
 */
export const findDishById = async (id) => {
  const snapshot = await dishesRef.child(id).once("value");

  return snapshot.exists() ? snapshot.val() : null;
};

// Entries are `[id, dish]` pairs.
export const findPublicDishEntries = async () =>
  toEntries(
    await dishesRef.orderByChild("isPublic").equalTo(true).once("value"),
  );

export const findDishEntriesByOwner = async (ownerId) =>
  toEntries(
    await dishesRef.orderByChild("ownerId").equalTo(ownerId).once("value"),
  );

// Dishes listed in the user's sharing index. Callers must still verify
// the dish's own `sharedWith` list before trusting the index.
export const findIndexedSharedDishEntries = async (userId) => {
  const indexSnapshot = await userSharedDishesRef.child(userId).once("value");

  const dishIds = Object.entries(indexSnapshot.val() || {})
    .filter(([, isShared]) => isShared === true)
    .map(([dishId]) => dishId);

  const snapshots = await Promise.all(
    dishIds.map((dishId) => dishesRef.child(dishId).once("value")),
  );

  return snapshots
    .filter((snapshot) => snapshot.exists())
    .map((snapshot) => [snapshot.key, snapshot.val()]);
};

export const findDishIdByQrTokenHash = async (tokenHash) => {
  const snapshot = await qrTokensRef.child(tokenHash).once("value");

  return snapshot.exists() ? snapshot.val() : null;
};

// ---- Writes.

/**
 * @param {object} dish Record to store.
 * @returns {Promise<string>} The new dish ID.
 */
export const createDish = async (dish) => {
  const dishRef = dishesRef.push();

  await dishRef.set(dish);

  return dishRef.key;
};

export const updateDish = (id, fields) => dishesRef.child(id).update(fields);

// Store a dish's QR record and index it by token hash, dropping the
// previous token's index entry.
export const saveQr = (id, qr, previousTokenHash) => {
  const updates = {
    [`Dishes/${id}/qr`]: qr,
    [`DishQrTokens/${qr.tokenHash}`]: id,
  };

  if (previousTokenHash) {
    updates[`DishQrTokens/${previousTokenHash}`] = null;
  }

  return applyUpdates(updates);
};

export const removeQr = (id, tokenHash) => {
  const updates = { [`Dishes/${id}/qr`]: null };

  if (tokenHash) {
    updates[`DishQrTokens/${tokenHash}`] = null;
  }

  return applyUpdates(updates);
};

// Delete a dish together with its QR index and sharing index entries.
export const deleteDish = (id, { qrTokenHash, sharedWithUserIds }) => {
  const updates = { [`Dishes/${id}`]: null };

  if (qrTokenHash) {
    updates[`DishQrTokens/${qrTokenHash}`] = null;
  }

  sharedWithUserIds.forEach((userId) => {
    updates[`UserSharedDishes/${userId}/${id}`] = null;
  });

  return applyUpdates(updates);
};

export const addSharedIndexEntries = (id, userIds) => {
  const updates = {};

  userIds.forEach((userId) => {
    updates[`UserSharedDishes/${userId}/${id}`] = true;
  });

  return applyUpdates(updates);
};

export const removeSharedIndexEntries = (id, userIds) => {
  const updates = {};

  userIds.forEach((userId) => {
    updates[`UserSharedDishes/${userId}/${id}`] = null;
  });

  return applyUpdates(updates);
};

// ---- Atomic changes to a dish's `sharedWith` list.

// Add recipients unless the owner changed concurrently.
// Resolves to `{ committed, ownerChanged, alreadySharedIds }`.
export const addRecipients = async (id, ownerId, recipientIds) => {
  let ownerChanged = false;
  let alreadySharedIds = [];

  const result = await dishesRef.child(id).transaction((currentDish) => {
    alreadySharedIds = [];
    ownerChanged = false;

    if (currentDish === null) {
      return currentDish;
    }

    if (currentDish.ownerId !== ownerId) {
      ownerChanged = true;
      return;
    }

    const sharedWith = Array.isArray(currentDish.sharedWith)
      ? currentDish.sharedWith
      : [];

    const existingIds = new Set(
      sharedWith.map((userId) => userId.toLowerCase()),
    );

    const newRecipientIds = recipientIds.filter((userId) => {
      if (existingIds.has(userId.toLowerCase())) {
        alreadySharedIds.push(userId);
        return false;
      }

      return true;
    });

    if (newRecipientIds.length === 0) {
      return;
    }

    return {
      ...currentDish,
      sharedWith: [...sharedWith, ...newRecipientIds],
    };
  });

  return { committed: result.committed, ownerChanged, alreadySharedIds };
};

// Remove recipients unless the owner changed concurrently.
// Resolves to `{ committed, ownerChanged, dish }` where `dish` is the
// stored record after the change.
export const removeRecipients = async (id, ownerId, recipientIds) => {
  let ownerChanged = false;

  const result = await dishesRef.child(id).transaction((currentDish) => {
    ownerChanged = false;

    if (currentDish === null) {
      return currentDish;
    }

    if (currentDish.ownerId !== ownerId) {
      ownerChanged = true;
      return;
    }

    const sharedWith = Array.isArray(currentDish.sharedWith)
      ? currentDish.sharedWith
      : [];

    return {
      ...currentDish,
      sharedWith: sharedWith.filter(
        (sharedUserId) => !recipientIds.includes(sharedUserId.toLowerCase()),
      ),
    };
  });

  return {
    committed: result.committed,
    ownerChanged,
    dish: result.snapshot.val(),
  };
};
