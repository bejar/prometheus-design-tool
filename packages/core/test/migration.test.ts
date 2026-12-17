import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { migrateV1ToV2, parseProject, serializeProject } from '../src'

const v1Path = fileURLToPath(
  new URL('./fixtures/example-v1.pdproj', import.meta.url)
)
const v6Path = fileURLToPath(
  new URL('./fixtures/example-v6.pdproj', import.meta.url)
)
const v7Path = fileURLToPath(
  new URL('./fixtures/example-v7.pdproj', import.meta.url)
)
const v8Path = fileURLToPath(
  new URL('./fixtures/example-v8.pdproj', import.meta.url)
)
const v9Path = fileURLToPath(
  new URL('./fixtures/example-v9.pdproj', import.meta.url)
)
const v10Path = fileURLToPath(
  new URL('./fixtures/example-v10.pdproj', import.meta.url)
)
const v11Path = fileURLToPath(
  new URL('./fixtures/example-v11.pdproj', import.meta.url)
)
const v12Path = fileURLToPath(
  new URL('./fixtures/example-v12.pdproj', import.meta.url)
)
const v13Path = fileURLToPath(
  new URL('./fixtures/example-v13.pdproj', import.meta.url)
)
const v14Path = fileURLToPath(
  new URL('./fixtures/example-v14.pdproj', import.meta.url)
)
const v15Path = fileURLToPath(
  new URL('./fixtures/example-v15.pdproj', import.meta.url)
)
const v16Path = fileURLToPath(
  new URL('./fixtures/example-v16.pdproj', import.meta.url)
)
const v17Path = fileURLToPath(
  new URL('./fixtures/example-v17.pdproj', import.meta.url)
)
const v18Path = fileURLToPath(
  new URL('./fixtures/example-v18.pdproj', import.meta.url)
)
const v19Path = fileURLToPath(
  new URL('./fixtures/example-v19.pdproj', import.meta.url)
)

