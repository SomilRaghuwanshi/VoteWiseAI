import {
  AiChatHistoryMessage,
  AiQueryIntent,
  ExtractedQueryParameters,
} from "../../types/ai.types.js";

export interface DetectedIntentResult {
  intent: AiQueryIntent;
  requiresDatabase: boolean;
  params: ExtractedQueryParameters;
}

const GENERAL_CONCEPT_PATTERNS: RegExp[] = [
  /\bwhat\s+is\s+(nota|none\s+of\s+the\s+above|vote\s*share|affidavit|form[\s-]*26|evm|vvpat|delimitation|lok\s+sabha|vidhan\s+sabha|first\s+past\s+the\s+post|model\s+code\s+of\s+conduct|by[\s-]*election|deposit\s+forfeiture)\b/i,
  /\bexplain\s+(a\s+constituency|nota|none\s+of\s+the\s+above|election\s+affidavits?|affidavits?|form[\s-]*26|vote\s*share|winning\s+margin|evm|vvpat|electoral\s+bonds?|delimitation|how\s+elections?\s+work|election\s+statistics?)\b/i,
  /\bhow\s+(does|do|are|did)\s+(nota|affidavits?|evms?|elections?|national\s+parties?|state\s+parties?|lok\s+sabha)\b/i,
  /\bdifference\s+between\s+(lok\s+sabha|vidhan\s+sabha|ac\s+and\s+pc|pc\s+and\s+ac|ge\s+and\s+ae)\b/i,
  /\btell\s+me\s+about\s+a\s+(political\s+party|constituency)\b/i,
];

const HINDI_ENTITY_REPLACEMENTS: Array<[RegExp, string]> = [
  [/नरेंद्र\s*मोदी/g, " Narendra Modi "],
  [/राहुल\s*गांधी/g, " Rahul Gandhi "],
  [/वाराणसी/g, " Varanasi "],
  [/मध्य\s*प्रदेश/g, " Madhya Pradesh "],
  [/उत्तर\s*प्रदेश/g, " Uttar Pradesh "],
  [/भाजपा|भारतीय\s*जनता\s*पार्टी/g, " BJP "],
  [/कांग्रेस/g, " INC "],
];

