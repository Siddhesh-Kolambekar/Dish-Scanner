import mongoose from "mongoose";

import { createHash, randomBytes } from "crypto";
import firebaseDB from "../config/firebase.js";
import User from "../models/User.js";
import { encryptData, decryptData } from "../utils/encryption.js";
import { encryptQrToken, decryptQrToken } from "../utils/qrTokenEncryption.js";

const dishesRef = firebaseDB.ref("Dishes");
const userSharedDishesRef = firebaseDB.ref("UserSharedDishes");

// Validate Firebase Realtime Database keys.
const isValidDishId = (id) =>
  typeof id === "string" &&
  id.length > 0 &&
  id.length <= 768 &&
  !/[.#$\[\]/]/.test(id);

const generateQrToken = () => {
  return randomBytes(32).toString("base64url");
};

const hashQrToken = (token) => {
  return createHash("sha256").update(token).digest("hex");
};

const isValidQrToken = (token) => {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
};

// Return a consistent dish object with decrypted recipe contents.
const formatDish = (id, dish) => {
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

// Remove recipe items from collection/list API responses.
// Individual dish details continue to use formatDish() directly.
const formatDishListItem = (dish) => {
  const { items, ...dishMetadata } = dish;
  return dishMetadata;
};

const enrichSharedWith = async (dishes) => {
  const allUserIds = [
    ...new Set(
      dishes.flatMap((dish) =>
        Array.isArray(dish.sharedWith) ? dish.sharedWith : [],
      ),
    ),
  ];

  if (allUserIds.length === 0) {
    return dishes.map((dish) => ({
      ...dish,
      sharedWith: [],
    }));
  }

  const users = await User.find({
    _id: { $in: allUserIds },
  })
    .select("_id name email")
    .lean();

  const usersMap = new Map(
    users.map((user) => [
      user._id.toString(),
      {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    ]),
  );

  return dishes.map((dish) => ({
    ...dish,
    sharedWith: (dish.sharedWith || [])
      .map((userId) => usersMap.get(userId.toString()))
      .filter(Boolean),
  }));
};

// Create a dish.
export const createDish = async (req, res) => {
  try {
    const { dishName, items, isPublic } = req.body;

    if (
      typeof dishName !== "string" ||
      !dishName.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        message: "Valid dish name and items are required",
      });
    }

    // Validate individual dish items
    const invalidItems = items.some(
      (item) =>
        !item ||
        typeof item !== "object" ||
        Array.isArray(item) ||
        typeof item.name !== "string" ||
        !item.name.trim() ||
        typeof item.quantity !== "number" ||
        !Number.isFinite(item.quantity) ||
        !item.quantity < 0 ||
        typeof item.calories !== "number" ||
        !Number.isFinite(item.calories) ||
        item.calories < 0,
    );

    if (invalidItems) {
      return res.status(400).json({
        message: "Each item must have a valid name, quantity, and calories",
      });
    }

    if (isPublic !== undefined && typeof isPublic !== "boolean") {
      return res.status(400).json({
        message: "isPublic must be a boolean",
      });
    }

    const normalizedDishName = dishName.trim();
    const isDishPublic = isPublic ?? false;

    const newDish = {
      ownerId: req.user.userId,
      isPublic: isDishPublic,
      sharedWith: [],
    };

    if (isDishPublic) {
      // Public recipes remain readable for public discovery.
      newDish.dishName = normalizedDishName;
      newDish.items = items;
    } else {
      // Private recipe contents are encrypted before Firebase storage.
      newDish.encryptedContent = encryptData({
        dishName: normalizedDishName,
        items,
      });
    }

    const newDishRef = dishesRef.push();

    await newDishRef.set(newDish);

    return res.status(201).json({
      message: "Dish created successfully",
      dish: {
        id: newDishRef.key,
        ...newDish,
        dishName: normalizedDishName,
        items,
      },
    });
  } catch (error) {
    console.error("Create dish error:", error);

    return res.status(500).json({
      message: "Failed to create dish",
    });
  }
};

export const generateDishQR = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dishRef = dishesRef.child(id);
    const snapshot = await dishRef.once("value");

    if (!snapshot.exists()) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dish = snapshot.val();

    if (dish.ownerId !== req.user.userId) {
      return res.status(403).json({
        message: "Only the dish owner can generate a QR code",
      });
    }

    const token = generateQrToken();
    const tokenHash = hashQrToken(token);

    // Encrypt the token before storing it.
    const encryptedToken = encryptQrToken(token);

    const oldTokenHash = dish.qr?.tokenHash;

    const updates = {
      [`Dishes/${id}/qr`]: {
        tokenHash,
        encryptedToken,
        createdAt: Date.now(),
        version: 1,
      },
      [`DishQrTokens/${tokenHash}`]: id,
    };

    if (
      typeof oldTokenHash === "string" &&
      /^[a-f0-9]{64}$/.test(oldTokenHash)
    ) {
      updates[`DishQrTokens/${oldTokenHash}`] = null;
    }

    await firebaseDB.ref().update(updates);

    return res.status(201).json({
      message: "QR code generated successfully",
      token,
    });
  } catch (error) {
    console.error("Generate QR error:", error);

    return res.status(500).json({
      message: "Failed to generate QR code",
    });
  }
};

