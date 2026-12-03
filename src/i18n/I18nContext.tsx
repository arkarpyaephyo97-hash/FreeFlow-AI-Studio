import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  TRANSLATIONS,
  UI_LANG_STORAGE_KEY,
  type TranslationDictionary,
  type UiLanguage,
} from './translations';

interface I18nContextValue {
  lang: UiLanguage;
  setLang: (lang: UiLanguage) => void;
  t: TranslationDictionary;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function loadInitialLanguage(): UiLanguage {
  try {
    const saved = localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'my') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'en';
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<UiLanguage>(() => loadInitialLanguage());

  useEffect(() => {
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('lang', lang);
    try {
      localStorage.setItem(UI_LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang: (next: UiLanguage) => setLangState(next),
      t: TRANSLATIONS[lang],
    }),
    [lang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