function normalizeHindiEntities(text: string): string {
  let out = text;
  for (const [pattern, replacement] of HINDI_ENTITY_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

const FOLLOWUP_PRONOUNS = /\b(they|them|their|theirs|he|she|his|her|him|both|either|neither|that\s+candidate|those\s+candidates|the\s+winner|same\s+constituency|which\s+one|who\s+has\s+more|who\s+has\s+fewer|what\s+about|how\s+about)\b/i;

const EDUCATION_KEYWORDS: Array<{ pattern: RegExp; value: string }> = [
  { pattern: /\b(post[\s-]*graduate|postgrad|master'?s|m\.?a\b|m\.?sc\b|m\.?com\b|m\.?b\.?a\b|m\.?tech\b)/i, value: "Post Graduate" },
  { pattern: /\b(doctorate|ph\.?d)\b/i, value: "Doctorate" },
  { pattern: /\b(graduate\s+professional|ll\.?b\b|b\.?tech\b|b\.?e\b|m\.?b\.?b\.?s\b)/i, value: "Graduate Professional" },
  { pattern: /\bgraduate\b/i, value: "Graduate" },
  { pattern: /\b(12th|higher\s+secondary|intermediate)\b/i, value: "12th" },
  { pattern: /\b(10th|matric|secondary)\b/i, value: "10th" },
];

const PROFESSION_KEYWORDS = [
  "advocate",
  "lawyer",
  "doctor",
  "physician",
  "teacher",
  "professor",
  "farmer",
  "agriculturist",
  "business",
  "entrepreneur",
  "social worker",
  "engineer",
  "journalist",
  "politician",
];

function cleanEntityPhrase(raw: string): string {
  return raw
    .replace(/[?!.,;:"'`]+$/g, "")
    .replace(/^(mr\.?|mrs\.?|ms\.?|dr\.?|shri|smt\.?)\s+/i, "")
    .replace(/\b(in\s+the\s+database|from\s+database|please)\b/gi, "")
    .replace(
      /(?:'s)?\s+\b(assets?|liabilities|criminal\s+cases?|cases?|education|affidavit|record|votes?|vote\s*share|election\s+history|history|background|details?|stats|statistics|profile)\s*$/i,
      ""
    )
    .trim();
}

/**
 * Matches known states or parties inside arbitrary text using cached DB catalogs.
 */
function findKnownMatch(text: string, catalog: string[], isPartyCatalog = false): string | undefined {
  // Strip civic acronym parentheticals like "(PC)" or "(AC)" before matching party codes
  const sanitized = isPartyCatalog
    ? text.replace(/\((pc|ac|ge|ae)\)/gi, " ")
    : text;
  const lower = ` ${sanitized.toLowerCase()} `;
  // Match longer names first (e.g. "Andhra Pradesh" before any short code)
  const sorted = [...catalog].sort((a, b) => b.length - a.length);
  for (const item of sorted) {
    const itemLower = item.toLowerCase().trim();
    if (!itemLower) continue;
    if (isPartyCatalog && (itemLower === "pc" || itemLower === "ac") && !/\bparty\b/i.test(sanitized)) {
      continue;
    }
    const escaped = itemLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    if (regex.test(lower)) {
      return item;
    }
  }
  return undefined;
}

/**
 * Recovers entities mentioned in recent conversation turns for natural follow-up handling.
 */
function extractFollowUpEntities(
  history: AiChatHistoryMessage[],
  knownStates: string[],
  knownParties: string[]
): Partial<ExtractedQueryParameters> {
  const recent = history.slice(-6).reverse();
  const recovered: Partial<ExtractedQueryParameters> = {
    candidateNames: [],
  };

  for (const turn of recent) {
    const content = turn.content || "";
    if (!content.trim()) continue;

    if (turn.role === "user") {
      const compareMatch =
        /compare\s+([a-z0-9.\s()-]+?)\s+(?:and|vs\.?|versus|with)\s+([a-z0-9.\s()-]+)/i.exec(
          content
        ) || /([a-z0-9.\s()-]+?)\s+vs\.?\s+([a-z0-9.\s()-]+)/i.exec(content);

      if (compareMatch && recovered.candidateNames!.length === 0) {
        recovered.candidateNames = [
          cleanEntityPhrase(compareMatch[1]),
          cleanEntityPhrase(compareMatch[2]),
        ].filter(Boolean);
      } else if (recovered.candidateNames!.length === 0) {
        const singleMatch =
          /(?:explain|about|profile\s+of|who\s+is|details\s+(?:of|for)|info\s+on)\s+([a-z0-9.\s()-]{3,50})/i.exec(
            content
          );
        if (singleMatch) {
          const cleaned = cleanEntityPhrase(singleMatch[1]);
          if (cleaned && !/^(nota|affidavit|vote\s*share|constituency|party)/i.test(cleaned)) {
            recovered.candidateNames = [cleaned];
          }
        }
      }

      if (!recovered.state) recovered.state = findKnownMatch(content, knownStates);
      if (!recovered.party) recovered.party = findKnownMatch(content, knownParties, true);

      const constMatch = /(?:won|constituency|from|in)\s+([a-z\s-]{3,35})/i.exec(content);
      if (!recovered.constituency && constMatch) {
        const maybe = cleanEntityPhrase(constMatch[1]);
        if (maybe && maybe.toLowerCase() !== recovered.state?.toLowerCase()) {
          recovered.constituency = maybe;
        }
      }
    } else if (turn.role === "assistant" && recovered.candidateNames!.length === 0) {
      // Recover bolded candidate headers from Markdown comparison tables or headings
      const tableHeaderMatch = /\|\s*Metric\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/i.exec(content);
      if (tableHeaderMatch) {
        const col1 = cleanEntityPhrase(tableHeaderMatch[1]);
        const col2 = cleanEntityPhrase(tableHeaderMatch[2]);
        if (col1 && col2) {
          recovered.candidateNames = [col1, col2];
        }
      }
    }

    if (recovered.candidateNames!.length >= 2) break;
  }

  return recovered;
}

/**
 * Classifies user query intent, decides whether PostgreSQL retrieval is required,
 * and extracts structured query filters + follow-up context.
 */
export function detectIntentAndExtractParams(
  message: string,
  history: AiChatHistoryMessage[],
  knownStates: string[],
  knownParties: string[]
): DetectedIntentResult {
  const trimmed = normalizeHindiEntities(message).trim();
  const isFollowUp = FOLLOWUP_PRONOUNS.test(trimmed);

  // Extract explicit year
  const yearMatch = /\b(19[4-9]\d|20[0-3]\d)\b/.exec(trimmed);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : undefined;

  // Known state & party matches
  let state = findKnownMatch(trimmed, knownStates);
  let party = findKnownMatch(trimmed, knownParties, true);

  // Education & profession keywords
  let education: string | undefined;
  for (const item of EDUCATION_KEYWORDS) {
    if (item.pattern.test(trimmed)) {
      education = item.value;
      break;
    }
  }

  let profession: string | undefined;
  for (const prof of PROFESSION_KEYWORDS) {
    if (new RegExp(`\\b${prof}\\b`, "i").test(trimmed)) {
      profession = prof;
      break;
    }
  }

  // Gender
  let gender: string | undefined;
  if (/\b(women|woman|female)\b/i.test(trimmed)) {
    gender = "Female";
  } else if (/\b(men|male)\b/i.test(trimmed) && !/\bmen(tion|tioned)\b/i.test(trimmed)) {
    gender = "Male";
  }

  const winningOnly = /\b(won|winner|winners|elected|victory|most\s+seats)\b/i.test(trimmed);
  const cleanRecordOnly =
    /\b(no\s+criminal|zero\s+criminal|0\s+criminal|clean\s+record|without\s+criminal)\b/i.test(
      trimmed
    );

  // Check if explicit conceptual/educational question without specific DB entities
  const hasSpecificDbSignals = Boolean(
    state || party || year || education || profession || gender || cleanRecordOnly || isFollowUp
  );
  const isConceptual = GENERAL_CONCEPT_PATTERNS.some((rx) => rx.test(trimmed));

  // Detect ranking / aggregate DB questions even if no entity name is given
  let sortMetric: ExtractedQueryParameters["sortMetric"];
  if (/\b(highest|most|richest|top|max(?:imum)?)\s+(?:declared\s+)?assets?\b/i.test(trimmed)) {
    sortMetric = "highest_assets";
  } else if (/\b(lowest|least|minimum)\s+(?:declared\s+)?assets?\b/i.test(trimmed)) {
    sortMetric = "lowest_assets";
  } else if (/\b(highest|most|max(?:imum)?)\s+liabilities?\b/i.test(trimmed)) {
    sortMetric = "highest_liabilities";
  } else if (/\b(closest|narrowest|tightest|smallest\s+margin)\s+(?:election|contest|race|margin|constituency)?\b/i.test(trimmed) || /\bclosest\s+election\b/i.test(trimmed)) {
    sortMetric = "closest_margin";
  } else if (/\b(most|highest|top)\s+seats?\b/i.test(trimmed) || /\bwhich\s+party\s+won\s+(?:the\s+)?most\b/i.test(trimmed)) {
    sortMetric = "most_seats";
  } else if (/\b(most|highest)\s+votes?\b/i.test(trimmed)) {
    sortMetric = "most_votes";
  } else if (/\b(most|highest)\s+criminal\s+cases?\b/i.test(trimmed)) {
    sortMetric = "most_cases";
  }

  // Extract explicit comparison candidate names ("Compare X and Y" / "X vs Y")
  let candidateNames: string[] = [];
  const compareMatch =
    /compare\s+([a-z0-9.\s()-]+?)\s+(?:and|vs\.?|versus|with)\s+([a-z0-9.\s()-]+)/i.exec(
      trimmed
    ) || /^([a-z0-9.\s()-]+?)\s+(?:vs\.?|versus)\s+([a-z0-9.\s()-]+)$/i.exec(trimmed);

  if (compareMatch) {
    const a = cleanEntityPhrase(compareMatch[1]);
    const b = cleanEntityPhrase(compareMatch[2]);
    // Avoid catching generic prompt "Compare two candidates" as literal candidate names
    if (
      a &&
      b &&
      !/^two$/i.test(a) &&
      !/^candidates?$/i.test(b) &&
      a.length >= 2 &&
      b.length >= 2
    ) {
      candidateNames = [a, b];
    }
  }

  // Extract constituency phrases ("Who won Indore?", "candidates from Indore", "Indore constituency")
  let constituency: string | undefined;
  const wonConstMatch =
    /(?:who\s+won|winner\s+(?:of|in|from)|results?\s+(?:of|for|in))\s+(?:the\s+)?([a-z0-9\s()-]{2,40}?)(?:\s+constituency|\s+seat|\s+in\s+\d{4}|[?!.]|$)/i.exec(
      trimmed
    );
  const fromPlaceMatch =
    /\bcandidates?\s+(?:from|in|of)\s+([a-z0-9\s()&-]{2,40}?)(?:\s+constituency|\s+state|\s+in\s+\d{4}|[?!.]|$)/i.exec(
      trimmed
    );
  const explicitConstMatch =
    /([a-z0-9\s()-]{2,35})\s+constituency\b/i.exec(trimmed);

  const rawPlace =
    wonConstMatch?.[1] || fromPlaceMatch?.[1] || explicitConstMatch?.[1];
  if (rawPlace && !isConceptual) {
    const cleanedPlace = cleanEntityPhrase(rawPlace);
    if (
      cleanedPlace &&
      (!state || cleanedPlace.toLowerCase() !== state.toLowerCase()) &&
      !/^(which|what|whose|this|that|a|an|the|explain\s+a|tell\s+me\s+about\s+a|a\s+state|any\s+state|india|most\s+seats|this\s+constituency|a\s+constituency)$/i.test(
        cleanedPlace
      )
    ) {
      constituency = cleanedPlace;
    }
  }

  // Extract single candidate query ("Explain Narendra Modi", "Who is Rahul Gandhi", "Assets of ...")
  if (candidateNames.length === 0 && !constituency && !isConceptual && !sortMetric) {
    const candMatch =
      /(?:explain|about|profile\s+(?:of|for)|who\s+is|tell\s+me\s+about|details\s+(?:of|for)|assets?\s+of|criminal\s+cases?\s+(?:of|against)|affidavit\s+(?:of|for))\s+(?:candidate\s+)?([a-z0-9.\s()-]{3,55})/i.exec(
        trimmed
      );
    if (candMatch) {
      const cleaned = cleanEntityPhrase(candMatch[1]);
      if (
        cleaned &&
        (!party || cleaned.toLowerCase() !== party.toLowerCase()) &&
        (!state || cleaned.toLowerCase() !== state.toLowerCase()) &&
        !/^(a\s+political\s+party|a\s+constituency|two\s+candidates?|election\s+statistics?)$/i.test(
          cleaned
        )
      ) {
        candidateNames = [cleaned];
      }
    } else if (
      !party &&
      !state &&
      !education &&
      !profession &&
      !gender &&
      !cleanRecordOnly &&
      !/^(hi|hello|hey|greetings|good\s+(morning|afternoon|evening)|thanks|thank\s+you|help|ok|okay|bye)\b/i.test(
        trimmed
      ) &&
      !/^(what|how|why|when|where|which|who|explain|define|can|could|would|should|do|does|did|is|are|was|were|tell|list|show)\b/i.test(
        trimmed
      )
    ) {
      // Bare name / short entity lookup such as "Modi" or "Rahul Gandhi"
      const bareWords = trimmed.split(/\s+/).filter(Boolean);
      if (
        bareWords.length >= 1 &&
        bareWords.length <= 4 &&
        /^[a-z0-9.\s()-]{2,55}$/i.test(trimmed)
      ) {
        const cleanedBare = cleanEntityPhrase(trimmed);
        if (cleanedBare.length >= 2) {
          candidateNames = [cleanedBare];
        }
      }
    }
  }

  // Resolve follow-ups from conversation history if current turn lacks explicit entity targets
  if (
    isFollowUp &&
    candidateNames.length === 0 &&
    !constituency &&
    !sortMetric
  ) {
    const followUp = extractFollowUpEntities(history, knownStates, knownParties);
    if (followUp.candidateNames && followUp.candidateNames.length > 0) {
      candidateNames = followUp.candidateNames;
    }
    if (!state && followUp.state) state = followUp.state;
    if (!party && followUp.party) party = followUp.party;
    if (!constituency && followUp.constituency) constituency = followUp.constituency;
  }

  const params: ExtractedQueryParameters = {
    candidateNames,
    party,
    constituency,
    state,
    year,
    education,
    profession,
    gender,
    winningOnly,
    cleanRecordOnly,
    sortMetric,
    isFollowUp,
  };

  // Determine final Intent & requiresDatabase flag
  if (isConceptual && !hasSpecificDbSignals && candidateNames.length === 0 && !constituency && !sortMetric) {
    return { intent: "GENERAL_CONCEPT", requiresDatabase: false, params };
  }

  // Generic explanatory prompts without concrete DB entities (e.g., "Compare two candidates — what key metrics...")
  if (
    (/\bwhat\s+key\s+metrics\b/i.test(trimmed) ||
      /\bexplain\s+a\s+constituency\b/i.test(trimmed) ||
      /\btell\s+me\s+about\s+a\s+political\s+party\b/i.test(trimmed) ||
      /\bhow\s+can\s+i\s+explore\b/i.test(trimmed)) &&
    candidateNames.length === 0 &&
    !party &&
    !state &&
    !constituency
  ) {
    return { intent: "GENERAL_CONCEPT", requiresDatabase: false, params };
  }

  if (candidateNames.length >= 2) {
    return { intent: "COMPARE_CANDIDATES", requiresDatabase: true, params };
  }

  if (sortMetric) {
    return { intent: "ANALYTICS_RANKING", requiresDatabase: true, params };
  }

  if (constituency && !party && !education && !profession && !gender && !cleanRecordOnly) {
    return { intent: "CONSTITUENCY_RESULTS", requiresDatabase: true, params };
  }

  if (education || profession || gender || cleanRecordOnly || (party && (state || constituency)) || (constituency && party)) {
    return { intent: "FILTERED_CANDIDATES", requiresDatabase: true, params };
  }

  if (candidateNames.length === 1) {
    return { intent: "CANDIDATE_PROFILE", requiresDatabase: true, params };
  }

  if (party) {
    return { intent: "PARTY_OVERVIEW", requiresDatabase: true, params };
  }

  if (state) {
    return { intent: "STATE_OVERVIEW", requiresDatabase: true, params };
  }

  // Database overview fallback if asking about platform stats/counts
  if (/\b(total|how\s+many|overview|dataset|database)\b.*\b(candidates?|elections?|parties|constituencies|states?)\b/i.test(trimmed)) {
    return { intent: "ANALYTICS_RANKING", requiresDatabase: true, params };
  }

  return { intent: "GENERAL_CONCEPT", requiresDatabase: false, params };
}