export const getDishQR = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const snapshot = await dishesRef.child(id).once("value");

    if (!snapshot.exists()) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dish = snapshot.val();

    const userId = req.user?.userId;

    const isOwner = userId === dish.ownerId;

    const isShared =
      typeof userId === "string" &&
      Array.isArray(dish.sharedWith) &&
      dish.sharedWith.includes(userId);

    const canAccess = dish.isPublic === true || isOwner || isShared;

    if (!canAccess) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    if (
      !dish.qr ||
      typeof dish.qr.tokenHash !== "string" ||
      !dish.qr.encryptedToken
    ) {
      return res.status(404).json({
        message: "QR code has not been generated",
      });
    }

    const token = decryptQrToken(dish.qr.encryptedToken);

    // Verify that the encrypted token matches its stored hash.
    if (hashQrToken(token) !== dish.qr.tokenHash) {
      return res.status(500).json({
        message: "QR token verification failed",
      });
    }

    return res.status(200).json({
      message: "QR code retrieved successfully",
      token,
    });
  } catch (error) {
    console.error("Get QR error:", error);

    return res.status(500).json({
      message: "Failed to retrieve QR code",
    });
  }
};

export const revokeDishQR = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dishRef = dishesRef.child(id);
    const snapshot = await dishRef.once("value");

    if (!snapshot.exists()) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dish = snapshot.val();

    if (dish.ownerId !== req.user.userId) {
      return res.status(403).json({
        message: "Only the dish owner can revoke its QR code",
      });
    }

    const tokenHash = dish.qr?.tokenHash;

    const updates = {
      [`Dishes/${id}/qr`]: null,
    };

    if (typeof tokenHash === "string" && /^[a-f0-9]{64}$/.test(tokenHash)) {
      updates[`DishQrTokens/${tokenHash}`] = null;
    }

    await firebaseDB.ref().update(updates);

    return res.status(200).json({
      message: "QR code revoked successfully",
    });
  } catch (error) {
    console.error("Revoke QR error:", error);

    return res.status(500).json({
      message: "Failed to revoke QR code",
    });
  }
};

