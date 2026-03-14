/**
 * Base class for all application-level errors.
 * Carries an HTTP status code so controllers can respond correctly without
 * needing a long chain of if/else checks on error types.
 */
export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = this.constructor.name;
    // Maintain proper prototype chain for instanceof checks in transpiled code
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Thrown when request data fails business-rule validation (HTTP 400).
 */
export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

/**
 * Thrown when a requested resource does not exist (HTTP 404).
 */
export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404);
  }
}

/**
 * Thrown when an operation would create a duplicate record (HTTP 409).
 */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
  }
}

/**
 * Thrown when the authenticated user is not allowed to perform the action (HTTP 403).
 */
export class ForbiddenError extends AppError {
  constructor(message: string) {
    super(message, 403);
  }
}
