import { searchActiveUsers } from "../repositories/user.repository.js";
import HttpError from "../utils/http-error.js";

const MAX_QUERY_LENGTH = 100;
const MAX_RESULTS = 10;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Find other active users by name or email. `query` is already trimmed.
/**
 * Searches active users by name or email, excluding the caller.
 *
 * @param {{ currentUserId: string, query: string }} input
 * @returns {Promise<import("../types.js").UserSummary[]>}
 */
export const searchUsers = async ({ currentUserId, query }) => {
  if (!query) return [];

  if (query.length > MAX_QUERY_LENGTH) {
    throw new HttpError(400, "Search query is too long");
  }

  return searchActiveUsers(escapeRegex(query), currentUserId, MAX_RESULTS);
};