export const scanDishQR = async (req, res) => {
  try {
    const { token } = req.body;

    if (!isValidQrToken(token)) {
      return res.status(404).json({
        message: "Invalid or unavailable QR code",
      });
    }

    // Hash the scanned token before database lookup.
    const tokenHash = hashQrToken(token);

    // Direct lookup using the SHA-256 index.
    const tokenSnapshot = await firebaseDB
      .ref("DishQrTokens")
      .child(tokenHash)
      .once("value");

    if (!tokenSnapshot.exists()) {
      return res.status(404).json({
        message: "Invalid or unavailable QR code",
      });
    }

    const dishId = tokenSnapshot.val();

    if (!isValidDishId(dishId)) {
      return res.status(404).json({
        message: "Invalid or unavailable QR code",
      });
    }

    const dishSnapshot = await dishesRef.child(dishId).once("value");

    if (!dishSnapshot.exists()) {
      return res.status(404).json({
        message: "Invalid or unavailable QR code",
      });
    }

    const dish = dishSnapshot.val();

    // Verify that the token is still the dish's active token.
    if (dish.qr?.tokenHash !== tokenHash) {
      return res.status(404).json({
        message: "Invalid or unavailable QR code",
      });
    }

    // Public recipes can be accessed without authentication.
    const isOwner = req.user?.userId === dish.ownerId;

    const isShared =
      typeof req.user?.userId === "string" &&
      Array.isArray(dish.sharedWith) &&
      dish.sharedWith.includes(req.user.userId);

    const canAccess = dish.isPublic === true || isOwner || isShared;

    if (!canAccess) {
      return res.status(404).json({
        message: "Invalid or unavailable QR code",
      });
    }

    // Decrypt only after access authorization.
    return res.status(200).json(formatDish(dishId, dish));
  } catch (error) {
    console.error("Scan dish QR error:", error);

    return res.status(500).json({
      message: "Failed to scan QR code",
    });
  }
};

// Get all public dishes (public page).
export const getPublicDishes = async (req, res) => {
  try {
    const snapshot = await dishesRef
      .orderByChild("isPublic")
      .equalTo(true)
      .once("value");

    const data = snapshot.val() || {};

    const dishes = Object.entries(data).map(([id, dish]) =>
      formatDish(id, dish),
    );

    const enrichedDishes = await enrichSharedWith(dishes);

    // The public list is also used by the frontend to decide whether owner
    // controls (Edit/Delete/Share) should be displayed.
    const result = enrichedDishes.map(({ items, ...dish }) => ({
      ...dish,
      isOwner: Boolean(req.user?.userId && req.user.userId === dish.ownerId),
    }));

    return res.status(200).json(result);
  } catch (error) {
    console.error("Get public dishes error:", error);

    return res.status(500).json({
      message: "Failed to fetch public dishes",
    });
  }
};

// Get private dishes owned by the logged-in user.
export const getPrivateDishes = async (req, res) => {
  try {
    const userId = req.user.userId;

    const snapshot = await dishesRef
      .orderByChild("ownerId")
      .equalTo(userId)
      .once("value");

    const data = snapshot.val() || {};

    const dishes = Object.entries(data)
      .filter(([, dish]) => dish.isPublic === false)
      .map(([id, dish]) => formatDish(id, dish));

    const enrichedDishes = await enrichSharedWith(dishes);

    return res.status(200).json(enrichedDishes.map(formatDishListItem));
  } catch (error) {
    console.error("Get private dishes error:", error);

    return res.status(500).json({
      message: "Failed to fetch private dishes",
    });
  }
};

// Get dishes shared with the logged-in user.
export const getSharedDishes = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Fetch shared dish references.
    const sharedSnapshot = await userSharedDishesRef
      .child(userId)
      .once("value");

    const sharedDishIds = Object.entries(sharedSnapshot.val() || {})
      .filter(([, isShared]) => isShared === true)
      .map(([dishId]) => dishId);

    // Fetch shared dishes.
    const sharedDishSnapshots = await Promise.all(
      sharedDishIds.map((dishId) => dishesRef.child(dishId).once("value")),
    );

    const dishes = sharedDishSnapshots
      .filter((snapshot) => snapshot.exists())
      .map((snapshot) => {
        const dish = snapshot.val();
        const id = snapshot.key;

        // Verify actual sharing permission.
        const isShared =
          Array.isArray(dish.sharedWith) && dish.sharedWith.includes(userId);

        return isShared ? formatDish(id, dish) : null;
      })
      .filter(Boolean);

    const enrichedDishes = await enrichSharedWith(dishes);

    return res.status(200).json(enrichedDishes.map(formatDishListItem));
  } catch (error) {
    console.error("Get shared dishes error:", error);

    return res.status(500).json({
      message: "Failed to fetch shared dishes",
    });
  }
};

