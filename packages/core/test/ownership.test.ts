import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  agentsForPlan,
  capabilitiesForAgent,
  capabilityForPlan,
  parseProject,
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

describe('capability ownership', () => {
  it('derives plan owners through the capability', () => {
    const project = sampleProject()
    const plan = project.detailedDesign.plans.find((item) => item.id === 'PL-001')
    expect(plan).toBeDefined()

    expect(capabilityForPlan(project, plan!)?.id).toBe('C-001')
    expect(agentsForPlan(project, plan!).map((agent) => agent.id)).toEqual(['AG-001'])
  })

  it('lists capabilities assigned to an agent', () => {
    const project = sampleProject()
    expect(capabilitiesForAgent(project, 'AG-001').map((item) => item.id)).toContain(
      'C-001'
    )
  })

  it('returns no owners when the plan has no capability', () => {
    const project = sampleProject()
    const plan = project.detailedDesign.plans[0]
    expect(plan).toBeDefined()

    expect(agentsForPlan(project, { ...plan!, capabilityId: null })).toEqual([])
  })
})
