import { i18n } from '../i18n'

const ERROR_CODE = /ERR_[A-Z_]+/

/**
 * Translates known main-process error codes and falls back to the raw message.
 * Electron wraps IPC errors, so the code is extracted from the message text.
 */
export function errorMessage(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : ''
  const code = ERROR_CODE.exec(raw)?.[0]
  if (code) {
    const translated = i18n.t(`errors.${code}`, { defaultValue: '' })
    if (translated) return translated
  }
  return raw || fallback
}