describe('project migrations', () => {
  it('converts v1 descriptors and preserves scenario text', () => {
    const result = parseProject(readFileSync(v1Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(1)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.layout.goalDiagram).toEqual({})
    expect(result.project.layout.roleDiagram).toEqual({})
    expect(result.project.specification.perceptions).toHaveLength(1)
    expect(result.project.specification.actions).toHaveLength(3)
    expect('interfaces' in result.project.specification).toBe(false)

    const perception = result.project.specification.perceptions[0]
    expect(perception?.externalSystem).toBe('Librarian workstation')
    expect(perception?.dataIds).toEqual(['D-001'])

    const scenario = result.project.specification.scenarios.find(
      (item) => item.id === 'UC-001'
    )
    expect(scenario?.legacyPercepts).toEqual(['Book barcode', 'Member card'])
    expect(scenario?.legacyActions).toEqual(['Confirm loan'])
    expect(scenario?.perceptionIds).toEqual([])

    const agent = result.project.architecture.agents.find((item) => item.id === 'AG-001')
    expect(agent?.legacyPercepts).toEqual(['Borrow request'])
    expect(agent?.perceptionIds).toEqual([])

    const role = result.project.specification.roles.find((item) => item.id === 'R-001')
    expect(role?.goalIds).toEqual(['G-001', 'G-003'])
    expect(role?.perceptionIds).toEqual([])
    expect(role?.actionIds).toEqual([])
  })

  it('derives role associations when migrating v2 to v3', () => {
    const v1 = JSON.parse(readFileSync(v1Path, 'utf8')) as unknown
    const v2 = migrateV1ToV2(v1)
    if (!v2.success) throw new Error('The v1 fixture should migrate to v2')

    const raw = v2.project as {
      specification: {
        scenarios: Array<{ id: string; perceptionIds: string[]; actionIds: string[] }>
      }
    }
    raw.specification.scenarios = raw.specification.scenarios.map((scenario) =>
      scenario.id === 'UC-001'
        ? { ...scenario, perceptionIds: ['PER-001'], actionIds: ['ACT-001'] }
        : scenario
    )

    const result = parseProject(JSON.stringify(raw))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(2)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.layout.goalDiagram).toEqual({})
    expect(result.project.layout.roleDiagram).toEqual({})

    const role = result.project.specification.roles.find((item) => item.id === 'R-001')
    expect(role?.goalIds).toEqual(['G-001', 'G-003'])
    expect(role?.perceptionIds).toEqual(['PER-001'])
    expect(role?.actionIds).toEqual(['ACT-001'])
  })

  it('adds empty diagram layouts when migrating v3', () => {
    const raw = JSON.parse(
      readFileSync(
        fileURLToPath(new URL('../../../samples/example-mas.pdproj', import.meta.url)),
        'utf8'
      )
    ) as Record<string, unknown>
    delete raw.layout
    raw.schemaVersion = 3

    const result = parseProject(JSON.stringify(raw))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(3)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.layout.goalDiagram).toEqual({})
    expect(result.project.layout.roleDiagram).toEqual({})
  })

  it('adds an empty role layout when migrating v4 to v5', () => {
    const raw = JSON.parse(
      readFileSync(
        fileURLToPath(new URL('../../../samples/example-mas.pdproj', import.meta.url)),
        'utf8'
      )
    ) as {
      schemaVersion: number
      layout: { goalDiagram: Record<string, unknown>; roleDiagram?: unknown }
    }
    delete raw.layout.roleDiagram
    raw.schemaVersion = 4

    const result = parseProject(JSON.stringify(raw))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(4)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.layout.goalDiagram['G-001']).toBeDefined()
    expect(result.project.layout.roleDiagram).toEqual({})
  })

  it('keeps existing scenarios top-level when migrating v5 to v6', () => {
    const raw = JSON.parse(
      readFileSync(
        fileURLToPath(new URL('../../../samples/example-mas.pdproj', import.meta.url)),
        'utf8'
      )
    ) as {
      schemaVersion: number
      specification: { scenarios: Array<Record<string, unknown>> }
    }

    for (const scenario of raw.specification.scenarios) delete scenario.parentId
    raw.schemaVersion = 5

    const result = parseProject(JSON.stringify(raw))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(5)
    expect(result.project.schemaVersion).toBe(20)
    expect(
      result.project.specification.scenarios.every((scenario) => scenario.parentId === null)
    ).toBe(true)
  })

  it('merges functionalities into scenarios when migrating v6 to v7', () => {
    const result = parseProject(readFileSync(v6Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(6)
    expect(result.project.schemaVersion).toBe(20)
    expect('functionalities' in result.project.specification).toBe(false)

    const scenario = result.project.specification.scenarios.find(
      (item) => item.id === 'UC-001'
    )
    expect(scenario?.inputDataIds).toEqual(['D-001', 'D-003'])
    expect(scenario?.outputDataIds).toEqual(['D-002'])
    expect(scenario?.agentTypeIds).toEqual(['AT-001'])
    expect(scenario?.agentIds).toEqual(['AG-001'])

    const plan = result.project.detailedDesign.plans.find((item) => item.id === 'PL-001')
    expect(plan?.scenarioIds).toEqual(['UC-001'])

    const goal = result.project.specification.goals.find((item) => item.id === 'G-001')
    expect(goal && 'functionalityIds' in goal).toBe(false)
    const agent = result.project.architecture.agents.find((item) => item.id === 'AG-001')
    expect(agent && 'functionalityIds' in agent).toBe(false)
    const capability = result.project.detailedDesign.capabilities.find(
      (item) => item.id === 'C-001'
    )
    expect(capability && 'functionalityIds' in capability).toBe(false)
  })

  it('adds data sources and coupling layout when migrating v7 to v8', () => {
    const result = parseProject(readFileSync(v7Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(7)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.architecture.dataSources).toEqual([])
    expect(
      result.project.specification.roles.every((role) => role.dataSourceIds.length === 0)
    ).toBe(true)
    expect(result.project.layout.dataCouplingDiagram).toEqual({})
    expect(result.project.layout.goalDiagram['G-001']).toBeDefined()
  })

  it('adds agent-role grouping when migrating v8 to v9', () => {
    const result = parseProject(readFileSync(v8Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(8)
    expect(result.project.schemaVersion).toBe(20)
    expect(
      result.project.architecture.agents.every((agent) => agent.roleIds.length === 0)
    ).toBe(true)
    expect(result.project.layout.agentRoleDiagram).toEqual({})
    expect(result.project.architecture.dataSources).toHaveLength(3)
  })

  it('adds the system overview layout when migrating v9 to v10', () => {
    const result = parseProject(readFileSync(v9Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(9)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.layout.systemOverviewDiagram).toEqual({})
    expect(result.project.layout.agentRoleDiagram).toEqual({})
    expect(result.project.architecture.agents[0]?.roleIds).toEqual(['R-001'])
  })

  it('adds the plan diagram layout when migrating v10 to v11', () => {
    const result = parseProject(readFileSync(v10Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(10)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.layout.planDiagram).toEqual({})
    expect(result.project.layout.systemOverviewDiagram).toEqual({})
  })

  it('moves plan ownership into capabilities when migrating v11 to v12', () => {
    const result = parseProject(readFileSync(v11Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(11)
    expect(result.project.schemaVersion).toBe(20)
    expect(
      result.project.detailedDesign.capabilities.every(
        (capability) => !('agentId' in capability)
      )
    ).toBe(true)
    expect(
      result.project.detailedDesign.capabilities.find(
        (capability) => capability.id === 'C-001'
      )?.agentIds
    ).toEqual(['AG-001'])
    expect(
      result.project.detailedDesign.plans.every((plan) => !('agentId' in plan))
    ).toBe(true)
  })

  it('creates a migrated capability for an orphan plan agent', () => {
    const raw = JSON.parse(readFileSync(v11Path, 'utf8')) as {
      detailedDesign: {
        plans: Array<{ id: string; capabilityId: string | null; agentId: string | null }>
      }
    }
    const plan = raw.detailedDesign.plans.find((item) => item.id === 'PL-001')
    expect(plan).toBeDefined()
    if (!plan) return
    plan.capabilityId = null
    plan.agentId = 'AG-002'

    const result = parseProject(JSON.stringify(raw))
    expect(result.success).toBe(true)
    if (!result.success) return

    const migratedPlan = result.project.detailedDesign.plans.find(
      (item) => item.id === 'PL-001'
    )
    expect(migratedPlan?.capabilityId).toBeDefined()
    const capability = result.project.detailedDesign.capabilities.find(
      (item) => item.id === migratedPlan?.capabilityId
    )
    expect(capability?.agentIds).toEqual(['AG-002'])
    expect(capability?.name).toContain('Migrated capability')
  })

  it('adds plan messages when migrating v12 to v13', () => {
    const result = parseProject(readFileSync(v12Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(12)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.detailedDesign.planMessages).toEqual([])
  })

  it('adds plan action lists when migrating v13 to v14', () => {
    const result = parseProject(readFileSync(v13Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(13)
    expect(result.project.schemaVersion).toBe(20)
    expect(
      result.project.detailedDesign.plans.every((plan) => plan.actionIds.length === 0)
    ).toBe(true)
  })

  it('adds plan perception lists when migrating v14 to v15', () => {
    const result = parseProject(readFileSync(v14Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(14)
    expect(result.project.schemaVersion).toBe(20)
    expect(
      result.project.detailedDesign.plans.every(
        (plan) => plan.perceptionIds.length === 0
      )
    ).toBe(true)
  })

  it('adds the acquaintance layout when migrating v15 to v16', () => {
    const result = parseProject(readFileSync(v15Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(15)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.layout.acquaintanceDiagram).toEqual({})
    expect(result.project.layout.planDiagram).toEqual({})
  })

  it('creates actors from legacy text when migrating v16 to v17', () => {
    const result = parseProject(readFileSync(v16Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(16)
    expect(result.project.schemaVersion).toBe(20)
    expect(
      result.project.specification.actors.slice(0, 2).map((actor) => actor.name)
    ).toEqual(['Borrower', 'Librarian'])

    const borrow = result.project.specification.scenarios.find(
      (scenario) => scenario.id === 'UC-001'
    )
    expect(borrow?.actorIds).toEqual(['AR-001'])
    expect(borrow && 'actors' in borrow).toBe(false)

    const catalogue = result.project.specification.scenarios.find(
      (scenario) => scenario.id === 'UC-002'
    )
    expect(catalogue?.actorIds).toEqual(['AR-002'])
  })

  it('adds perception actor references when migrating v17 to v18', () => {
    const result = parseProject(readFileSync(v17Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(17)
    expect(result.project.schemaVersion).toBe(20)
    expect(
      result.project.specification.perceptions.every(
        (perception) => perception.actorId === null
      )
    ).toBe(true)
  })

  it('assigns receiving actors when migrating v18 to v19', () => {
    const result = parseProject(readFileSync(v18Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(18)
    expect(result.project.schemaVersion).toBe(20)
    expect(result.project.specification.actors).toHaveLength(6)

    const actorIds = new Set(
      result.project.specification.actors.map((actor) => actor.id)
    )
    for (const action of result.project.specification.actions) {
      expect(action.actorId).not.toBeNull()
      expect(actorIds.has(action.actorId as string)).toBe(true)
    }
    expect(
      result.project.specification.actors.some((actor) => actor.name === 'Loan desk')
    ).toBe(true)
  })

  it('adds empty execution steps when migrating v19 to v20', () => {
    const result = parseProject(readFileSync(v19Path, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.migratedFrom).toBe(19)
    expect(result.project.schemaVersion).toBe(20)
    expect(
      result.project.specification.scenarios.every(
        (scenario) => scenario.executionSteps.length === 0
      )
    ).toBe(true)
  })

  it('does not migrate an already converted project again', () => {
    const first = parseProject(readFileSync(v1Path, 'utf8'))
    if (!first.success) throw new Error('The v1 fixture should migrate')

    const second = parseProject(serializeProject(first.project))
    expect(second.success).toBe(true)
    if (!second.success) return

    expect('migratedFrom' in second).toBe(false)
    expect(second.project).toEqual(first.project)
  })
})
