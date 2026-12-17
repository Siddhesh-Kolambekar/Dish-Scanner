import HttpError from "../utils/http-error.js";

// Wrap a route handler so any thrown error reaches the central error
// handler. Errors that are not already HttpErrors become a 500 carrying
// `failureMessage`, with the original error kept as the cause for logging.
const asyncHandler =
  (handler, failureMessage = "Internal server error") =>
  async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      next(
        error instanceof HttpError
          ? error
          : new HttpError(500, failureMessage, { cause: error }),
      );
    }
  };

export default asyncHandler;
