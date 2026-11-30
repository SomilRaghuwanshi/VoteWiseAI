import {
  AiChatHistoryMessage,
  AiChatResponse,
  AiRetrievalProvider,
  AiRetrievalResult,
  LlmProvider,
} from "../../types/ai.types.js";
import { geminiClient } from "./geminiClient.js";
import { postgresRetrievalService } from "./postgresRetrieval.service.js";
import {
  DATABASE_SOURCES_FOOTER,
  buildGeminiContents,
  buildVoteWiseSystemPrompt,
} from "./promptBuilder.js";
import { detectPromptInjection, sanitizeUserMessage } from "./security.js";

function ensureDataSourceFooter(replyText: string): string {
  if (/data source/i.test(replyText) && /votewise ai database/i.test(replyText)) {
    return replyText;
  }
  return `${replyText.trim()}\n\n${DATABASE_SOURCES_FOOTER}`;
}

export class AiService {
  private retrievalProvider: AiRetrievalProvider;
  private llmProvider: LlmProvider;

  constructor(
    retrievalProvider: AiRetrievalProvider = postgresRetrievalService,
    llmProvider: LlmProvider = geminiClient
  ) {
    this.retrievalProvider = retrievalProvider;
    this.llmProvider = llmProvider;
  }

  /**
   * Extension hook to swap retrieval engines (e.g., pgvector / hybrid RAG).
   */
  public setRetrievalProvider(provider: AiRetrievalProvider): void {
    this.retrievalProvider = provider;
  }

  /**
   * Extension hook to swap LLM providers (Gemini, OpenAI, Claude, local models).
   */
  public setLlmProvider(provider: LlmProvider): void {
    this.llmProvider = provider;
  }

  async chat(message: string, history: AiChatHistoryMessage[] = []): Promise<AiChatResponse> {
    const sanitizedMessage = sanitizeUserMessage(message);

    // 1. Prompt-injection & secret-exfiltration protection
    if (detectPromptInjection(sanitizedMessage)) {
      return {
        reply:
          "I can only answer neutral, fact-based questions about elections, candidates, parties, constituencies, and civic concepts using VoteWise AI data.",
        timestamp: new Date().toISOString(),
        success: true,
        grounded: false,
      };
    }

    // 2. Intent detection + PostgreSQL retrieval (with in-memory caching)
    let retrievalResult: AiRetrievalResult;
    if (this.retrievalProvider.retrieveStructured) {
      retrievalResult = await this.retrievalProvider.retrieveStructured(sanitizedMessage, history);
    } else {
      const records = await this.retrievalProvider.retrieveContext(sanitizedMessage, history);
      retrievalResult = {
        requiresDatabase: records.length > 0,
        intent: "GENERAL_CONCEPT",
        found: records.length > 0,
        records,
      };
    }

    // 3. Strictly prevent Gemini hallucination when DB lookup finds zero matching records
    if (retrievalResult.requiresDatabase && !retrievalResult.found) {
      const fallbackReply = ensureDataSourceFooter(
        `**Summary**\nThe requested information is not available in the VoteWise AI database.\n\n**Key Observations**\n- ${
          retrievalResult.unavailableReason ||
          "No matching candidate, party, constituency, or election records were found in PostgreSQL."
        }\n- VoteWise AI never fabricates or guesses candidate or election statistics when database records are unavailable.\n\n**Simple Explanation**\nTry verifying the candidate, party, or constituency spelling, broadening your filters, or exploring the Search page to inspect available records.`
      );

      return {
        reply: fallbackReply,
        timestamp: new Date().toISOString(),
        success: true,
        grounded: true,
      };
    }

    // 4. Construct grounded prompt & call LLM provider (Gemini)
    const systemInstruction = buildVoteWiseSystemPrompt(
      retrievalResult.records,
      retrievalResult.intent,
      retrievalResult.requiresDatabase
    );
    const contents = buildGeminiContents(sanitizedMessage, history);

    console.log("[DEBUG AI CHAT] 2. Immediately before calling Gemini provider", {
      timestamp: new Date().toISOString(),
      intent: retrievalResult.intent,
      requiresDatabase: retrievalResult.requiresDatabase,
      recordsCount: retrievalResult.records.length,
      contentsCount: contents.length,
    });

    let rawReply: string;
    try {
      rawReply = await this.llmProvider.generateReply({
        systemInstruction,
        contents,
      });
    } catch (error) {
      console.error(
        "[DEBUG AI CHAT] 4. Caught error calling Gemini provider in AiService:",
        error,
        error instanceof Error ? error.stack : "No stack trace"
      );
      throw error;
    }

    console.log("[DEBUG AI CHAT] 3. Immediately after Gemini provider returned", {
      timestamp: new Date().toISOString(),
      replyLength: rawReply.length,
    });

    const finalReply = retrievalResult.requiresDatabase
      ? ensureDataSourceFooter(rawReply)
      : rawReply;

    return {
      reply: finalReply,
      timestamp: new Date().toISOString(),
      success: true,
      grounded: retrievalResult.requiresDatabase,
    };
  }
}

export const aiService = new AiService();
