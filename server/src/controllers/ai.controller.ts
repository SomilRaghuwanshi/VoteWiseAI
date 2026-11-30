import { Request, Response } from "express";
import { z } from "zod";
import { aiService } from "../services/ai/ai.service.js";
import { sanitizeUserMessage } from "../services/ai/security.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/appError.js";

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
});

export class AiController {
  chat = asyncHandler(async (req: Request, res: Response) => {
    console.log("[DEBUG AI CHAT] 1. POST /api/ai/chat received", {
      timestamp: new Date().toISOString(),
      originalUrl: req.originalUrl,
      messageLength: typeof req.body?.message === "string" ? req.body.message.length : 0,
      historyLength: Array.isArray(req.body?.history) ? req.body.history.length : 0,
    });

    try {
      const parsed = chatRequestSchema.safeParse(req.body);

      if (!parsed.success) {
        throw AppError.badRequest(
          parsed.error.issues[0]?.message || "Invalid AI chat request payload",
          parsed.error.flatten()
        );
      }

      const result = await aiService.chat(parsed.data.message, parsed.data.history);

      res.status(200).json(result);
    } catch (error) {
      console.error(
        "[DEBUG AI CHAT] 4. Caught error in AiController.chat:",
        error,
        error instanceof Error ? error.stack : "No stack trace"
      );
      throw error;
    }
  });
}

export const aiController = new AiController();
