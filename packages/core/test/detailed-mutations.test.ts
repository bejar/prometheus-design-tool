import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  createArtifact,
  createEmptyProject,
  parseProject,
  removeArtifact,
  updateArtifact,
  validateProject,
  type DetailedKind,
  type Project
} from '../src'

const samplePath = fileURLToPath(
  new URL('../../../samples/example-mas.pdproj', import.meta.url)
)

function sampleProject(): Project {
  const result = parseProject(readFileSync(samplePath, 'utf8'))
  if (!result.success) throw new Error('The sample project should be valid')
  return result.project
}

const KINDS: DetailedKind[] = [
  'capability',
  'belief',
  'event',
  'plan',
  'planMessage'
]

describe('detailed design mutations', () => {
  it('creates every detailed artifact kind', () => {
    let project = createEmptyProject('Detailed')
    const ids = new Set<string>()

    for (const kind of KINDS) {
      const result = createArtifact(project, kind)
      project = result.project
      ids.add(result.id)
    }

    expect(ids.size).toBe(KINDS.length)
    expect(validateProject(project)).toEqual([])
  })

  it('updates plan fields', () => {
    const project = sampleProject()
    const updated = updateArtifact(project, 'plan', 'PL-001', {
      context: 'member.active == true',
      body: '// updated plan body'
    })

    const plan = updated.detailedDesign.plans.find((item) => item.id === 'PL-001')
    expect(plan?.context).toBe('member.active == true')
    expect(plan?.body).toBe('// updated plan body')
  })

  it('clears plan references when a plan is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'plan', 'PL-002')

    expect(cleaned.detailedDesign.plans.some((item) => item.id === 'PL-002')).toBe(false)
    expect(
      cleaned.detailedDesign.capabilities.find((item) => item.id === 'C-002')?.planIds
    ).not.toContain('PL-002')
    expect(
      cleaned.detailedDesign.beliefs.find((item) => item.id === 'B-001')?.writtenByPlanIds
    ).not.toContain('PL-002')
    expect(
      cleaned.detailedDesign.plans.find((item) => item.id === 'PL-001')?.invokedPlanIds
    ).not.toContain('PL-002')
    expect(validateProject(cleaned)).toEqual([])
  })

  it('clears event references when an event is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'event', 'E-001')

    expect(
      cleaned.detailedDesign.capabilities.find((item) => item.id === 'C-001')?.eventIds
    ).not.toContain('E-001')
    expect(
      cleaned.detailedDesign.plans.find((item) => item.id === 'PL-001')?.triggerEventId
    ).toBeNull()
  })

  it('clears capability references when a capability is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'capability', 'C-001')
    expect(
      cleaned.detailedDesign.plans.find((item) => item.id === 'PL-001')?.capabilityId
    ).toBeNull()
  })

  it('clears plan-message endpoints when a plan is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'plan', 'PL-001')

    expect(
      cleaned.detailedDesign.planMessages.find((item) => item.id === 'PM-001')
        ?.senderPlanId
    ).toBeNull()
    expect(
      cleaned.detailedDesign.planMessages.find((item) => item.id === 'PM-002')
        ?.receiverPlanId
    ).toBeNull()
  })

  it('clears belief references when a belief is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'belief', 'B-001')
    expect(cleaned.detailedDesign.beliefs.some((item) => item.id === 'B-001')).toBe(false)
    expect(
      cleaned.detailedDesign.capabilities.find((item) => item.id === 'C-002')?.beliefIds
    ).not.toContain('B-001')
  })
})
