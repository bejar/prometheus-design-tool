import en from './locales/en.json'
import es from './locales/es.json'
import ca from './locales/ca.json'

export type Locale = 'en' | 'es' | 'ca'

export const DEFAULT_LOCALE: Locale = 'en'
export const SUPPORTED_LOCALES: Locale[] = ['en', 'es', 'ca']
export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  ca: 'Català'
}

export type TranslationResource = {
  [key: string]: string | TranslationResource
}

const dictionaries: Record<Locale, TranslationResource> = {
  en: en as TranslationResource,
  es: es as TranslationResource,
  ca: ca as TranslationResource
}

function lookup(
  dictionary: TranslationResource,
  key: string
): string | undefined {
  let current: string | TranslationResource | undefined = dictionary
  for (const part of key.split('.')) {
    if (current === undefined || typeof current === 'string') return undefined
    current = current[part]
  }
  return typeof current === 'string' ? current : undefined
}

export function translate(
  locale: Locale,
  key: string,
  params: Record<string, string | number> = {}
): string {
  const template =
    lookup(dictionaries[locale], key) ?? lookup(dictionaries.en, key) ?? key
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    params[name] === undefined ? '' : String(params[name])
  )
}

export function localeFrom(value: string | null | undefined): Locale {
  if (!value) return DEFAULT_LOCALE
  const base = value.toLowerCase().split(/[-_]/)[0]
  return SUPPORTED_LOCALES.includes(base as Locale)
    ? (base as Locale)
    : DEFAULT_LOCALE
}

function pseudoText(value: string): string {
  const placeholders: string[] = []
  const protectedValue = value.replace(/\{\{\w+\}\}/g, (match) => {
    placeholders.push(match)
    return `\u0000${placeholders.length - 1}\u0000`
  })

  const transformed = `⟦${protectedValue.replace(/[a-zA-Z]/g, (character) =>
    character === character.toUpperCase() ? 'Å' : 'å'
  )}⟧`

  return transformed.replace(
    /\u0000(\d+)\u0000/g,
    (_, index: string) => placeholders[Number(index)] ?? ''
  )
}

function pseudoResource(resource: TranslationResource): TranslationResource {
  const result: TranslationResource = {}
  for (const [key, value] of Object.entries(resource)) {
    result[key] = typeof value === 'string' ? pseudoText(value) : pseudoResource(value)
  }
  return result
}

/** A lengthened accented locale used to detect clipped layouts and hardcoded text. */
export function createPseudoResource(
  resource: TranslationResource = en as TranslationResource
): TranslationResource {
  return pseudoResource(resource)
}

export const resources = {
  en: { translation: en },
  es: { translation: es },
  ca: { translation: ca }
}
