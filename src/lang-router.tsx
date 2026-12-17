import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter } from 'react-router'
import i18n from './i18n'

export type SiteLanguage = 'ar' | 'he'

const LanguageSwitchContext = createContext<(lang: SiteLanguage) => void>(() => {})

export const useLanguageSwitch = () => useContext(LanguageSwitchContext)

const langFromPath = (): SiteLanguage => (window.location.pathname === '/he' || window.location.pathname.startsWith('/he/') ? 'he' : 'ar')

export default function LanguageRouter({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<SiteLanguage>(langFromPath)

  useEffect(() => { if (i18n.resolvedLanguage !== lang) void i18n.changeLanguage(lang) }, [lang])

  useEffect(() => {
    const onPop = () => setLang(langFromPath())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const switchLanguage = (next: SiteLanguage) => {
    if (next === lang) return
    const path = window.location.pathname
    const basePath = lang === 'he' ? (path.replace(/^\/he/, '') || '/') : path
    const target = next === 'he' ? (basePath === '/' ? '/he' : `/he${basePath}`) : basePath
    window.history.pushState({}, '', `${target}${window.location.search}${window.location.hash}`)
    setLang(next)
  }

  return <LanguageSwitchContext.Provider value={switchLanguage}>
    <BrowserRouter key={lang} basename={lang === 'he' ? '/he' : '/'}>{children}</BrowserRouter>
  </LanguageSwitchContext.Provider>
}
