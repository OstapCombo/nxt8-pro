import { createContext, useContext, useState, useCallback } from 'react';
import { t as translate, SUPPORTED_LANGS } from '../i18n';

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    return localStorage.getItem('nxt_lang') || 'en';
  });

  const setLang = useCallback((code) => {
    setLangState(code);
    localStorage.setItem('nxt_lang', code);
  }, []);

  const t = useCallback((key, params) => {
    return translate(key, lang, params);
  }, [lang]);

  return (
    <LangContext.Provider value={{ lang, setLang, t, SUPPORTED_LANGS }}>
      {children}
    </LangContext.Provider>
  );
}

export const useLang = () => useContext(LangContext);
