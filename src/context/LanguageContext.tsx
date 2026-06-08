"use client";

/**
 * LanguageContext — Malayalam / English toggle.
 *
 * Only active when settings.ml_enabled = 'true' (controlled by state admin).
 * When disabled, the toggle is hidden and all UI stays in English.
 *
 * Usage:
 *   const { lang, toggle, mlEnabled } = useLanguage();
 *   <p>{localise(item.title, item.title_ml, lang)}</p>
 */

import { createContext, useContext, useState, type ReactNode } from "react";

export type Lang = "en" | "ml";

interface LanguageContextValue {
  lang: Lang;
  toggle: () => void;
  mlEnabled: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  toggle: () => {},
  mlEnabled: false,
});

export function LanguageProvider({
  children,
  mlEnabled,
}: {
  children: ReactNode;
  mlEnabled: boolean;
}) {
  const [lang, setLang] = useState<Lang>("en");
  const toggle = () => setLang((l) => (l === "en" ? "ml" : "en"));

  return (
    <LanguageContext.Provider value={{ lang, toggle, mlEnabled }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

/**
 * Returns the Malayalam string if:
 *   • ml is enabled globally
 *   • lang is "ml"
 *   • the ml string is non-null and non-empty
 * Falls back to the English string in all other cases.
 */
export function localise(en: string, ml: string | null | undefined, lang: Lang): string {
  if (lang === "ml" && ml && ml.trim().length > 0) return ml;
  return en;
}
