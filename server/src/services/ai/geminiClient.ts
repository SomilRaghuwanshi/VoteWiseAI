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

const GEMINI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash"];

export class GeminiClient implements LlmProvider {
  public readonly name = "gemini";
  private readonly maxRetries = 2;

  async generateReply(options: LlmGenerateOptions): Promise<string> {
    const apiKey = config.geminiApiKey?.trim();

    if (!apiKey) {
      throw new AppError(
        "VoteWise AI Assistant is not configured yet. Please set GEMINI_API_KEY in the server environment.",
        503
      );
    }

    const configuredModel = (config.geminiModel || DEFAULT_MODEL).trim();
    const candidateModels = Array.from(
      new Set([configuredModel, ...FALLBACK_MODELS].filter(Boolean))
    );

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

    let lastError: AppError | null = null;

    for (let mIdx = 0; mIdx < candidateModels.length; mIdx++) {
      const model = candidateModels[mIdx];
      const endpoint = `${GEMINI_BASE_URL}/${encodeURIComponent(
        model
      )}:generateContent`;

      let attempt = 0;

      while (true) {
        const controller = new AbortController();
        const timeoutHandle = setTimeout(
          () => controller.abort(),
          config.geminiTimeoutMs || 25000
        );

        try {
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

          if (!response.ok) {
            const errorBody =
              (await response.json().catch(() => null)) as GeminiApiResponse | null;

            const providerMessage =
              errorBody?.error?.message || response.statusText;

            logger.error(
              `Gemini Error (${model}) ${response.status}: ${providerMessage}`
            );

            if (response.status === 401 || response.status === 403) {
              throw new AppError(
                `Gemini Authentication Error: ${providerMessage}`,
                502
              );
            }

            if (response.status === 429) {
              throw new AppError(
                "Gemini quota exceeded. Please try again later.",
                429
              );
            }

            // If a configured model ID is deprecated/retired/unavailable, fall back to the next supported model
            const isModelUnavailable =
              response.status === 404 ||
              /no longer available|not found|deprecated|not supported|unknown model/i.test(
                providerMessage
              );
            if (isModelUnavailable && mIdx < candidateModels.length - 1) {
              lastError = new AppError(`Gemini model '${model}' unavailable: ${providerMessage}`, 502);
              break;
            }

            if (response.status >= 500 && attempt < this.maxRetries) {
              attempt++;
              await this.sleep(500 * attempt);
              continue;
            }

            throw new AppError(
              `Gemini API Error: ${providerMessage}`,
              502
            );
          }

          const data = (await response.json()) as GeminiApiResponse;

          const text = data.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || "")
            .join("")
            .trim();

          if (!text) {
            throw new AppError(
              "Gemini returned an empty response.",
              502
            );
          }

          return text;
        } catch (err) {
          clearTimeout(timeoutHandle);

          if (err instanceof AppError) throw err;

          if (err instanceof Error && err.name === "AbortError") {
            throw new AppError(
              "Gemini request timed out.",
              504
            );
          }

          logger.error("Unexpected Gemini error:", err);

          throw new AppError(
            "Could not reach Gemini.",
            502
          );
        }
      }
    }

    throw lastError || new AppError("Could not reach a valid Gemini model.", 502);
  }

  private sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const geminiClient = new GeminiClient();