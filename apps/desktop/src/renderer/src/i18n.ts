import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { localeFrom, resources, type Locale } from '@prometheus/i18n'

const STORAGE_KEY = 'prometheus.locale'
const stored = localStorage.getItem(STORAGE_KEY)
const initialLocale = localeFrom(stored ?? navigator.language)

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLocale,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  initAsync: false
})

document.documentElement.lang = initialLocale

export function setLocale(locale: Locale): void {
  void i18n.changeLanguage(locale)
  localStorage.setItem(STORAGE_KEY, locale)
  document.documentElement.lang = locale
}

export { i18n }
