import React from "react";
import { Building2, Landmark, Shield } from "lucide-react";
import { RULING_PALETTE } from "@/config/rulingGovernments";

interface PartyBadgeLogoProps {
  partyShort: string;
  partyLogo?: string;
  partyColor?: string;
  size?: "sm" | "md";
}

/**
 * Reusable political party badge with centralized party colors from JSON config
 * and crisp inline SVG emblem iconography.
 */
export const PartyBadgeLogo: React.FC<PartyBadgeLogoProps> = ({
  partyShort,
  partyLogo = "default",
  partyColor = RULING_PALETTE.defaultFallback,
  size = "sm",
}) => {
  const iconSize = size === "md" ? "h-4 w-4" : "h-3 w-3";
  const boxSize = size === "md" ? "h-8 w-8 rounded-xl" : "h-6 w-6 rounded-lg";

  const renderGlyph = () => {
    switch (partyLogo.toLowerCase()) {
      case "bjp":
        return (
          <svg viewBox="0 0 24 24" className={iconSize} fill="currentColor" aria-hidden="true">
            <path d="M12 3c-2.2 2.8-3.3 5.4-3.3 7.7 0 1.4.4 2.5 1.1 3.3C7.9 13.4 6.5 12 5.4 10c-.6 2.9-.2 5.3 1.4 7.1 1.4 1.5 3.2 2.3 5.2 2.4 2-.1 3.8-.9 5.2-2.4 1.6-1.8 2-4.2 1.4-7.1-1.1 2-2.5 3.4-4.4 4 .7-.8 1.1-1.9 1.1-3.3C15.3 8.4 14.2 5.8 12 3Zm-5 16.5h10v1.5H7v-1.5Z" />
          </svg>
        );
      case "inc":
        return (
          <svg viewBox="0 0 24 24" className={iconSize} fill="currentColor" aria-hidden="true">
            <path d="M10.5 3.5a1 1 0 0 1 2 0v6.2h.9V4.5a1 1 0 0 1 2 0v5.5h.9V6a1 1 0 0 1 2 0v8.4c0 3.4-2.3 6.1-5.8 6.1-2.6 0-4.9-1.4-6-3.7l-1.8-3.8a1 1 0 0 1 1.7-1l1.5 1.9V5.5a1 1 0 0 1 2 0v4.2h.9V3.5Z" />
          </svg>
        );
      case "aap":
        return (
          <svg viewBox="0 0 24 24" className={iconSize} fill="currentColor" aria-hidden="true">
            <path d="M18.6 3.6 11.4 11l-1.9-1.9 7.2-7.4a1.3 1.3 0 0 1 1.9 1.9ZM8.3 11.2 3 16.5c2 2.2 4.6 3.8 7.5 4.5l2.7-4.8-4.9-5Z" />
          </svg>
        );
      case "sp":
        return (
          <svg viewBox="0 0 24 24" className={iconSize} fill="currentColor" aria-hidden="true">
            <circle cx="6.5" cy="16.5" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="17.5" cy="16.5" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M8.5 10h6l2.5 6.5M10 10l-3.5 6.5M13.5 7h2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
      case "central":
        return <Landmark className={iconSize} />;
      default:
        return partyShort === "UT" ? (
          <Building2 className={iconSize} />
        ) : (
          <Shield className={iconSize} />
        );
    }
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-sm`}
      style={{ backgroundColor: partyColor }}
    >
      <span
        className={`inline-flex items-center justify-center bg-white/15 ${
          size === "md" ? boxSize : "h-4 w-4 rounded-full"
        }`}
      >
        {renderGlyph()}
      </span>
      <span>{partyShort}</span>
    </span>
  );
};
