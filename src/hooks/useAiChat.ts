import { useCallback, useEffect, useState } from "react";
import { aiService } from "@/services/ai.service";
import { ChatMessage } from "@/types/ai";
import {
  clearStoredChatHistory,
  createWelcomeMessage,
  loadStoredChatHistory,
  saveChatHistory,
} from "@/utils/chatStorage";

export function useAiChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadStoredChatHistory());
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedText] = useState<string | null>(null);

  // Persist conversation in browser localStorage on every update
  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  const toggleOpen = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const sendMessage = useCallback(
    async (overrideText?: string, skipUserAppend = false) => {
      const text = (overrideText !== undefined ? overrideText : input).trim();
      if (!text || isLoading) return;

      setError(null);
      setLastFailedText(null);
      if (overrideText === undefined) {
        setInput("");
      }

      // Build conversational history excluding welcome boilerplate
      const historyPayload = messages
        .filter((m) => !m.isWelcome)
        .slice(-16)
        .map((m) => ({
          role: m.role,
          content: m.content,
          timestamp: m.timestamp,
        }));

      if (!skipUserAppend) {
        const userMessage: ChatMessage = {
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: "user",
          content: text,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, userMessage]);
      }

      setIsLoading(true);

      try {
        const res = await aiService.sendMessage({
          message: text,
          history: historyPayload,
        });

        const assistantMessage: ChatMessage = {
          id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: "assistant",
          content: res.reply,
          timestamp: res.timestamp || new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to reach VoteWise AI Assistant. Please try again.";
        setError(message);
        setLastFailedText(text);
      } finally {
        setIsLoading(false);
      }
    },
    [input, isLoading, messages]
  );

  const retryLastMessage = useCallback(() => {
    if (!lastFailedMessage || isLoading) return;
    void sendMessage(lastFailedMessage, true);
  }, [isLoading, lastFailedMessage, sendMessage]);

  const clearChat = useCallback(() => {
    clearStoredChatHistory();
    setMessages([createWelcomeMessage()]);
    setError(null);
    setLastFailedText(null);
  }, []);

  const hasUserConversation = messages.some((m) => m.role === "user");

  return {
    isOpen,
    setIsOpen,
    toggleOpen,
    messages,
    input,
    setInput,
    isLoading,
    error,
    lastFailedMessage,
    hasUserConversation,
    sendMessage,
    retryLastMessage,
    clearChat,
  };
}
