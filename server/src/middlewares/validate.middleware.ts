import { Request, Response, NextFunction } from "express";
import { AnyZodObject, ZodError } from "zod";
import { AppError } from "../utils/appError.js";

/**
 * Request validation middleware using Zod schemas.
 * Validates req.body, req.query, and req.params against provided schema.
 */
export const validate = (schema: AnyZodObject) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const validationIssues = error.errors.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        }));
        next(AppError.badRequest("Request validation failed", validationIssues));
      } else {
        next(error);
      }
    }
  };
};
