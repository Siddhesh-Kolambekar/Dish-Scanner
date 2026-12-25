import express from "express";

import {
  createDish,
  getPublicDishes,
  getPrivateDishes,
  getSharedDishes,
  getDishes,
  getDishesSharedByMe, // NEW
  getDishById,
  updateDish,
  deleteDish,
  shareDish,
  unshareDish,
  generateDishQR,
  revokeDishQR,
  getDishQR,
  scanDishQR,
} from "../controllers/dishController.js";

import {
  authMiddleware,
  optionalAuthMiddleware,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public page: list dishes marked as public.
router.get("/public", optionalAuthMiddleware, getPublicDishes);

// Private dishes owned by the logged-in user.
router.get("/private", authMiddleware, getPrivateDishes);

// Dishes shared with the logged-in user.
router.get("/shared", authMiddleware, getSharedDishes);

// Authenticated user's accessible dishes.
router.get("/", authMiddleware, getDishes);

// Get dishes shared by the logged-in user.
router.get(
  "/shared-by-me",
  authMiddleware,
  getDishesSharedByMe
);

// Create a dish.
router.post("/", authMiddleware, createDish);

// Scan a QR code (authentication optional).
router.post("/scan", optionalAuthMiddleware, scanDishQR);

// Generate a QR code (owner only).
router.post("/:id/qr", authMiddleware, generateDishQR);

// Revoke a QR code (owner only).
router.delete("/:id/qr", authMiddleware, revokeDishQR);

router.get("/:id/qr", optionalAuthMiddleware, getDishQR);

// View public dishes without login.
// Private and shared dishes still require valid authentication.
router.get("/:id", optionalAuthMiddleware, getDishById);

// Update a dish (owner only).
router.put("/:id", authMiddleware, updateDish);

// Delete a dish (owner only).
router.delete("/:id", authMiddleware, deleteDish);

// Share a dish with a registered user.
router.post("/:id/share", authMiddleware, shareDish);

// Revoke access for multiple users.
router.delete("/:id/share", authMiddleware, unshareDish);

// Revoke access for one user (backward compatibility).
router.delete("/:id/share/:userId", authMiddleware, unshareDish);

export default router;
