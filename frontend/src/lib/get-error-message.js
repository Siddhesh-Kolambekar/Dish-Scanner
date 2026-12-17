const DEFAULT_ERROR_MESSAGE = "Something went wrong";

// Extract the API's `message` from an axios error, with a fallback.
/**
 * Extracts the API's `message` from an axios error.
 *
 * @param {unknown} error
 * @param {string} [fallback] Used when the error carries no message.
 * @returns {string}
 */
const getErrorMessage = (error, fallback = DEFAULT_ERROR_MESSAGE) =>
  error?.response?.data?.message || fallback;

export default getErrorMessage;
