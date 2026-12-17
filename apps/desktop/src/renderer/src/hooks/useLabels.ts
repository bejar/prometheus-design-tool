import { useTranslation } from 'react-i18next'
import type { ArtifactKind, Phase } from '@prometheus/core'

export function useLabels() {
  const { t } = useTranslation()
  return {
    phase: (phase: Phase): string => t(`phases.${phase}.label`),
    phaseDescription: (phase: Phase): string => t(`phases.${phase}.description`),
    artifact: (kind: ArtifactKind, form: 'one' | 'many' = 'one'): string =>
      t(`artifacts.${kind}.${form}`)
  }
}
