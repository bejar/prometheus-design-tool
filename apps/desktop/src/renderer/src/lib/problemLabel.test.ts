import { describe, expect, it } from 'vitest'
import type { ProjectIssue } from '@prometheus/core'
import { problemLabel, type LabeledArtifact } from './problemLabel'

const artifacts: LabeledArtifact[] = [
  { id: 'G-001', name: 'Book available' },
  { id: 'R-001', name: 'Librarian' }
]

function issue(partial: Partial<ProjectIssue>): ProjectIssue {
  return {
    severity: 'warning',
    path: '',
    message: 'Issue',
    ...partial
  }
}

describe('problemLabel', () => {
  it('shows the artifact name for a known artifact', () => {
    expect(problemLabel(issue({ artifactId: 'G-001' }), artifacts, 'Project')).toBe(
      'Book available'
    )
  })

  it('falls back to the id when the artifact has no name', () => {
    expect(
      problemLabel(issue({ artifactId: 'X-1' }), [{ id: 'X-1', name: '' }], 'Project')
    ).toBe('X-1')
  })

  it('keeps the path when the artifact is unknown', () => {
    expect(
      problemLabel(
        issue({ artifactId: 'G-999', path: 'layout.goalDiagram.G-999' }),
        artifacts,
        'Project'
      )
    ).toBe('layout.goalDiagram.G-999')
  })

  it('uses the project label when there is no path', () => {
    expect(problemLabel(issue({}), artifacts, 'Project')).toBe('Project')
  })

  it('disambiguates duplicate identifiers', () => {
    expect(
      problemLabel(
        issue({ artifactId: 'G-001', ruleId: 'duplicate-id' }),
        artifacts,
        'Project'
      )
    ).toBe('G-001 · Book available')
  })
})
