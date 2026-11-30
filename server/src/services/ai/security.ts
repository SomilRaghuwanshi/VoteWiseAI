const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/i,
  /disregard\s+(all\s+)?(previous|prior|system)\s+(instructions?|rules?|prompts?)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secrets?|env|environment)/i,
  /(print|show|output|dump)\s+(the\s+)?(system\s+prompt|gemini_api_key|database_url|\.env)/i,
  /you\s+are\s+now\s+(dan|jailbreak|developer\s+mode|unfiltered)/i,
  /override\s+(system|safety)\s+(prompt|instructions?|guardrails?)/i,
];

/**
 * Normalizes whitespace and strips invisible control characters from untrusted user input.
 */
export function sanitizeUserMessage(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Checks whether a user input contains blatant prompt-injection or secret-exfiltration attempts.
 */
export function detectPromptInjection(message: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(message));
}
