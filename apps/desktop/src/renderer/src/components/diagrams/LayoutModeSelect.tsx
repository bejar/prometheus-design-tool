import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LayoutMode } from './elkLayout'

const STORAGE_PREFIX = 'prometheus.layout.'
const MODES: LayoutMode[] = ['hierarchical', 'compact', 'spread']

function storedMode(diagram: string): LayoutMode {
  try {
    const value = localStorage.getItem(`${STORAGE_PREFIX}${diagram}`)
    if (value === 'compact' || value === 'spread') return value
  } catch {
    // Storage can be unavailable; fall back to the default.
  }
  return 'hierarchical'
}

export function useLayoutMode(
  diagram: string
): [LayoutMode, (mode: LayoutMode) => void] {
  const [mode, setMode] = useState<LayoutMode>(() => storedMode(diagram))
  const update = (next: LayoutMode): void => {
    setMode(next)
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${diagram}`, next)
    } catch {
      // Storage can be unavailable; the in-memory choice still applies.
    }
  }
  return [mode, update]
}

export function LayoutModeSelect({
  value,
  onChange
}: {
  value: LayoutMode
  onChange: (mode: LayoutMode) => void
}) {
  const { t } = useTranslation()
  return (
    <label className="inline-field">
      <span>{t('diagrams.layout.label')}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as LayoutMode)}
      >
        {MODES.map((mode) => (
          <option key={mode} value={mode}>
            {t(`diagrams.layout.${mode}`)}
          </option>
        ))}
      </select>
    </label>
  )
}
