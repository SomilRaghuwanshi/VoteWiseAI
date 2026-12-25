import { Request, Response } from "express";
import { z } from "zod";
import { aiService } from "../services/ai/ai.service.js";
import { sanitizeUserMessage } from "../services/ai/security.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/appError.js";
import { logger } from "../utils/logger.js";

const chatRequestSchema = z.object({
  message: z
    .string({ required_error: "Message is required" })
    .transform((v) => sanitizeUserMessage(v))
    .refine((v) => v.length >= 1, "Message cannot be empty")
    .refine((v) => v.length <= 4000, "Message must be 4000 characters or fewer"),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().transform((v) => sanitizeUserMessage(v)),
        timestamp: z.string().optional(),
      })
    )
    .max(40)
    .optional()
    .default([]),
  language: z.enum(["en", "hi"]).optional().default("en"),
});

export class AiController {
  chat = asyncHandler(async (req: Request, res: Response) => {
    try {
      const parsed = chatRequestSchema.safeParse(req.body);

      if (!parsed.success) {
        throw AppError.badRequest(
          parsed.error.issues[0]?.message || "Invalid AI chat request payload",
          parsed.error.flatten()
        );
      }

      const result = await aiService.chat(
        parsed.data.message,
        parsed.data.history,
        parsed.data.language
      );

      res.status(200).json(result);
    } catch (error) {
      logger.error(
        "AiController.chat error:",
        error instanceof Error ? error.message : error
      );
      throw error;
    }
  });
}

export const aiController = new AiController();
