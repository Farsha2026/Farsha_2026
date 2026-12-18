import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import { he } from '../contracts/hebrew'

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ar: { translation: {} },
      he: { translation: he },
    },
    supportedLngs: ['ar', 'he'],
    // Hebrew is the default on /; Arabic is explicit under /ar.
    lng: window.location.pathname === '/ar' || window.location.pathname.startsWith('/ar/') ? 'ar' : 'he',
    fallbackLng: 'ar',
    detection: {
      order: ['path'],
      caches: [],
      lookupFromPathIndex: 0,
    },
    interpolation: { escapeValue: false },
  })

export default i18n
