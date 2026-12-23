import { describe, expect, it } from 'vitest'
import { resolvedTheme, themeFrom } from './theme'

describe('themeFrom', () => {
  it('keeps known modes', () => {
    expect(themeFrom('light')).toBe('light')
    expect(themeFrom('dark')).toBe('dark')
    expect(themeFrom('system')).toBe('system')
  })

  it('falls back to system for missing or unknown values', () => {
    expect(themeFrom(null)).toBe('system')
    expect(themeFrom(undefined)).toBe('system')
    expect(themeFrom('sepia')).toBe('system')
  })
})

describe('resolvedTheme', () => {
  it('returns explicit modes unchanged', () => {
    expect(resolvedTheme('light')).toBe('light')
    expect(resolvedTheme('dark')).toBe('dark')
  })

  it('resolves system to a concrete theme', () => {
    expect(['light', 'dark']).toContain(resolvedTheme('system'))
  })
})
