import React from "react";
import { Bot } from "lucide-react";

export const ChatTypingIndicator: React.FC = () => {
  return (
    <div className="flex items-start gap-2.5">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-white shadow-sm">
        <Bot className="h-3.5 w-3.5" />
      </div>

      <div className="rounded-2xl rounded-tl-sm border border-[#D9D5FF] bg-[#FAFAFF] px-3.5 py-2.5 shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#4C2FE5] [animation-delay:-0.3s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#6D4EFF] [animation-delay:-0.15s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8B6CFF]" />
          <span className="ml-1.5 text-[11px] font-medium text-[#5F6388]">
            Thinking...
          </span>
        </div>
      </div>
    </div>
  );
};
