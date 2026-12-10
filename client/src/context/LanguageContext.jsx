import { createContext, useContext, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations';

const LanguageContext = createContext(null);

function resolveKey(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem('mediqueue_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const setLang = (nextLang) => {
    const resolved = nextLang === 'hi' ? 'hi' : 'en';
    setLangState(resolved);
    localStorage.setItem('mediqueue_lang', resolved);
  };

  const toggleLang = () => {
    setLang(lang === 'en' ? 'hi' : 'en');
  };

  const t = (key, fallback) => {
    const value = resolveKey(TRANSLATIONS[lang], key) ?? resolveKey(TRANSLATIONS.en, key);
    return value ?? fallback ?? key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
