import type { ProjectIssue } from '@prometheus/core'

export interface LabeledArtifact {
  id: string
  name: string
}

/**
 * Human-readable label for an issue in the Problems panel.
 *
 * Prefers the artifact name over the internal schema path, keeps the path for
 * issues that cannot be tied to a known artifact, and disambiguates duplicate
 * identifiers.
 */
export function problemLabel(
  issue: ProjectIssue,
  artifacts: LabeledArtifact[],
  projectLabel: string
): string {
  const artifact = issue.artifactId
    ? artifacts.find((item) => item.id === issue.artifactId)
    : undefined

  if (artifact) {
    const name = artifact.name || artifact.id
    return issue.ruleId === 'duplicate-id' ? `${artifact.id} · ${name}` : name
  }

  return issue.path || projectLabel
}