// Get dishes accessible to the logged-in user.
export const getDishes = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Fetch public, owned, and shared dish references.
    const [publicSnapshot, ownerSnapshot, sharedSnapshot] = await Promise.all([
      dishesRef.orderByChild("isPublic").equalTo(true).once("value"),

      dishesRef.orderByChild("ownerId").equalTo(userId).once("value"),

      userSharedDishesRef.child(userId).once("value"),
    ]);

    const dishesMap = new Map();

    // Add public dishes.
    Object.entries(publicSnapshot.val() || {}).forEach(([id, dish]) => {
      dishesMap.set(id, formatDish(id, dish));
    });

    // Add owned dishes.
    Object.entries(ownerSnapshot.val() || {}).forEach(([id, dish]) => {
      dishesMap.set(id, formatDish(id, dish));
    });

    // Fetch only dishes shared with this user.
    const sharedDishIds = Object.entries(sharedSnapshot.val() || {})
      .filter(([, isShared]) => isShared === true)
      .map(([dishId]) => dishId);

    const sharedDishSnapshots = await Promise.all(
      sharedDishIds.map((dishId) => dishesRef.child(dishId).once("value")),
    );

    sharedDishSnapshots.forEach((snapshot) => {
      if (!snapshot.exists()) return;

      const dish = snapshot.val();
      const id = snapshot.key;

      // Verify actual sharing permission before returning.
      const isShared =
        Array.isArray(dish.sharedWith) && dish.sharedWith.includes(userId);

      if (isShared) {
        dishesMap.set(id, formatDish(id, dish));
      }
    });

    return res
      .status(200)
      .json(Array.from(dishesMap.values(), formatDishListItem));
  } catch (error) {
    console.error("Get dishes error:", error);

    return res.status(500).json({
      message: "Failed to fetch dishes",
    });
  }
};

// Get dishes shared by the logged-in user.
export const getDishesSharedByMe = async (req, res) => {
  try {
    const ownerId = req.user.userId;

    // Fetch all dishes owned by the logged-in user.
    const snapshot = await dishesRef
      .orderByChild("ownerId")
      .equalTo(ownerId)
      .once("value");

    const ownedDishes = Object.entries(snapshot.val() || {});

    // Keep only dishes shared with at least one user.
    const sharedDishes = ownedDishes.filter(
      ([, dish]) =>
        Array.isArray(dish.sharedWith) && dish.sharedWith.length > 0,
    );

    // Collect unique recipient IDs.
    const recipientIds = [
      ...new Set(sharedDishes.flatMap(([, dish]) => dish.sharedWith)),
    ];

    // Fetch recipient details from MongoDB.
    const users = recipientIds.length
      ? await User.find({
          _id: { $in: recipientIds },
          isActive: true,
        })
          .select("_id name email")
          .lean()
      : [];

    // Create recipient lookup.
    const usersMap = new Map(
      users.map((user) => [
        user._id.toString(),
        {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        },
      ]),
    );

    // Format dishes and attach recipient details.
    const result = sharedDishes
      .map(([id, dish]) => {
        const sharedWith = [...new Set(dish.sharedWith)]
          .map((userId) => usersMap.get(userId.toString()))
          .filter(Boolean);

        return {
          ...formatDishListItem(formatDish(id, dish)),
          sharedCount: sharedWith.length,
          sharedWith,
        };
      })
      .filter((dish) => dish.sharedCount > 0);

    return res.status(200).json(result);
  } catch (error) {
    console.error("Get dishes shared by me error:", error);

    return res.status(500).json({
      message: "Failed to fetch dishes shared by you",
    });
  }
};

