/**
 * The current language as a plain module-level value, readable from non-component code (plain functions like
 * `duration()`, `errorMessage()`, `statusOf()`) that can't call the `useLang()` hook. The React provider is the only
 * writer; see `context.tsx`. Reads are synchronous, so a function that reads this mid-render always sees the value
 * for that render.
 */
export type Lang = 'en' | 'zh'
export const LANGS: Lang[] = ['en', 'zh']

let current: Lang = 'en'
export const getLang = (): Lang => current
/** @internal Only `LanguageProvider` should call this. */
export const setLangRef = (l: Lang) => {
  current = l
}

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem('tb:lang')
    if (saved === 'en' || saved === 'zh') return saved
  } catch {
    /* localStorage unavailable (e.g. private mode); fall through to navigator detection */
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}
