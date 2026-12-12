/**
 * Error carrying an HTTP status code. Throw it from services/controllers and the
 * central error handler in app.js will turn it into a JSON response.
 */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}