// Get an individual dish.
export const getDishById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const snapshot = await dishesRef.child(id).once("value");

    if (!snapshot.exists()) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dish = snapshot.val();
    const userId = req.user?.userId;

    const isOwner = userId === dish.ownerId;

    const isShared =
      typeof userId === "string" &&
      Array.isArray(dish.sharedWith) &&
      dish.sharedWith.includes(userId);

    const canAccess = dish.isPublic === true || isOwner || isShared;

    if (!canAccess) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    return res.status(200).json({
      ...formatDish(id, dish),
      isOwner,
    });
  } catch (error) {
    console.error("Get dish error:", error);

    return res.status(500).json({
      message: "Failed to fetch dish",
    });
  }
};

// Update a dish (owner only).
export const updateDish = async (req, res) => {
  try {
    const { id } = req.params;
    const { dishName, items, isPublic } = req.body;

    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dishRef = dishesRef.child(id);
    const snapshot = await dishRef.once("value");

    if (!snapshot.exists()) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dish = snapshot.val();

    if (dish.ownerId !== req.user.userId) {
      return res.status(403).json({
        message: "Only the dish owner can update it",
      });
    }

    if (
      Object.hasOwn(req.body, "ownerId") ||
      Object.hasOwn(req.body, "sharedWith")
    ) {
      return res.status(400).json({
        message: "ownerId and sharedWith cannot be modified",
      });
    }

    if (
      dishName !== undefined &&
      (typeof dishName !== "string" || !dishName.trim())
    ) {
      return res.status(400).json({
        message: "Invalid dish name",
      });
    }

    if (items !== undefined) {
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          message: "Items must be a non-empty array",
        });
      }

      const invalidItems = items.some(
        (item) =>
          !item ||
          typeof item !== "object" ||
          Array.isArray(item) ||
          typeof item.name !== "string" ||
          !item.name.trim() ||
          typeof item.quantity !== "number" ||
          !Number.isFinite(item.quantity) ||
          !item.quantity < 0 ||
          typeof item.calories !== "number" ||
          !Number.isFinite(item.calories) ||
          item.calories < 0,
      );

      if (invalidItems) {
        return res.status(400).json({
          message: "Each item must have a valid name, quantity, and calories",
        });
      }
    }

    if (isPublic !== undefined && typeof isPublic !== "boolean") {
      return res.status(400).json({
        message: "isPublic must be a boolean",
      });
    }

    if (
      dishName === undefined &&
      items === undefined &&
      isPublic === undefined
    ) {
      return res.status(400).json({
        message: "At least one valid field is required",
      });
    }

    // Read existing contents, supporting encrypted and older plaintext dishes.
    const currentContent = dish.encryptedContent
      ? decryptData(dish.encryptedContent)
      : {
          dishName: dish.dishName,
          items: dish.items,
        };

    const updatedContent = {
      dishName:
        dishName !== undefined ? dishName.trim() : currentContent.dishName,
      items: items !== undefined ? items : currentContent.items,
    };

    const nextIsPublic = isPublic ?? dish.isPublic === true;

    const updates = {
      isPublic: nextIsPublic,
    };

    if (nextIsPublic) {
      // Public recipe contents remain readable.
      updates.dishName = updatedContent.dishName;
      updates.items = updatedContent.items;
      updates.encryptedContent = null;
    } else {
      // Private recipe contents remain encrypted.
      updates.dishName = null;
      updates.items = null;
      updates.encryptedContent = encryptData(updatedContent);
    }

    await dishRef.update(updates);

    const updatedSnapshot = await dishRef.once("value");

    return res.status(200).json({
      message: "Dish updated successfully",
      dish: formatDish(id, updatedSnapshot.val()),
    });
  } catch (error) {
    console.error("Update dish error:", error);

    return res.status(500).json({
      message: "Failed to update dish",
    });
  }
};

