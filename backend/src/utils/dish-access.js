export const isDishOwner = (dish, userId) =>
  typeof userId === "string" && dish.ownerId === userId;

export const isDishSharedWith = (dish, userId) =>
  typeof userId === "string" &&
  Array.isArray(dish.sharedWith) &&
  dish.sharedWith.includes(userId);

// Public dishes are open to everyone; others to the owner and recipients.
export const canAccessDish = (dish, userId) =>
  dish.isPublic === true ||
  isDishOwner(dish, userId) ||
  isDishSharedWith(dish, userId);
