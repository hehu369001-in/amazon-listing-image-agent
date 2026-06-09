"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import {
  interfaceLanguageStorageKey,
  isInterfaceLanguage,
  translate,
  type InterfaceLanguage,
  type TranslationKey,
} from "@/lib/i18n";

type LanguageContextValue = {
  language: InterfaceLanguage;
  setLanguage: (language: InterfaceLanguage) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<InterfaceLanguage>("en");

  useEffect(() => {
    try {
      const storedLanguage = window.localStorage.getItem(interfaceLanguageStorageKey);
      if (isInterfaceLanguage(storedLanguage)) {
        setLanguageState(storedLanguage);
      }
    } catch {
      // Continue with the in-memory default in restricted browser environments.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  }, [language]);

  function setLanguage(nextLanguage: InterfaceLanguage) {
    setLanguageState(nextLanguage);
    try {
      window.localStorage.setItem(interfaceLanguageStorageKey, nextLanguage);
    } catch {
      // Language switching remains usable when persistence is unavailable.
    }
  }

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: (key: TranslationKey) => translate(language, key),
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (context === null) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