// Delete a dish (owner only).
export const deleteDish = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dishRef = dishesRef.child(id);
    const snapshot = await dishRef.once("value");

    if (!snapshot.exists()) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    if (snapshot.val().ownerId !== req.user.userId) {
      return res.status(403).json({
        message: "Only the dish owner can delete it",
      });
    }

    const sharedWith = Array.isArray(snapshot.val().sharedWith)
      ? snapshot.val().sharedWith
      : [];

    const updates = {
      [`Dishes/${id}`]: null,
    };

    // Remove the QR token index too.
    const qrTokenHash = snapshot.val().qr?.tokenHash;

    if (typeof qrTokenHash === "string" && /^[a-f0-9]{64}$/.test(qrTokenHash)) {
      updates[`DishQrTokens/${qrTokenHash}`] = null;
    }

    sharedWith.forEach((userId) => {
      if (typeof userId === "string") {
        updates[`UserSharedDishes/${userId}/${id}`] = null;
      }
    });

    await firebaseDB.ref().update(updates);

    return res.status(200).json({
      message: "Dish deleted successfully",
    });
  } catch (error) {
    console.error("Delete dish error:", error);

    return res.status(500).json({
      message: "Failed to delete dish",
    });
  }
};

// Share a dish with a registered user (owner only).

export const shareDish = async (req, res) => {
  try {
    const { id } = req.params;
    const { userIds } = req.body;

    // Validate dish ID.
    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    // Validate recipient array.
    if (
      !Array.isArray(userIds) ||
      userIds.length === 0 ||
      userIds.length > 50
    ) {
      return res.status(400).json({
        message: "Provide between 1 and 50 user IDs",
      });
    }

    // Validate individual IDs.
    if (
      !userIds.every(
        (userId) =>
          typeof userId === "string" && mongoose.isValidObjectId(userId),
      )
    ) {
      return res.status(400).json({
        message: "One or more user IDs are invalid",
      });
    }

    // Remove duplicate IDs and normalize their format.
    const recipientIds = [
      ...new Set(userIds.map((userId) => userId.toLowerCase())),
    ];

    const ownerId = req.user.userId;

    // Prevent sharing with the dish owner.
    if (recipientIds.includes(ownerId.toLowerCase())) {
      return res.status(400).json({
        message: "You cannot share a dish with yourself",
      });
    }

    // Verify dish existence.
    const dishRef = dishesRef.child(id);
    const snapshot = await dishRef.once("value");

    if (!snapshot.exists()) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    const dish = snapshot.val();

    // Only the owner can share.
    if (dish.ownerId !== ownerId) {
      return res.status(403).json({
        message: "Only the dish owner can share it",
      });
    }

    // Verify that all recipients exist and are active.
    const recipients = await User.find({
      _id: { $in: recipientIds },
      isActive: true,
    })
      .select("_id name email")
      .lean();

    if (recipients.length !== recipientIds.length) {
      return res.status(404).json({
        message: "One or more recipients were not found or are inactive",
      });
    }

    const validRecipientIds = recipients.map((user) => user._id.toString());

    let ownerChanged = false;
    let alreadySharedIds = [];

    // Atomically add recipients to the dish.
    const result = await dishRef.transaction((currentDish) => {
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

      const newRecipientIds = validRecipientIds.filter((userId) => {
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

    if (ownerChanged) {
      return res.status(403).json({
        message: "Only the dish owner can share it",
      });
    }

    if (!result.committed) {
      if (alreadySharedIds.length === validRecipientIds.length) {
        return res.status(409).json({
          message: "Dish is already shared with all selected users",
          alreadySharedIds,
        });
      }

      return res.status(404).json({
        message: "Dish could not be shared",
      });
    }

    // Update Firebase sharing index for newly added recipients.
    const newRecipientIds = validRecipientIds.filter(
      (userId) => !alreadySharedIds.includes(userId),
    );

    const updates = {};

    newRecipientIds.forEach((userId) => {
      updates[`UserSharedDishes/${userId}/${id}`] = true;
    });

    await firebaseDB.ref().update(updates);

    return res.status(200).json({
      message: "Dish sharing completed successfully",
      sharedCount: newRecipientIds.length,
      alreadySharedCount: alreadySharedIds.length,
      sharedUsers: recipients
        .filter((user) => newRecipientIds.includes(user._id.toString()))
        .map((user) => ({
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        })),
      alreadySharedIds,
    });
  } catch (error) {
    console.error("Share dish error:", error);

    return res.status(500).json({
      message: "Failed to share dish",
    });
  }
};

// Revoke access for one or multiple users (owner only).
export const unshareDish = async (req, res) => {
  try {
    const { id, userId } = req.params;

    // Support both the new array and the legacy single-user route.
    const requestedUserIds = req.body?.userIds ?? (userId ? [userId] : null);

    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    if (
      !Array.isArray(requestedUserIds) ||
      requestedUserIds.length === 0 ||
      requestedUserIds.length > 50
    ) {
      return res.status(400).json({
        message: "Provide between 1 and 50 user IDs",
      });
    }

    if (
      !requestedUserIds.every(
        (id) => typeof id === "string" && mongoose.isValidObjectId(id),
      )
    ) {
      return res.status(400).json({
        message: "One or more user IDs are invalid",
      });
    }

    // Normalize and remove duplicate IDs.
    const recipientIds = [
      ...new Set(requestedUserIds.map((id) => id.toLowerCase())),
    ];

    const dishRef = dishesRef.child(id);
    const initialSnapshot = await dishRef.once("value");

    if (!initialSnapshot.exists()) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    if (initialSnapshot.val().ownerId !== req.user.userId) {
      return res.status(403).json({
        message: "Only the dish owner can manage sharing",
      });
    }

    let ownerChanged = false;

    // Atomically remove recipients from the dish.
    const result = await dishRef.transaction((dish) => {
      ownerChanged = false;

      if (dish === null) {
        return dish;
      }

      if (dish.ownerId !== req.user.userId) {
        ownerChanged = true;
        return;
      }

      const sharedWith = Array.isArray(dish.sharedWith) ? dish.sharedWith : [];

      const updatedSharedWith = sharedWith.filter(
        (sharedUserId) => !recipientIds.includes(sharedUserId.toLowerCase()),
      );

      return {
        ...dish,
        sharedWith: updatedSharedWith,
      };
    });

    if (ownerChanged) {
      return res.status(403).json({
        message: "Only the dish owner can manage sharing",
      });
    }

    if (!result.committed) {
      return res.status(404).json({
        message: "Dish could not be updated",
      });
    }

    // Determine which users actually lost access.
    const updatedDish = result.snapshot.val();

    const originallySharedWith = new Set(
      (initialSnapshot.val().sharedWith || []).map((id) => id.toLowerCase()),
    );

    const remainingIds = new Set(
      (updatedDish.sharedWith || []).map((id) => id.toLowerCase()),
    );

    const revokedUserIds = recipientIds.filter(
      (id) => originallySharedWith.has(id) && !remainingIds.has(id),
    );

    // Remove sharing indexes for revoked recipients.
    const updates = {};

    revokedUserIds.forEach((recipientId) => {
      updates[`UserSharedDishes/${recipientId}/${id}`] = null;
    });

    if (Object.keys(updates).length > 0) {
      await firebaseDB.ref().update(updates);
    }

    return res.status(200).json({
      message: "Dish access revoked successfully",
      revokedCount: revokedUserIds.length,
      notSharedCount: recipientIds.length - revokedUserIds.length,
      revokedUserIds,
    });
  } catch (error) {
    console.error("Unshare dish error:", error);

    return res.status(500).json({
      message: "Failed to revoke dish access",
    });
  }
};
