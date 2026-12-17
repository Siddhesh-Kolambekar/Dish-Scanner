import User from "../models/user.model.js";
import { toUserSummary } from "../utils/formatters.js";

// Look up `{ id, name, email }` summaries for a list of user IDs.
/**
 * @param {string[]} userIds
 * @param {{ activeOnly?: boolean }} [options]
 * @returns {Promise<import("../types.js").UserSummary[]>}
 */
export const findUserSummaries = async (
  userIds,
  { activeOnly = false } = {},
) => {
  if (userIds.length === 0) return [];

  const users = await User.find({
    _id: { $in: userIds },
    ...(activeOnly && { isActive: true }),
  })
    .select("_id name email")
    .lean();

  return users.map(toUserSummary);
};

// Full user document (including password hash) for login.
/**
 * @param {string} email
 */
export const findUserByEmail = (email) => User.findOne({ email });

export const createUser = (userData) => User.create(userData);

// The fields needed to validate an access token.
export const findUserSecurityInfo = (userId) =>
  User.findById(userId).select("_id isActive tokenVersion").lean();

// Active users whose name or email contains `escapedQuery` (a regex-safe
// string), excluding `excludeUserId`.
export const searchActiveUsers = async (escapedQuery, excludeUserId, limit) => {
  const users = await User.find({
    isActive: true,
    _id: { $ne: excludeUserId },
    $or: [
      { name: { $regex: escapedQuery, $options: "i" } },
      { email: { $regex: escapedQuery, $options: "i" } },
    ],
  })
    .select("_id name email")
    .sort({ name: 1 })
    .limit(limit)
    .lean();

  return users.map(toUserSummary);
};
