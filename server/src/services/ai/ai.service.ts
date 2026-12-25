import {
  AiChatHistoryMessage,
  AiChatResponse,
  AiContextRecord,
  AiQueryIntent,
  AiRetrievalProvider,
  AiRetrievalResult,
  LlmProvider,
} from "../../types/ai.types.js";
import { logger } from "../../utils/logger.js";
import { geminiClient } from "./geminiClient.js";
import { postgresRetrievalService } from "./postgresRetrieval.service.js";
import {
  DATABASE_SOURCES_FOOTER,
  buildGeminiContents,
  buildVoteWiseSystemPrompt,
} from "./promptBuilder.js";
import { detectPromptInjection, sanitizeUserMessage } from "./security.js";

function ensureDataSourceFooter(replyText: string): string {
  if (/data source|डेटा स्रोत/i.test(replyText) && /votewise ai/i.test(replyText)) {
    return replyText;
  }
  return `${replyText.trim()}\n\n${DATABASE_SOURCES_FOOTER}`;
}

function buildDeterministicDbFallback(
  records: AiContextRecord[],
  intent: AiQueryIntent
): string {
  const lines: string[] = [
    "**Summary**",
    `Retrieved ${records.length} verified record${records.length === 1 ? "" : "s"} directly from the VoteWise AI database (${intent.replace(/_/g, " ").toLowerCase()}).`,
    "",
    "**Relevant Database Records**",
  ];

  for (const record of records) {
    lines.push(`- **${record.title}** (${record.entityType}): ${record.summary}`);
  }

  lines.push(
    "",
    "**Note**",
    "Live AI narrative synthesis is temporarily unavailable, so the exact PostgreSQL records retrieved for your query are shown directly above."
  );

  return ensureDataSourceFooter(lines.join("\n"));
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

  async chat(
    message: string,
    history: AiChatHistoryMessage[] = [],
    language: "en" | "hi" = "en"
  ): Promise<AiChatResponse> {
    const sanitizedMessage = sanitizeUserMessage(message);
    const effectiveLanguage: "en" | "hi" =
      language === "hi" || /[\u0900-\u097F]/.test(sanitizedMessage) ? "hi" : "en";

    // 1. Prompt-injection & secret-exfiltration protection
    if (detectPromptInjection(sanitizedMessage)) {
      return {
        reply:
          effectiveLanguage === "hi"
            ? "मैं केवल VoteWise AI डेटा के आधार पर चुनाव, उम्मीदवारों, राजनीतिक दलों और निर्वाचन क्षेत्रों से जुड़े निष्पक्ष व तथ्यात्मक प्रश्नों का उत्तर दे सकता हूँ।"
            : "I can only answer neutral, fact-based questions about elections, candidates, parties, constituencies, and civic concepts using VoteWise AI data.",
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
        effectiveLanguage === "hi"
          ? `**सारांश**\nअनुरोधित जानकारी वर्तमान VoteWise AI डेटाबेस में उपलब्ध नहीं है।\n\n**मुख्य बिंदु**\n- ${
              retrievalResult.unavailableReason ||
              "PostgreSQL डेटाबेस में कोई मेल खाता उम्मीदवार, दल, निर्वाचन क्षेत्र या चुनाव रिकॉर्ड नहीं मिला।"
            }\n- डेटाबेस रिकॉर्ड उपलब्ध न होने पर VoteWise AI कभी भी आँकड़ों का अनुमान या कल्पना नहीं करता।\n\n**सरल व्याख्या**\nकृपया उम्मीदवार, दल या निर्वाचन क्षेत्र की वर्तनी जाँचें या खोज पृष्ठ पर उपलब्ध रिकॉर्ड देखें।`
          : `**Summary**\nThe requested information is not available in the VoteWise AI database.\n\n**Key Observations**\n- ${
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
      retrievalResult.requiresDatabase,
      effectiveLanguage
    );
    const contents = buildGeminiContents(sanitizedMessage, history);

    let rawReply: string;
    try {
      rawReply = await this.llmProvider.generateReply({
        systemInstruction,
        contents,
      });
    } catch (error) {
      logger.warn(
        "Gemini provider failed in AiService:",
        error instanceof Error ? error.message : error
      );

      // If PostgreSQL already retrieved verified records, serve a factual DB-grounded reply instead of failing
      if (retrievalResult.requiresDatabase && retrievalResult.found && retrievalResult.records.length > 0) {
        return {
          reply: buildDeterministicDbFallback(retrievalResult.records, retrievalResult.intent),
          timestamp: new Date().toISOString(),
          success: true,
          grounded: true,
        };
      }

      throw error;
    }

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
