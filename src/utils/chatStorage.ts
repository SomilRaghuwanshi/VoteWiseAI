import { AppLanguage, TRANSLATIONS } from "@/i18n/translations";
import { ChatMessage, SuggestedPromptItem } from "@/types/ai";

export const AI_CHAT_STORAGE_KEY = "votewise_ai_assistant_history_v1";
export const MAX_PERSISTED_MESSAGES = 60;

export const WELCOME_MESSAGE_TEXT = `Hi! I'm VoteWise AI Assistant.
Ask me anything about elections, candidates, parties, constituencies, or election data.`;

export const SUGGESTED_PROMPTS: SuggestedPromptItem[] = [
  {
    id: "compare-candidates",
    label: "Compare two candidates",
    prompt: "Compare two candidates — what key metrics and affidavit disclosures should voters look at?",
  },
  {
    id: "explain-constituency",
    label: "Explain a constituency",
    prompt: "Explain a constituency and how Lok Sabha (PC) and Vidhan Sabha (AC) constituencies differ.",
  },
  {
    id: "political-party",
    label: "Tell me about a political party",
    prompt: "Tell me about a political party — how are national and state parties recognized by the Election Commission of India?",
  },
  {
    id: "candidates-state",
    label: "Show candidates from a state",
    prompt: "Show candidates from Madhya Pradesh",
  },
  {
    id: "election-statistics",
    label: "Explain election statistics",
    prompt: "Explain election statistics such as vote share percentage, winning margin, and Form-26 asset declarations.",
  },
];

export function createWelcomeMessage(language: AppLanguage = "en"): ChatMessage {
  return {
    id: "welcome-message",
    role: "assistant",
    content: TRANSLATIONS[language].ai.welcomeMessage,
    timestamp: new Date().toISOString(),
    isWelcome: true,
  };
}

export function loadStoredChatHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(AI_CHAT_STORAGE_KEY);
    if (!raw) return [createWelcomeMessage()];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createWelcomeMessage()];
    }

    const valid = parsed.filter(
      (m): m is ChatMessage =>
        Boolean(m) &&
        typeof m.id === "string" &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        typeof m.timestamp === "string"
    );

    return valid.length > 0 ? valid.slice(-MAX_PERSISTED_MESSAGES) : [createWelcomeMessage()];
  } catch {
    return [createWelcomeMessage()];
  }
}

export function saveChatHistory(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(
      AI_CHAT_STORAGE_KEY,
      JSON.stringify(messages.slice(-MAX_PERSISTED_MESSAGES))
    );
  } catch {
    // Ignore storage quota or private browsing write errors
  }
}

export function clearStoredChatHistory(): void {
  try {
    localStorage.removeItem(AI_CHAT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function formatChatTimestamp(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}
