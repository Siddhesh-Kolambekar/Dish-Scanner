import asyncHandler from "../middleware/async-handler.js";
import * as userService from "../services/user.service.js";

export const searchUsers = asyncHandler(async (req, res) => {
  const users = await userService.searchUsers({
    currentUserId: req.user.userId,
    query: req.query.q?.trim(),
  });

  return res.status(200).json(users);
}, "Failed to search users");
