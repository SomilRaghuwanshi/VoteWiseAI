import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError.js";

/**
 * 404 Not Found fallback handler for unmatched API routes.
 */
export const notFoundHandler = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  next(
    AppError.notFound(
      `Cannot find endpoint ${req.method} ${req.originalUrl} on VoteWise AI backend.`
    )
  );
};
