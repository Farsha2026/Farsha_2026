import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter } from 'react-router'
import i18n from './i18n'

export type SiteLanguage = 'ar' | 'he'

const LanguageSwitchContext = createContext<(lang: SiteLanguage) => void>(() => {})

export const useLanguageSwitch = () => useContext(LanguageSwitchContext)

// Hebrew is the public default. Arabic lives under /ar; legacy /he URLs
// are normalized once so previously shared Hebrew links keep working.
const langFromPath = (): SiteLanguage => (window.location.pathname === '/ar' || window.location.pathname.startsWith('/ar/') ? 'ar' : 'he')

function normalizeLegacyPath() {
  const { pathname, search, hash } = window.location
  if (pathname === '/he' || pathname.startsWith('/he/')) {
    const basePath = pathname.replace(/^\/he/, '') || '/'
    window.history.replaceState({}, '', `${basePath}${search}${hash}`)
  }
}

export default function LanguageRouter({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<SiteLanguage>(() => {
    normalizeLegacyPath()
    return langFromPath()
  })

  useEffect(() => { if (i18n.resolvedLanguage !== lang) void i18n.changeLanguage(lang) }, [lang])

  useEffect(() => {
    const onPop = () => {
      normalizeLegacyPath()
      setLang(langFromPath())
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const switchLanguage = (next: SiteLanguage) => {
    if (next === lang) return
    const path = window.location.pathname
    const basePath = lang === 'ar' ? (path.replace(/^\/ar/, '') || '/') : path
    const target = next === 'ar' ? (basePath === '/' ? '/ar' : `/ar${basePath}`) : basePath
    window.history.pushState({}, '', `${target}${window.location.search}${window.location.hash}`)
    setLang(next)
  }

  return <LanguageSwitchContext.Provider value={switchLanguage}>
    <BrowserRouter key={lang} basename={lang === 'ar' ? '/ar' : '/'}>{children}</BrowserRouter>
  </LanguageSwitchContext.Provider>
}
