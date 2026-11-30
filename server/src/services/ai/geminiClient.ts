import { config } from "../../config/env.js";
import { LlmGenerateOptions, LlmProvider } from "../../types/ai.types.js";
import { AppError } from "../../utils/appError.js";
import { logger } from "../../utils/logger.js";

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

export class GeminiClient implements LlmProvider {
  public readonly name = "gemini";
  private readonly maxRetries = 2;

  /**
   * Sends a structured generation request to Google's Gemini API with timeout,
   * rate-limit detection, transient retry handling, and sanitized error messages.
   */
  async generateReply(options: LlmGenerateOptions): Promise<string> {
    const apiKey = config.geminiApiKey?.trim();
    if (!apiKey) {
      throw new AppError(
        "VoteWise AI Assistant is not configured yet. Please set GEMINI_API_KEY in the server environment.",
        503
      );
    }

    const model = config.geminiModel || "gemini-3.8-flash";
    const endpoint = `${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent`;

    const payload = {
      system_instruction: {
        parts: [{ text: options.systemInstruction }],
      },
      contents: options.contents,
      generationConfig: {
        temperature: options.temperature ?? 0.4,
        maxOutputTokens: options.maxOutputTokens ?? 1536,
      },
    };

    let attempt = 0;

    while (true) {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(
        () => controller.abort(),
        config.geminiTimeoutMs || 25000
      );

      try {
        console.log("[DEBUG AI CHAT] 2. Immediately before calling Gemini fetch()", {
          timestamp: new Date().toISOString(),
          model,
          attempt,
          timeoutMs: config.geminiTimeoutMs || 25000,
        });

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeoutHandle);

        console.log("[DEBUG AI CHAT] 3. Immediately after Gemini fetch() returned", {
          timestamp: new Date().toISOString(),
          status: response.status,
          ok: response.ok,
        });

        if (!response.ok) {
          const errorBody = (await response.json().catch(() => null)) as GeminiApiResponse | null;
          const providerMessage = errorBody?.error?.message || response.statusText;

          if (response.status === 429) {
            if (attempt < this.maxRetries) {
              attempt++;
              await this.sleep(800 * attempt);
              continue;
            }
            throw new AppError(
              "The AI assistant is currently receiving high traffic (rate limit reached). Please wait a few seconds and try again.",
              429
            );
          }

          if (response.status === 401 || response.status === 403) {
            logger.error("Gemini authentication error:", providerMessage);
            throw new AppError(
              "AI service authentication failed. Please verify the server GEMINI_API_KEY configuration.",
              502
            );
          }

          if (response.status >= 500 && attempt < this.maxRetries) {
            attempt++;
            await this.sleep(600 * attempt);
            continue;
          }

          logger.error(`Gemini API returned ${response.status}:`, providerMessage);
          throw new AppError(
  `Gemini API Error: ${providerMessage}`,
  502
);
        }

        const data = (await response.json()) as GeminiApiResponse;
        const candidate = data?.candidates?.[0];

        if (!candidate) {
          throw new AppError(
            "I could not generate a response for that request. Please try rephrasing your question.",
            502
          );
        }

        if (candidate.finishReason === "SAFETY" || candidate.finishReason === "RECITATION") {
          return "I cannot respond to that request due to content safety guidelines. Please ask a neutral question about elections, candidates, parties, or constituencies.";
        }

        const text = candidate.content?.parts
          ?.map((part) => part.text || "")
          .join("")
          .trim();

        if (!text) {
          throw new AppError(
            "Received an empty response from the AI model. Please try asking again.",
            502
          );
        }

        return text;
      } catch (err) {
        clearTimeout(timeoutHandle);

        console.error(
          "[DEBUG AI CHAT] 4. Caught error in GeminiClient:",
          err,
          err instanceof Error ? err.stack : "No stack trace"
        );

        if (err instanceof AppError) {
          throw err;
        }

        if (err instanceof Error && err.name === "AbortError") {
          if (attempt < this.maxRetries) {
            attempt++;
            continue;
          }
          throw new AppError(
            "The AI request timed out while waiting for a response. Please try again.",
            504
          );
        }

        if (attempt < this.maxRetries) {
          attempt++;
          await this.sleep(500 * attempt);
          continue;
        }

        logger.error("Unexpected Gemini client failure:", err);
        throw new AppError(
          "Could not reach the AI service right now. Please check your connection and retry.",
          502
        );
      }
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const geminiClient = new GeminiClient();
