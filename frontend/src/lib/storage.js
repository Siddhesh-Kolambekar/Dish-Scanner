const AUTH_TOKEN_KEY = "authToken";

/**
 * @returns {string|null} The saved JWT, if any.
 */
export const getAuthToken = () => localStorage.getItem(AUTH_TOKEN_KEY);

/**
 * @param {string} token JWT to persist.
 */
export const setAuthToken = (token) =>
  localStorage.setItem(AUTH_TOKEN_KEY, token);

/**
 * Removes the saved JWT.
 */
export const clearAuthToken = () => localStorage.removeItem(AUTH_TOKEN_KEY);
