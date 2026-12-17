import { collectArtifacts, type ArtifactKind, type Project } from '@prometheus/core'
import type { MultiSelectOption } from './FormControls'

export function optionsFor(project: Project, kinds: ArtifactKind[]): MultiSelectOption[] {
  return collectArtifacts(project)
    .filter((artifact) => kinds.includes(artifact.kind))
    .map((artifact) => ({ id: artifact.id, label: artifact.name }))
}

export function withNoneOption(
  options: MultiSelectOption[]
): Array<{ value: string; label: string }> {
  return [
    { value: '', label: 'None' },
    ...options.map((option) => ({
      value: option.id,
      label: `${option.id} · ${option.label}`
    }))
  ]
}
