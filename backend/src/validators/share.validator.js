import mongoose from "mongoose";

import HttpError from "../utils/http-error.js";

const MAX_RECIPIENTS = 50;

// Validate a list of user IDs from a share/unshare request and return them
// lower-cased and de-duplicated.
export const parseUserIdList = (value) => {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAX_RECIPIENTS
  ) {
    throw new HttpError(400, "Provide between 1 and 50 user IDs");
  }

  const allValid = value.every(
    (userId) => typeof userId === "string" && mongoose.isValidObjectId(userId),
  );

  if (!allValid) {
    throw new HttpError(400, "One or more user IDs are invalid");
  }

  return [...new Set(value.map((userId) => userId.toLowerCase()))];
};
