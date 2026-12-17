import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  buildScenarioForest,
  createSubScenario,
  flattenScenarioForest,
  parseProject,
  removeArtifact,
  scenarioAncestors,
  scenarioDescendants,
  validateProject,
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

describe('scenario hierarchy', () => {
  it('creates a sub-scenario inheriting goal and actors', () => {
    const project = sampleProject()
    const parent = project.specification.scenarios.find((item) => item.id === 'UC-001')
    expect(parent).toBeDefined()

    const created = createSubScenario(project, 'UC-001')
    const child = created.project.specification.scenarios.find(
      (item) => item.id === created.id
    )

    expect(created.id).toMatch(/^UC-\d{3}$/)
    expect(child?.parentId).toBe('UC-001')
    expect(child?.goalId).toBe(parent?.goalId)
    expect(child?.actorIds).toEqual(parent?.actorIds)
    expect(child?.normalPath).toEqual([])
    expect(validateProject(created.project)).toEqual([])
  })

  it('computes descendants and ancestors', () => {
    const project = sampleProject()
    const created = createSubScenario(project, 'UC-004')
    const scenarios = created.project.specification.scenarios

    expect(scenarioDescendants(scenarios, 'UC-001').has('UC-004')).toBe(true)
    expect(scenarioDescendants(scenarios, 'UC-001').has(created.id)).toBe(true)
    expect(scenarioDescendants(scenarios, 'UC-004').has('UC-001')).toBe(false)
    expect(scenarioAncestors(scenarios, created.id).map((item) => item.id)).toEqual([
      'UC-001',
      'UC-004'
    ])
  })

  it('builds a forest that includes every scenario once, even with cycles', () => {
    const project = sampleProject()
    const scenarios = project.specification.scenarios.map((scenario) =>
      scenario.id === 'UC-004' ? { ...scenario, parentId: 'UC-005' } : scenario
    )
    const withCycle = scenarios.map((scenario) =>
      scenario.id === 'UC-005' ? { ...scenario, parentId: 'UC-004' } : scenario
    )

    const flat = flattenScenarioForest(buildScenarioForest(withCycle))
    expect(flat.length).toBe(withCycle.length)
    expect(new Set(flat.map((item) => item.scenario.id)).size).toBe(withCycle.length)
  })

  it('re-attaches children when a parent scenario is removed', () => {
    const project = sampleProject()
    const created = createSubScenario(project, 'UC-004')

    const cleaned = removeArtifact(created.project, 'scenario', 'UC-004')
    expect(
      cleaned.specification.scenarios.find((item) => item.id === created.id)?.parentId
    ).toBe('UC-001')
  })
})
