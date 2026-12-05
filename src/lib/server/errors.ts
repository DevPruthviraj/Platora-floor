import "server-only";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (msg: string, code = "BAD_REQUEST") => new ApiError(400, code, msg);
export const unauthorized = (msg = "Please sign in again.") => new ApiError(401, "UNAUTHORIZED", msg);
export const forbidden = (msg = "You don't have permission to do that.") => new ApiError(403, "FORBIDDEN", msg);
export const notFound = (msg = "Not found.") => new ApiError(404, "NOT_FOUND", msg);
export const conflict = (msg: string, code = "CONFLICT") => new ApiError(409, code, msg);
export const tooMany = (msg = "Too many attempts. Please wait a moment.") => new ApiError(429, "RATE_LIMITED", msg);
