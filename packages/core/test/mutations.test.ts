import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  collectArtifacts,
  createEmptyProject,
  createSpecificationArtifact,
  parseProject,
  removeArtifact,
  removeSpecificationArtifact,
  updateSpecificationArtifact,
  validateProject,
  type Project,
  type SpecificationKind
} from '../src'

const samplePath = fileURLToPath(
  new URL('../../../samples/example-mas.pdproj', import.meta.url)
)

function sampleProject(): Project {
  const result = parseProject(readFileSync(samplePath, 'utf8'))
  if (!result.success) throw new Error('The sample project should be valid')
  return result.project
}

const KINDS: SpecificationKind[] = [
  'goal',
  'scenario',
  'role',
  'actor',
  'perception',
  'action',
  'data'
]

describe('specification mutations', () => {
  it('creates every artifact kind with a unique id and a valid project', () => {
    let project = createEmptyProject('Mutations')
    const ids = new Set<string>()

    for (const kind of KINDS) {
      const result = createSpecificationArtifact(project, kind)
      project = result.project
      expect(ids.has(result.id)).toBe(false)
      ids.add(result.id)
      expect(collectArtifacts(project).some((artifact) => artifact.id === result.id)).toBe(
        true
      )
    }

    expect(ids.size).toBe(KINDS.length)
    expect(validateProject(project)).toEqual([])
  })

  it('creates a linked goal when a root scenario is created', () => {
    const created = createSpecificationArtifact(createEmptyProject('Scenarios'), 'scenario')
    const goal = created.project.specification.goals[0]
    const scenario = created.project.specification.scenarios.find(
      (item) => item.id === created.id
    )

    expect(created.project.specification.goals).toHaveLength(1)
    expect(goal?.name).toBe('New goal')
    expect(scenario?.goalId).toBe(goal?.id)
    expect(validateProject(created.project)).toEqual([])
  })

  it('updates an artifact without mutating the original project', () => {
    const created = createSpecificationArtifact(createEmptyProject(), 'goal')
    const updated = updateSpecificationArtifact(created.project, 'goal', created.id, {
      name: 'Authenticate member'
    })

    expect(updated.specification.goals[0]?.name).toBe('Authenticate member')
    expect(created.project.specification.goals[0]?.name).toBe('New goal')
  })

  it('clears perception and action references when they are removed', () => {
    const withoutPerception = removeArtifact(sampleProject(), 'perception', 'PER-001')
    expect(
      withoutPerception.specification.perceptions.some((item) => item.id === 'PER-001')
    ).toBe(false)
    expect(
      withoutPerception.specification.scenarios.find((item) => item.id === 'UC-001')
        ?.perceptionIds
    ).not.toContain('PER-001')
    expect(
      withoutPerception.architecture.agents.find((item) => item.id === 'AG-001')
        ?.perceptionIds
    ).not.toContain('PER-001')
    expect(
      withoutPerception.detailedDesign.plans.find((item) => item.id === 'PL-001')
        ?.perceptionIds
    ).not.toContain('PER-001')

    const withoutAction = removeArtifact(sampleProject(), 'action', 'ACT-001')
    expect(
      withoutAction.specification.scenarios.find((item) => item.id === 'UC-001')?.actionIds
    ).not.toContain('ACT-001')
    expect(
      withoutAction.architecture.agents.find((item) => item.id === 'AG-001')?.actionIds
    ).not.toContain('ACT-001')
    expect(
      withoutAction.detailedDesign.plans.find((item) => item.id === 'PL-001')?.actionIds
    ).not.toContain('ACT-001')
    expect(
      withoutAction.specification.scenarios
        .find((item) => item.id === 'UC-001')
        ?.executionSteps.some((step) => step.artifactId === 'ACT-001')
    ).toBe(false)
  })

  it('clears perception generators when an actor is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'actor', 'AR-001')
    expect(cleaned.specification.actors.some((item) => item.id === 'AR-001')).toBe(false)
    expect(
      cleaned.specification.perceptions
        .filter((item) => ['PER-001', 'PER-002'].includes(item.id))
        .every((item) => item.actorId === null)
    ).toBe(true)
    expect(
      cleaned.specification.actions
        .filter((item) => ['ACT-001', 'ACT-003'].includes(item.id))
        .every((item) => item.actorId === null)
    ).toBe(true)
  })

  it('prunes saved diagram positions when an artifact is removed', () => {
    const project = sampleProject()
    expect(project.layout.goalDiagram['G-001']).toBeDefined()
    const withRoleLayout: Project = {
      ...project,
      layout: {
        ...project.layout,
        roleDiagram: { 'G-001': { x: 10, y: 20 } },
        acquaintanceDiagram: { 'G-001': { x: 30, y: 40 } }
      }
    }

    const cleaned = removeArtifact(withRoleLayout, 'goal', 'G-001')
    expect(cleaned.layout.goalDiagram['G-001']).toBeUndefined()
    expect(cleaned.layout.roleDiagram['G-001']).toBeUndefined()
    expect(cleaned.layout.acquaintanceDiagram['G-001']).toBeUndefined()
  })

  it('detaches child goals when their parent is removed', () => {
    const parent = createSpecificationArtifact(createEmptyProject(), 'goal')
    const child = createSpecificationArtifact(parent.project, 'goal')
    const linked = updateSpecificationArtifact(child.project, 'goal', child.id, {
      parentId: parent.id
    })

    const removed = removeSpecificationArtifact(linked, 'goal', parent.id)
    expect(removed.specification.goals.find((goal) => goal.id === child.id)?.parentId).toBe(
      null
    )
  })

  it('does not rewrite free text that happens to contain an id', () => {
    const withText = updateSpecificationArtifact(sampleProject(), 'goal', 'G-001', {
      description: 'This goal depends on PER-001.'
    })

    const removed = removeSpecificationArtifact(withText, 'perception', 'PER-001')
    expect(
      removed.specification.goals.find((goal) => goal.id === 'G-001')?.description
    ).toBe('This goal depends on PER-001.')
  })
})
