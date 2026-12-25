import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { AppLanguage, TRANSLATIONS, TranslationDictionary } from "@/i18n/translations";

const LANGUAGE_STORAGE_KEY = "votewise_language";

function normalizeLanguage(value?: string | null): AppLanguage {
  return value === "hi" ? "hi" : "en";
}

function getInitialLanguage(): AppLanguage {
  if (typeof window === "undefined") return "en";
  try {
    return normalizeLanguage(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return "en";
  }
}

interface LanguageContextValue {
  language: AppLanguage;
  isHindi: boolean;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => AppLanguage;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { preferences } = useAuth();
  const [language, setLanguageState] = useState<AppLanguage>(() => getInitialLanguage());

  // Sync automatically whenever authenticated user's persisted preferences change
  useEffect(() => {
    if (preferences?.language === "hi" || preferences?.language === "en") {
      setLanguageState(preferences.language);
    }
  }, [preferences?.language]);

  // Persist to localStorage and keep <html lang="..."> synced
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage access failures
    }
  }, [language]);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(normalizeLanguage(lang));
  }, []);

  const toggleLanguage = useCallback((): AppLanguage => {
    let next: AppLanguage = "en";
    setLanguageState((prev) => {
      next = prev === "hi" ? "en" : "hi";
      return next;
    });
    return next;
  }, []);

  return (
    <LanguageContext.Provider
      value={{
        language,
        isHindi: language === "hi",
        setLanguage,
        toggleLanguage,
        t: TRANSLATIONS[language],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
