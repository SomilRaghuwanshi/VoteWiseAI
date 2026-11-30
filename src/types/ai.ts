export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
  isWelcome?: boolean;
}

export interface AiChatHistoryItem {
  role: ChatRole;
  content: string;
  timestamp?: string;
}

export interface AiChatRequestPayload {
  message: string;
  history: AiChatHistoryItem[];
}

export interface AiChatApiResponse {
  reply: string;
  timestamp: string;
  success: boolean;
}

export interface SuggestedPromptItem {
  id: string;
  label: string;
  prompt: string;
}
