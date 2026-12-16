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
  return createHash("sha256")
    .update(token)
    .digest("hex");
};

const isValidQrToken = (token) => {
  return (
    typeof token === "string" &&
    /^[A-Za-z0-9_-]{43}$/.test(token)
  );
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
        typeof item.quantity !== "string" ||
        !item.quantity.trim() ||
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

    return res.status(200).json(dishes);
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

    return res.status(200).json(dishes);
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
      sharedDishIds.map((dishId) =>
        dishesRef.child(dishId).once("value"),
      ),
    );

    const dishes = sharedDishSnapshots
      .filter((snapshot) => snapshot.exists())
      .map((snapshot) => {
        const dish = snapshot.val();
        const id = snapshot.key;

        // Verify actual sharing permission.
        const isShared =
          Array.isArray(dish.sharedWith) &&
          dish.sharedWith.includes(userId);

        return isShared ? formatDish(id, dish) : null;
      })
      .filter(Boolean);

    return res.status(200).json(dishes);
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

    return res.status(200).json(Array.from(dishesMap.values()));
  } catch (error) {
    console.error("Get dishes error:", error);

    return res.status(500).json({
      message: "Failed to fetch dishes",
    });
  }
};

// Get an individual dish through its QR code.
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

    const isOwner = dish.ownerId === req.user.userId;

    const isShared =
      Array.isArray(dish.sharedWith) &&
      dish.sharedWith.some(
        (sharedUserId) =>
          typeof sharedUserId === "string" &&
          sharedUserId.toLowerCase() === req.user.userId.toLowerCase(),
      );

    const canAccess = dish.isPublic === true || isOwner || isShared;

    if (!canAccess) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    return res.status(200).json(formatDish(id, dish));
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
          typeof item.quantity !== "string" ||
          !item.quantity.trim() ||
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

    if (
      typeof qrTokenHash === "string" &&
      /^[a-f0-9]{64}$/.test(qrTokenHash)
    ) {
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
    const { email } = req.body;

    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        message: "Recipient email is required",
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
        message: "Only the dish owner can share it",
      });
    }

    const recipient = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!recipient) {
      return res.status(404).json({
        message: "Registered recipient not found",
      });
    }

    const recipientId = recipient._id.toString();

    if (recipientId === req.user.userId) {
      return res.status(400).json({
        message: "You already own this dish",
      });
    }

    let alreadyShared = false;
    let ownerChanged = false;

    const result = await dishRef.transaction((currentDish) => {
      if (currentDish === null) {
        return currentDish;
      }

      if (currentDish.ownerId !== req.user.userId) {
        ownerChanged = true;
        return;
      }

      const sharedWith = Array.isArray(currentDish.sharedWith)
        ? currentDish.sharedWith
        : [];

      if (sharedWith.includes(recipientId)) {
        alreadyShared = true;
        return;
      }

      return {
        ...currentDish,
        sharedWith: [...sharedWith, recipientId],
      };
    });

    if (ownerChanged) {
      return res.status(403).json({
        message: "Only the dish owner can share it",
      });
    }

    if (alreadyShared) {
      return res.status(409).json({
        message: "Dish is already shared with this user",
      });
    }

    if (!result.committed) {
      return res.status(404).json({
        message: "Dish could not be shared",
      });
    }

    await userSharedDishesRef
      .child(recipientId)
      .child(id)
      .set(true);

    return res.status(200).json({
      message: "Dish shared successfully",
    });
  } catch (error) {
    console.error("Share dish error:", error);

    return res.status(500).json({
      message: "Failed to share dish",
    });
  }
};

// Revoke a user's access (owner only).
export const unshareDish = async (req, res) => {
  try {
    const { id, userId } = req.params;

    if (!isValidDishId(id)) {
      return res.status(404).json({
        message: "Dish not found",
      });
    }

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    const dishRef = dishesRef.child(id);

    let ownerChanged = false;
    let userWasShared = false;

    const result = await dishRef.transaction((dish) => {
      if (dish === null) return dish;

      if (dish.ownerId !== req.user.userId) {
        ownerChanged = true;
        return;
      }

      const sharedWith = Array.isArray(dish.sharedWith) ? dish.sharedWith : [];

      userWasShared = sharedWith.some(
        (sharedUserId) => sharedUserId.toLowerCase() === userId.toLowerCase(),
      );

      if (!userWasShared) return;

      return {
        ...dish,
        sharedWith: sharedWith.filter(
          (sharedUserId) => sharedUserId.toLowerCase() !== userId.toLowerCase(),
        ),
      };
    });

    if (ownerChanged) {
      return res.status(403).json({
        message: "Only the dish owner can manage sharing",
      });
    }

    if (!result.committed) {
      return res.status(404).json({
        message: "User does not have access to this dish",
      });
    }

    await userSharedDishesRef
      .child(userId)
      .child(id)
      .remove();

    return res.status(200).json({
      message: "Dish access revoked successfully",
    });
  } catch (error) {
    console.error("Unshare dish error:", error);

    return res.status(500).json({
      message: "Failed to revoke dish access",
    });
  }
};
