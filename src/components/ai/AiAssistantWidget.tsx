import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Bot,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { API_CONFIG_ERROR } from "@/services/api";
import { useLanguage } from "@/context/LanguageContext";
import { useAiChat } from "@/hooks/useAiChat";
import { cn } from "@/lib/utils";
import { ChatMessageBubble } from "./ChatMessageBubble";
import { ChatTypingIndicator } from "./ChatTypingIndicator";
import { SuggestedPrompts } from "./SuggestedPrompts";

export const AiAssistantWidget: React.FC = () => {
  const { t } = useLanguage();
  const {
    isOpen,
    setIsOpen,
    toggleOpen,
    messages,
    input,
    setInput,
    isLoading,
    error,
    hasUserConversation,
    sendMessage,
    retryLastMessage,
    clearChat,
  } = useAiChat();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to newest message or typing indicator
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [isOpen, messages, isLoading, error]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        textareaRef.current?.focus();
      }, 180);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        void sendMessage();
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      void sendMessage();
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="VoteWise AI Assistant"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mb-3 flex h-[min(600px,calc(100vh-6.5rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/95 shadow-[0_24px_70px_-12px_rgba(76,47,229,0.28)] backdrop-blur-2xl sm:w-[410px]"
          >
            {/* Header */}
            <header className="flex items-center justify-between border-b border-[#D9D5FF]/80 bg-[linear-gradient(135deg,#F3F0FF,#FAFAFF)] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-white shadow-sm">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-display text-sm font-bold text-[#1A1745]">
                      {t.ai.title}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#D9D5FF] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#4C2FE5]">
                      <Sparkles className="h-2.5 w-2.5" />
                      Gemini
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5F6388]">
                    {t.ai.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={clearChat}
                  title={t.ai.clearHistory}
                  aria-label={t.ai.clearHistory}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-transparent text-[#5F6388] transition hover:border-[#D9D5FF] hover:bg-white hover:text-[#EF4444]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title={t.ai.closeAssistant}
                  aria-label={t.ai.closeAssistant}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-transparent text-[#5F6388] transition hover:border-[#D9D5FF] hover:bg-white hover:text-[#1A1745]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Scrollable Messages Area */}
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {API_CONFIG_ERROR && (
                <div className="rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/5 p-3 text-xs text-[#DC2626]">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="leading-relaxed">{API_CONFIG_ERROR}</span>
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <ChatMessageBubble key={msg.id} message={msg} />
              ))}

              {/* Show suggested prompts before user starts chatting */}
              {!hasUserConversation && !isLoading && (
                <SuggestedPrompts
                  disabled={isLoading}
                  onSelectPrompt={(prompt) => {
                    void sendMessage(prompt);
                  }}
                />
              )}

              {/* Typing indicator */}
              {isLoading && <ChatTypingIndicator />}

              {/* Error banner with Retry */}
              {error && !isLoading && (
                <div className="rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/5 p-3 text-xs">
                  <div className="flex items-start gap-2 text-[#DC2626]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="leading-relaxed">{error}</span>
                  </div>
                  <button
                    type="button"
                    onClick={retryLastMessage}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-[#D9D5FF] bg-white px-3 py-1 text-[11px] font-semibold text-[#1A1745] transition hover:bg-[#F3F0FF]"
                  >
                    <RefreshCw className="h-3 w-3 text-[#4C2FE5]" />
                    <span>{t.ai.retry}</span>
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Composer Input */}
            <form
              onSubmit={handleFormSubmit}
              className="border-t border-[#D9D5FF]/80 bg-white/90 p-3"
            >
              <div className="flex items-end gap-2 rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-2 transition focus-within:border-[#4C2FE5] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#4C2FE5]/15">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t.ai.placeholder}
                  aria-label={t.ai.title}
                  className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-1.5 text-xs leading-relaxed text-[#1A1745] placeholder:text-[#5F6388]/70 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  aria-label="Send message"
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white transition-all",
                    input.trim() && !isLoading
                      ? "bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] shadow-[0_6px_16px_rgba(76,47,229,0.35)] hover:scale-105 active:scale-95"
                      : "cursor-not-allowed bg-[#D9D5FF] text-[#5F6388]"
                  )}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-[#5F6388]">
                <span>{t.ai.enterHint}</span>
                <span>{t.ai.neutralBadge}</span>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Bottom-Right Launcher Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={toggleOpen}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Close VoteWise AI Assistant" : "Open VoteWise AI Assistant"}
          className="group inline-flex h-14 items-center gap-2.5 rounded-full bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-5 text-sm font-semibold text-white shadow-[0_14px_34px_-6px_rgba(76,47,229,0.55)] transition-all duration-300 hover:scale-105 hover:bg-[linear-gradient(135deg,#4026CC,#5D40F0)] active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4C2FE5]/30"
        >
          {isOpen ? (
            <>
              <X className="h-5 w-5" />
              <span className="hidden sm:inline">{t.ai.closeAi}</span>
            </>
          ) : (
            <>
              <MessageSquareText className="h-5 w-5 transition-transform duration-300 group-hover:rotate-6" />
              <span>{t.ai.askAi}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
