export type AiChatRole = "user" | "assistant";

export interface AiChatHistoryMessage {
  role: AiChatRole;
  content: string;
  timestamp?: string;
}

export interface AiChatRequest {
  message: string;
  history?: AiChatHistoryMessage[];
}

export interface AiChatResponse {
  reply: string;
  timestamp: string;
  success: true;
  grounded?: boolean;
}

export type AiQueryIntent =
  | "GENERAL_CONCEPT"
  | "COMPARE_CANDIDATES"
  | "CONSTITUENCY_RESULTS"
  | "ANALYTICS_RANKING"
  | "FILTERED_CANDIDATES"
  | "CANDIDATE_PROFILE"
  | "PARTY_OVERVIEW"
  | "STATE_OVERVIEW";

export type AiSortMetric =
  | "highest_assets"
  | "lowest_assets"
  | "highest_liabilities"
  | "most_votes"
  | "closest_margin"
  | "most_seats"
  | "most_cases";

export interface ExtractedQueryParameters {
  candidateNames: string[];
  party?: string;
  constituency?: string;
  state?: string;
  year?: number;
  education?: string;
  profession?: string;
  gender?: string;
  winningOnly?: boolean;
  cleanRecordOnly?: boolean;
  sortMetric?: AiSortMetric;
  isFollowUp: boolean;
}

export interface AiContextRecord {
  entityType: "Candidate" | "Party" | "Constituency" | "State" | "Election" | "Analytics";
  title: string;
  summary: string;
  data?: Record<string, unknown>;
  source?: string;
}

export interface AiRetrievalResult {
  requiresDatabase: boolean;
  intent: AiQueryIntent;
  found: boolean;
  records: AiContextRecord[];
  unavailableReason?: string;
  dataSummary?: string;
  cacheHit?: boolean;
}

/**
 * Pluggable retrieval provider interface (PostgreSQL in Phase 5; extensible to pgvector/embeddings later).
 */
export interface AiRetrievalProvider {
  retrieveContext(
    query: string,
    history: AiChatHistoryMessage[]
  ): Promise<AiContextRecord[]>;

  retrieveStructured?(
    query: string,
    history: AiChatHistoryMessage[]
  ): Promise<AiRetrievalResult>;
}

/**
 * Pluggable LLM provider interface enabling future multi-model routing (Gemini, OpenAI, Claude, etc.).
 */
export interface LlmGenerateOptions {
  systemInstruction: string;
  contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface LlmProvider {
  readonly name: string;
  generateReply(options: LlmGenerateOptions): Promise<string>;
}

/**
 * Future conversation memory extension contract.
 */
export interface AiMemoryProvider {
  getConversationContext(sessionId: string): Promise<AiChatHistoryMessage[]>;
  appendTurn(sessionId: string, message: AiChatHistoryMessage): Promise<void>;
}
