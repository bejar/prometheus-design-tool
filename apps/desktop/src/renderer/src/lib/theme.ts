import { useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark' | 'system'

export const THEME_STORAGE_KEY = 'prometheus.theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

export function themeFrom(value: string | null | undefined): ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
}

export function storedThemeMode(): ThemeMode {
  return themeFrom(localStorage.getItem(THEME_STORAGE_KEY))
}

export function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(DARK_QUERY).matches
  )
}

export function resolvedTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') return systemPrefersDark() ? 'dark' : 'light'
  return mode
}

/** Applies a theme to the document, persists it and notifies the main process. */
export function applyTheme(mode: ThemeMode): void {
  document.documentElement.dataset['theme'] = resolvedTheme(mode)
  localStorage.setItem(THEME_STORAGE_KEY, mode)
  window.prometheus?.setTheme(mode)
}

/** Theme mode with a setter, keeping "system" in sync with the OS preference. */
export function useThemeMode(): [ThemeMode, (mode: ThemeMode) => void] {
  const [mode, setMode] = useState<ThemeMode>(storedThemeMode)

  useEffect(() => {
    if (mode !== 'system') return
    if (typeof window.matchMedia !== 'function') return
    const media = window.matchMedia(DARK_QUERY)
    const onChange = (): void => applyTheme('system')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [mode])

  const select = (next: ThemeMode): void => {
    setMode(next)
    applyTheme(next)
  }

  return [mode, select]
}
