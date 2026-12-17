import asyncHandler from "../middleware/async-handler.js";
import * as dishService from "../services/dish.service.js";
import * as dishSharingService from "../services/dish-sharing.service.js";
import * as qrService from "../services/qr.service.js";

// Controllers only translate HTTP <-> service calls.

export const createDish = asyncHandler(async (req, res) => {
  const { dishName, items, isPublic } = req.body;

  const dish = await dishService.createDish({
    ownerId: req.user.userId,
    dishName,
    items,
    isPublic,
  });

  return res.status(201).json({
    message: "Dish created successfully",
    dish,
  });
}, "Failed to create dish");

export const getPublicDishes = asyncHandler(async (req, res) => {
  return res.status(200).json(await dishService.getPublicDishes());
}, "Failed to fetch public dishes");

export const getPrivateDishes = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(await dishService.getPrivateDishes(req.user.userId));
}, "Failed to fetch private dishes");

export const getSharedDishes = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(await dishService.getDishesSharedWithUser(req.user.userId));
}, "Failed to fetch shared dishes");

export const getDishes = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(await dishService.getAccessibleDishes(req.user.userId));
}, "Failed to fetch dishes");

export const getDishesSharedByMe = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(await dishService.getDishesSharedByUser(req.user.userId));
}, "Failed to fetch dishes shared by you");

export const getDishById = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(await dishService.getDishById(req.params.id, req.user.userId));
}, "Failed to fetch dish");

export const updateDish = asyncHandler(async (req, res) => {
  const { dishName, items, isPublic } = req.body;

  const dish = await dishService.updateDish({
    id: req.params.id,
    userId: req.user.userId,
    dishName,
    items,
    isPublic,
    touchesProtectedFields:
      Object.hasOwn(req.body, "ownerId") ||
      Object.hasOwn(req.body, "sharedWith"),
  });

  return res.status(200).json({
    message: "Dish updated successfully",
    dish,
  });
}, "Failed to update dish");

export const deleteDish = asyncHandler(async (req, res) => {
  await dishService.deleteDish(req.params.id, req.user.userId);

  return res.status(200).json({
    message: "Dish deleted successfully",
  });
}, "Failed to delete dish");

export const generateDishQR = asyncHandler(async (req, res) => {
  const token = await qrService.generateQr(req.params.id, req.user.userId);

  return res.status(201).json({
    message: "QR code generated successfully",
    token,
  });
}, "Failed to generate QR code");

export const getDishQR = asyncHandler(async (req, res) => {
  const token = await qrService.getQr(req.params.id, req.user?.userId);

  return res.status(200).json({
    message: "QR code retrieved successfully",
    token,
  });
}, "Failed to retrieve QR code");

export const revokeDishQR = asyncHandler(async (req, res) => {
  await qrService.revokeQr(req.params.id, req.user.userId);

  return res.status(200).json({
    message: "QR code revoked successfully",
  });
}, "Failed to revoke QR code");

export const scanDishQR = asyncHandler(async (req, res) => {
  const { token } = req.body;

  return res.status(200).json(await qrService.scanQr(token, req.user?.userId));
}, "Failed to scan QR code");

export const shareDish = asyncHandler(async (req, res) => {
  const { userIds } = req.body;

  const result = await dishSharingService.shareDish({
    id: req.params.id,
    ownerId: req.user.userId,
    userIds,
  });

  return res.status(200).json({
    message: "Dish sharing completed successfully",
    ...result,
  });
}, "Failed to share dish");

export const unshareDish = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;

  // Support both the new array and the legacy single-user route.
  const userIds = req.body?.userIds ?? (userId ? [userId] : null);

  const result = await dishSharingService.unshareDish({
    id,
    ownerId: req.user.userId,
    userIds,
  });

  return res.status(200).json({
    message: "Dish access revoked successfully",
    ...result,
  });
}, "Failed to revoke dish access");
