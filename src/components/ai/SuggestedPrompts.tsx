import React from "react";
import { Sparkles } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface SuggestedPromptsProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

export const SuggestedPrompts: React.FC<SuggestedPromptsProps> = ({
  onSelectPrompt,
  disabled = false,
}) => {
  const { t } = useLanguage();

  return (
    <div className="space-y-2 px-1 pt-1">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5F6388]">
        <Sparkles className="h-3 w-3 text-[#4C2FE5]" />
        <span>{t.ai.suggestedPrompts}</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {t.ai.prompts.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelectPrompt(item.prompt)}
            className="rounded-full border border-[#D9D5FF] bg-white px-3 py-1.5 text-left text-xs font-medium text-[#4C2FE5] shadow-sm transition-all hover:border-[#8B6CFF] hover:bg-[#F3F0FF] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
};
