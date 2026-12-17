import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  agentsForRole,
  effectiveActionIds,
  effectivePerceptionIds,
  inheritedActionIds,
  inheritedPerceptionIds,
  parseProject,
  rolesForAgent,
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

describe('agent-role inheritance', () => {
  it('resolves roles and their distribution across agents', () => {
    const project = sampleProject()
    const agent = project.architecture.agents.find((item) => item.id === 'AG-001')
    expect(agent).toBeDefined()

    expect(rolesForAgent(project, agent!).map((role) => role.id)).toEqual(['R-001'])
    expect(agentsForRole(project, 'R-001').map((item) => item.id)).toEqual([
      'AG-001',
      'AG-003'
    ])
  })

  it('unions direct and inherited interfaces without duplicates', () => {
    const project = sampleProject()
    const agent = project.architecture.agents.find((item) => item.id === 'AG-001')
    expect(agent).toBeDefined()

    const inheritedPerceptions = inheritedPerceptionIds(project, agent!)
    expect(inheritedPerceptions).toEqual([
      'PER-001',
      'PER-002',
      'PER-004',
      'PER-005'
    ])

    const effectivePerceptions = effectivePerceptionIds(project, agent!)
    expect(effectivePerceptions).toEqual([
      'PER-001',
      'PER-002',
      'PER-004',
      'PER-005'
    ])
    expect(new Set(effectivePerceptions).size).toBe(effectivePerceptions.length)

    expect(inheritedActionIds(project, agent!)).toEqual(['ACT-001', 'ACT-003'])
    expect(effectiveActionIds(project, agent!)).toEqual(['ACT-001', 'ACT-003'])
  })

  it('ignores missing roles when deriving inherited interfaces', () => {
    const project = sampleProject()
    const agent = project.architecture.agents[0]
    expect(agent).toBeDefined()

    const modified = { ...agent!, roleIds: ['R-999'] }
    expect(inheritedPerceptionIds(project, modified)).toEqual([])
    expect(effectivePerceptionIds(project, modified)).toEqual(agent!.perceptionIds)
  })
})
