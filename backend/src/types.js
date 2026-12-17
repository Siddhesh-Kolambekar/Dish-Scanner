/**
 * Shared JSDoc typedefs. This file has no runtime code.
 *
 * @typedef {Object} DishItem
 * @property {string} name
 * @property {number|string} quantity
 * @property {number} calories
 *
 * @typedef {Object} UserSummary
 * @property {string} id
 * @property {string} name
 * @property {string} email
 *
 * @typedef {Object} Dish
 * @property {string} id
 * @property {string} ownerId
 * @property {string} dishName
 * @property {DishItem[]} items
 * @property {boolean} isPublic
 * @property {Array<string|UserSummary>} [sharedWith]
 */
export {};
