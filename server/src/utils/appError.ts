/**
 * Operational Application Error class for controlled error handling.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 500, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.details = details;

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, details?: unknown): AppError {
    return new AppError(message, 400, details);
  }

  static unauthorized(message = "Unauthorized access"): AppError {
    return new AppError(message, 401);
  }

  static forbidden(message = "Access forbidden"): AppError {
    return new AppError(message, 403);
  }

  static notFound(message = "Requested resource not found"): AppError {
    return new AppError(message, 404);
  }

  static conflict(message: string, details?: unknown): AppError {
    return new AppError(message, 409, details);
  }

  static internal(message = "Internal server error"): AppError {
    return new AppError(message, 500);
  }
}
