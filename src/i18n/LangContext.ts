import { createContext, useContext } from 'react';
import type { Lang } from '../types';

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  dir: 'rtl' | 'ltr';
}

export const LangContext = createContext<LangContextValue>({
  lang: 'he',
  setLang: () => {},
  dir: 'rtl',
});

export function useLang() {
  return useContext(LangContext);
}
