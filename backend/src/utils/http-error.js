// Error carrying an HTTP status. The central error handler turns it into
// `{ message, ...details }` with that status, so handlers can simply `throw`.
export default class HttpError extends Error {
  constructor(statusCode, message, { details, ...options } = {}) {
    super(message, options);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.details = details;
  }
}
