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
    fallbackLng: 'ar',
    detection: {
      order: ['localStorage'],
      caches: ['localStorage'],
      lookupLocalStorage: 'farsha-language',
    },
    interpolation: { escapeValue: false },
  })

export default i18n
