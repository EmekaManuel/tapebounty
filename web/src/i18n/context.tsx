import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { DICTS, type Dict } from './dictionary'
import { detectLang, setLangRef, type Lang } from './lang'

const LangContext = createContext<[Lang, (l: Lang) => void] | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const l = detectLang()
    setLangRef(l)
    return l
  })
  useEffect(() => {
    setLangRef(lang)
    document.documentElement.lang = lang
    try {
      localStorage.setItem('tb:lang', lang)
    } catch {
      /* localStorage unavailable (e.g. private mode) */
    }
  }, [lang])
  return <LangContext.Provider value={[lang, setLang]}>{children}</LangContext.Provider>
}

export function useLang(): [Lang, (l: Lang) => void] {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useLang must be used within a LanguageProvider')
  return ctx
}

export function useT(): Dict {
  const [lang] = useLang()
  return DICTS[lang]
}
