import { describe, expect, it } from 'vitest'
import { createPseudoResource, localeFrom, translate } from '../src'
import ca from '../src/locales/ca.json'
import en from '../src/locales/en.json'
import es from '../src/locales/es.json'

type Resource = { [key: string]: string | Resource }

function flatten(resource: Resource, prefix = ''): string[] {
  const keys: string[] = []
  for (const [key, value] of Object.entries(resource)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') keys.push(path)
    else keys.push(...flatten(value, path))
  }
  return keys.sort()
}

describe('i18n resources', () => {
  it('keeps English, Spanish and Catalan key sets in sync', () => {
    const english = flatten(en as Resource)
    expect(flatten(es as Resource)).toEqual(english)
    expect(flatten(ca as Resource)).toEqual(english)
  })

  it('translates and interpolates parameters', () => {
    expect(translate('es', 'status.problems', { count: 3 })).toBe('3 problema(s)')
    expect(translate('ca', 'migration.notice', { version: 4 })).toContain('esquema v4')
  })

  it('falls back to the key when a translation is missing', () => {
    expect(translate('es', 'does.not.exist')).toBe('does.not.exist')
  })

  it('creates a pseudo-locale that preserves keys and placeholders', () => {
    const pseudo = createPseudoResource()
    expect(flatten(pseudo)).toEqual(flatten(en as Resource))
    const serialized = JSON.stringify(pseudo)
    expect(serialized).toContain('⟦')
    expect(serialized).toContain('{{count}}')
  })

  it('normalises locale codes', () => {
    expect(localeFrom('es-ES')).toBe('es')
    expect(localeFrom('ca_ES')).toBe('ca')
    expect(localeFrom('fr')).toBe('en')
    expect(localeFrom(null)).toBe('en')
  })
})
