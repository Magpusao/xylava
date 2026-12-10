/**
 * Application error with explicit HTTP status code and optional structured details.
 */
export class AppError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
  const payload = {
    error: statusCode === 500 && !err?.statusCode ? "Internal server error" : err.message
  };

  if (err?.details !== undefined) {
    payload.details = err.details;
  }

  if (statusCode >= 500) {
    console.error("[Xylava Error]", err?.message || err);
  }

  res.status(statusCode).json(payload);
}
