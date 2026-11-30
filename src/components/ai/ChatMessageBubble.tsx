import React, { useState } from "react";
import { Bot, Check, Copy, User } from "lucide-react";
import { ChatMessage } from "@/types/ai";
import { formatChatTimestamp } from "@/utils/chatStorage";
import { cn } from "@/lib/utils";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface ChatMessageBubbleProps {
  message: ChatMessage;
}

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({ message }) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const timeLabel = formatChatTimestamp(message.timestamp);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (isUser) {
    return (
      <div className="flex items-start justify-end gap-2.5">
        <div className="flex max-w-[82%] flex-col items-end">
          <div className="rounded-2xl rounded-tr-sm bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-[0_8px_20px_-6px_rgba(76,47,229,0.45)]">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
          {timeLabel && (
            <span className="mt-1 px-1 text-[10px] text-[#5F6388]">{timeLabel}</span>
          )}
        </div>

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
          <User className="h-3.5 w-3.5" />
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-2.5">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-white shadow-sm">
        <Bot className="h-3.5 w-3.5" />
      </div>

      <div className="flex min-w-0 max-w-[85%] flex-col">
        <div className="rounded-2xl rounded-tl-sm border border-[#D9D5FF] bg-[#FAFAFF] px-3.5 py-2.5 text-[#1A1745] shadow-sm">
          <MarkdownRenderer content={message.content} />
        </div>

        <div className="mt-1 flex items-center justify-between gap-3 px-1">
          <span className="text-[10px] text-[#5F6388]">{timeLabel}</span>
          {!message.isWelcome && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy AI response"
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                copied
                  ? "text-[#16A34A]"
                  : "text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#4C2FE5]"
              )}
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
