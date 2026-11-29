import { Request, Response, NextFunction, RequestHandler } from "express";

/**
 * Higher-order utility wrapping async route handlers to forward uncaught rejections to next().
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
