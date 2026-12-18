import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { localeFrom, resources, type Locale } from '@prometheus/i18n'
import type { MenuLabels } from '../../shared/ipc'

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

function menuLabels(): MenuLabels {
  return {
    file: i18n.t('menu.file'),
    edit: i18n.t('menu.edit'),
    view: i18n.t('menu.view'),
    window: i18n.t('menu.window'),
    help: i18n.t('menu.help'),
    quit: i18n.t('menu.quit'),
    undo: i18n.t('menu.undo'),
    redo: i18n.t('menu.redo'),
    cut: i18n.t('menu.cut'),
    copy: i18n.t('menu.copy'),
    paste: i18n.t('menu.paste'),
    selectAll: i18n.t('menu.selectAll'),
    reload: i18n.t('menu.reload'),
    toggleDevTools: i18n.t('menu.toggleDevTools'),
    minimize: i18n.t('menu.minimize'),
    close: i18n.t('menu.close'),
    about: i18n.t('menu.about'),
    aboutDetail: i18n.t('menu.aboutDetail'),
    version: i18n.t('menu.version')
  }
}

function notifyMenuLabels(): void {
  window.prometheus?.setMenuLabels(menuLabels())
}

notifyMenuLabels()

export function setLocale(locale: Locale): void {
  void i18n.changeLanguage(locale).then(() => notifyMenuLabels())
  localStorage.setItem(STORAGE_KEY, locale)
  document.documentElement.lang = locale
}

export { i18n }
