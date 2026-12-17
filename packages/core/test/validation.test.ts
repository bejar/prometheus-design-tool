import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  createEmptyProject,
  createSpecificationArtifact,
  parseProject,
  summarizeIssues,
  updateSpecificationArtifact,
  validateDesign,
  type Goal,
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

function updateGoal(project: Project, id: string, patch: Partial<Goal>): Project {
  return {
    ...project,
    specification: {
      ...project.specification,
      goals: project.specification.goals.map((goal) =>
        goal.id === id ? { ...goal, ...patch } : goal
      )
    }
  }
}

describe('design validation', () => {
  it('accepts the sample project without errors', () => {
    const issues = validateDesign(sampleProject())
    expect(issues.filter((issue) => issue.severity === 'error')).toEqual([])
    expect(
      issues.some(
        (issue) => issue.ruleId === 'belief-read-not-written' && issue.artifactId === 'B-003'
      )
    ).toBe(true)
    expect(
      issues.some(
        (issue) =>
          issue.ruleId === 'perception-unused' ||
          issue.ruleId === 'action-unused' ||
          issue.ruleId === 'legacy-interface-text' ||
          issue.ruleId === 'layout-unknown-goal' ||
          issue.ruleId === 'layout-unknown-artifact'
      )
    ).toBe(false)
  })

  it('warns about saved layout positions for unknown goals', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      layout: {
        ...project.layout,
        goalDiagram: {
          ...project.layout.goalDiagram,
          'G-999': { x: 0, y: 0 }
        }
      }
    }

    expect(
      validateDesign(modified).some((issue) => issue.ruleId === 'layout-unknown-goal')
    ).toBe(true)
  })

  it('warns about saved role layout positions for unknown artifacts', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      layout: {
        ...project.layout,
        roleDiagram: {
          ...project.layout.roleDiagram,
          'X-999': { x: 0, y: 0 }
        }
      }
    }

    expect(
      validateDesign(modified).some((issue) => issue.ruleId === 'layout-unknown-artifact')
    ).toBe(true)
  })

  it('accepts an empty project', () => {
    expect(validateDesign(createEmptyProject('Empty'))).toEqual([])
  })

  it('reports dangling references', () => {
    const project = sampleProject()
    const broken: Project = {
      ...project,
      specification: {
        ...project.specification,
        perceptions: project.specification.perceptions.filter(
          (item) => item.id !== 'PER-001'
        )
      }
    }

    const issues = validateDesign(broken)
    const dangling = issues.filter(
      (issue) => issue.ruleId === 'unknown-reference' && issue.message.includes('PER-001')
    )
    expect(dangling.length).toBeGreaterThan(1)
    expect(dangling.some((issue) => issue.artifactId === 'UC-001')).toBe(true)
    expect(dangling.some((issue) => issue.artifactId === 'AG-001')).toBe(true)
  })

  it('only warns about leaf goals without scenarios', () => {
    const base = createEmptyProject('Goals')
    const parent = createSpecificationArtifact(base, 'goal')
    const child = createSpecificationArtifact(parent.project, 'goal')
    const linked = updateSpecificationArtifact(child.project, 'goal', child.id, {
      parentId: parent.id
    })

    expect(
      validateDesign(linked).some(
        (issue) =>
          issue.ruleId === 'goal-without-scenario' && issue.artifactId === parent.id
      )
    ).toBe(false)

    const leaf = createSpecificationArtifact(createEmptyProject('Leaf'), 'goal')
    expect(
      validateDesign(leaf.project).some(
        (issue) =>
          issue.ruleId === 'goal-without-scenario' && issue.artifactId === leaf.id
      )
    ).toBe(true)
  })

  it('reports duplicate identifiers', () => {
    const project = sampleProject()
    const first = project.specification.goals[0] as Goal
    const duplicated: Project = {
      ...project,
      specification: {
        ...project.specification,
        goals: [...project.specification.goals, { ...first, name: 'Duplicate goal' }]
      }
    }

    expect(
      validateDesign(duplicated).some((issue) => issue.ruleId === 'duplicate-id')
    ).toBe(true)
  })

  it('reports goal hierarchy cycles', () => {
    const project = updateGoal(sampleProject(), 'G-001', { parentId: 'G-004' })
    expect(
      validateDesign(project).some((issue) => issue.ruleId === 'goal-hierarchy-cycle')
    ).toBe(true)
  })

  it('reports incomplete plans and beliefs', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      detailedDesign: {
        ...project.detailedDesign,
        plans: project.detailedDesign.plans.map((plan) =>
          plan.id === 'PL-001' ? { ...plan, triggerEventId: null } : plan
        ),
        beliefs: project.detailedDesign.beliefs.map((belief) =>
          belief.id === 'B-001' ? { ...belief, writtenByPlanIds: [] } : belief
        )
      }
    }

    const issues = validateDesign(modified)
    expect(issues.some((issue) => issue.ruleId === 'plan-without-trigger')).toBe(true)
    expect(issues.some((issue) => issue.ruleId === 'belief-read-not-written')).toBe(true)
  })

  it('reports messages without endpoints', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      architecture: {
        ...project.architecture,
        protocols: project.architecture.protocols.map((protocol) => ({
          ...protocol,
          messages: protocol.messages.map((message) =>
            message.id === 'M-001' ? { ...message, receiverAgentId: null } : message
          )
        }))
      }
    }

    expect(
      validateDesign(modified).some(
        (issue) => issue.ruleId === 'message-without-endpoints'
      )
    ).toBe(true)
  })

  it('reports agents that are not assigned to a scenario', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      specification: {
        ...project.specification,
        scenarios: project.specification.scenarios.map((scenario) => ({
          ...scenario,
          agentIds: scenario.agentIds.filter((id) => id !== 'AG-001')
        }))
      }
    }

    expect(
      validateDesign(modified).some(
        (issue) =>
          issue.ruleId === 'agent-without-scenario' && issue.artifactId === 'AG-001'
      )
    ).toBe(true)
  })

  it('warns about legacy interface text preserved by migration', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      specification: {
        ...project.specification,
        scenarios: project.specification.scenarios.map((scenario) =>
          scenario.id === 'UC-001'
            ? { ...scenario, legacyPercepts: ['Book barcode'] }
            : scenario
        )
      }
    }

    expect(
      validateDesign(modified).some(
        (issue) => issue.ruleId === 'legacy-interface-text' && issue.artifactId === 'UC-001'
      )
    ).toBe(true)
  })

  it('reports unknown perception references and unused perceptions', () => {
    const project = sampleProject()
    const first = project.specification.perceptions[0]
    expect(first).toBeDefined()

    const modified: Project = {
      ...project,
      specification: {
        ...project.specification,
        scenarios: project.specification.scenarios.map((scenario) =>
          scenario.id === 'UC-001'
            ? { ...scenario, perceptionIds: [...scenario.perceptionIds, 'PER-999'] }
            : scenario
        ),
        perceptions: [
          ...project.specification.perceptions,
          { ...first!, id: 'PER-006', name: 'Unused perception' }
        ]
      }
    }

    const issues = validateDesign(modified)
    expect(
      issues.some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('PER-999')
      )
    ).toBe(true)
    expect(
      issues.some(
        (issue) => issue.ruleId === 'perception-unused' && issue.artifactId === 'PER-006'
      )
    ).toBe(true)
  })

  it('reports execution step problems', () => {
    const project = sampleProject()

    const unknown: Project = {
      ...project,
      specification: {
        ...project.specification,
        scenarios: project.specification.scenarios.map((scenario) =>
          scenario.id === 'UC-001'
            ? {
                ...scenario,
                executionSteps: [
                  ...scenario.executionSteps,
                  { kind: 'action' as const, artifactId: 'ACT-999' }
                ]
              }
            : scenario
        )
      }
    }
    expect(
      validateDesign(unknown).some(
        (issue) => issue.ruleId === 'execution-step-unknown-artifact'
      )
    ).toBe(true)

    const notLinked: Project = {
      ...project,
      specification: {
        ...project.specification,
        scenarios: project.specification.scenarios.map((scenario) =>
          scenario.id === 'UC-001'
            ? {
                ...scenario,
                actionIds: scenario.actionIds.filter((id) => id !== 'ACT-001')
              }
            : scenario
        )
      }
    }
    expect(
      validateDesign(notLinked).some(
        (issue) => issue.ruleId === 'execution-step-not-in-scenario'
      )
    ).toBe(true)
  })

  it('reports actor reference and usage problems', () => {
    const project = sampleProject()

    const unknown: Project = {
      ...project,
      specification: {
        ...project.specification,
        scenarios: project.specification.scenarios.map((scenario, index) =>
          index === 0 ? { ...scenario, actorIds: ['AR-999'] } : scenario
        )
      }
    }
    expect(
      validateDesign(unknown).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('AR-999')
      )
    ).toBe(true)

    const first = project.specification.actors[0]
    expect(first).toBeDefined()
    const unused: Project = {
      ...project,
      specification: {
        ...project.specification,
        actors: [
          ...project.specification.actors,
          { ...first!, id: 'AR-999', name: 'Unused actor' }
        ]
      }
    }
    expect(
      validateDesign(unused).some(
        (issue) => issue.ruleId === 'actor-unused' && issue.artifactId === 'AR-999'
      )
    ).toBe(true)

    const badPerception: Project = {
      ...project,
      specification: {
        ...project.specification,
        perceptions: project.specification.perceptions.map((perception, index) =>
          index === 0 ? { ...perception, actorId: 'AR-999' } : perception
        )
      }
    }
    expect(
      validateDesign(badPerception).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('AR-999')
      )
    ).toBe(true)

    const badAction: Project = {
      ...project,
      specification: {
        ...project.specification,
        actions: project.specification.actions.map((action, index) =>
          index === 0 ? { ...action, actorId: 'AR-999' } : action
        )
      }
    }
    expect(
      validateDesign(badAction).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('AR-999')
      )
    ).toBe(true)

    const noActionActor: Project = {
      ...project,
      specification: {
        ...project.specification,
        actions: project.specification.actions.map((action) => ({
          ...action,
          actorId: null
        }))
      }
    }
    expect(
      validateDesign(noActionActor).some(
        (issue) =>
          issue.ruleId === 'action-without-actor' && issue.severity === 'error'
      )
    ).toBe(true)
  })

  it('reports scenario hierarchy problems', () => {
    const project = sampleProject()

    const cycle: Project = {
      ...project,
      specification: {
        ...project.specification,
        scenarios: project.specification.scenarios.map((scenario) =>
          scenario.id === 'UC-001' ? { ...scenario, parentId: 'UC-004' } : scenario
        )
      }
    }
    expect(
      validateDesign(cycle).some((issue) => issue.ruleId === 'scenario-hierarchy-cycle')
    ).toBe(true)

    const mismatch: Project = {
      ...project,
      specification: {
        ...project.specification,
        scenarios: project.specification.scenarios.map((scenario) =>
          scenario.id === 'UC-004' ? { ...scenario, goalId: 'G-002' } : scenario
        )
      }
    }
    expect(
      validateDesign(mismatch).some((issue) => issue.ruleId === 'scenario-goal-mismatch')
    ).toBe(true)

    const unknown: Project = {
      ...project,
      specification: {
        ...project.specification,
        scenarios: project.specification.scenarios.map((scenario) =>
          scenario.id === 'UC-001' ? { ...scenario, parentId: 'UC-999' } : scenario
        )
      }
    }
    expect(
      validateDesign(unknown).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('UC-999')
      )
    ).toBe(true)
  })

  it('reports data source problems', () => {
    const project = sampleProject()

    const badData: Project = {
      ...project,
      architecture: {
        ...project.architecture,
        dataSources: project.architecture.dataSources.map((source, index) =>
          index === 0 ? { ...source, dataIds: ['D-999'] } : source
        )
      }
    }
    expect(
      validateDesign(badData).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('D-999')
      )
    ).toBe(true)

    const unused: Project = {
      ...project,
      specification: {
        ...project.specification,
        roles: project.specification.roles.map((role) => ({
          ...role,
          dataSourceIds: role.dataSourceIds.filter((id) => id !== 'DS-001')
        }))
      }
    }
    expect(
      validateDesign(unused).some(
        (issue) => issue.ruleId === 'data-source-unused' && issue.artifactId === 'DS-001'
      )
    ).toBe(true)

    const empty: Project = {
      ...project,
      architecture: {
        ...project.architecture,
        dataSources: project.architecture.dataSources.map((source, index) =>
          index === 0 ? { ...source, dataIds: [] } : source
        )
      }
    }
    expect(
      validateDesign(empty).some((issue) => issue.ruleId === 'data-source-without-data')
    ).toBe(true)

    const badRole: Project = {
      ...project,
      specification: {
        ...project.specification,
        roles: project.specification.roles.map((role, index) =>
          index === 0 ? { ...role, dataSourceIds: ['DS-999'] } : role
        )
      }
    }
    expect(
      validateDesign(badRole).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('DS-999')
      )
    ).toBe(true)
  })

  it('reports unknown plan action references', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      detailedDesign: {
        ...project.detailedDesign,
        plans: project.detailedDesign.plans.map((plan, index) =>
          index === 0 ? { ...plan, actionIds: ['ACT-999'] } : plan
        )
      }
    }

    expect(
      validateDesign(modified).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('ACT-999')
      )
    ).toBe(true)
  })

  it('reports unknown plan perception references', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      detailedDesign: {
        ...project.detailedDesign,
        plans: project.detailedDesign.plans.map((plan, index) =>
          index === 0 ? { ...plan, perceptionIds: ['PER-999'] } : plan
        )
      }
    }

    expect(
      validateDesign(modified).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('PER-999')
      )
    ).toBe(true)
  })

  it('reports plan message problems', () => {
    const project = sampleProject()

    const missing = {
      ...project,
      detailedDesign: {
        ...project.detailedDesign,
        planMessages: project.detailedDesign.planMessages.map((message, index) =>
          index === 0
            ? { ...message, senderPlanId: null, receiverPlanId: null }
            : message
        )
      }
    }
    const missingIssues = validateDesign(missing)
    expect(
      missingIssues.some((issue) => issue.ruleId === 'plan-message-without-sender')
    ).toBe(true)
    expect(
      missingIssues.some((issue) => issue.ruleId === 'plan-message-without-receiver')
    ).toBe(true)

    const same = {
      ...project,
      detailedDesign: {
        ...project.detailedDesign,
        planMessages: project.detailedDesign.planMessages.map((message, index) =>
          index === 0
            ? { ...message, senderPlanId: 'PL-001', receiverPlanId: 'PL-001' }
            : message
        )
      }
    }
    expect(
      validateDesign(same).some((issue) => issue.ruleId === 'plan-message-same-plan')
    ).toBe(true)

    const unknownData = {
      ...project,
      detailedDesign: {
        ...project.detailedDesign,
        planMessages: project.detailedDesign.planMessages.map((message, index) =>
          index === 0 ? { ...message, dataIds: ['D-999'] } : message
        )
      }
    }
    expect(
      validateDesign(unknownData).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('D-999')
      )
    ).toBe(true)
  })

  it('reports capability ownership problems', () => {
    const project = sampleProject()

    const unknownAgent: Project = {
      ...project,
      detailedDesign: {
        ...project.detailedDesign,
        capabilities: project.detailedDesign.capabilities.map((capability, index) =>
          index === 0 ? { ...capability, agentIds: ['AG-999'] } : capability
        )
      }
    }
    expect(
      validateDesign(unknownAgent).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('AG-999')
      )
    ).toBe(true)

    const noAgent: Project = {
      ...project,
      detailedDesign: {
        ...project.detailedDesign,
        capabilities: project.detailedDesign.capabilities.map((capability) => ({
          ...capability,
          agentIds: []
        }))
      }
    }
    expect(
      validateDesign(noAgent).some((issue) => issue.ruleId === 'capability-without-agent')
    ).toBe(true)

    const noCapability: Project = {
      ...project,
      detailedDesign: {
        ...project.detailedDesign,
        plans: project.detailedDesign.plans.map((plan, index) =>
          index === 0 ? { ...plan, capabilityId: null } : plan
        )
      }
    }
    expect(
      validateDesign(noCapability).some(
        (issue) => issue.ruleId === 'plan-without-capability'
      )
    ).toBe(true)
  })

  it('reports agent role grouping problems', () => {
    const project = sampleProject()

    const unknown: Project = {
      ...project,
      architecture: {
        ...project.architecture,
        agents: project.architecture.agents.map((agent, index) =>
          index === 0 ? { ...agent, roleIds: ['R-999'] } : agent
        )
      }
    }
    expect(
      validateDesign(unknown).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('R-999')
      )
    ).toBe(true)

    const ungrouped: Project = {
      ...project,
      architecture: {
        ...project.architecture,
        agents: project.architecture.agents.map((agent) => ({
          ...agent,
          roleIds: []
        }))
      }
    }
    expect(
      validateDesign(ungrouped).some((issue) => issue.ruleId === 'agent-without-role')
    ).toBe(true)
  })

  it('reports unknown role associations', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      specification: {
        ...project.specification,
        roles: project.specification.roles.map((role, index) =>
          index === 0 ? { ...role, goalIds: [...role.goalIds, 'G-999'] } : role
        )
      }
    }

    expect(
      validateDesign(modified).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('G-999')
      )
    ).toBe(true)
  })

  it('reports unknown data references on perceptions', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      specification: {
        ...project.specification,
        perceptions: project.specification.perceptions.map((perception, index) =>
          index === 0 ? { ...perception, dataIds: ['D-999'] } : perception
        )
      }
    }

    expect(
      validateDesign(modified).some(
        (issue) =>
          issue.ruleId === 'unknown-reference' && issue.message.includes('D-999')
      )
    ).toBe(true)
  })

  it('summarizes issues by severity', () => {
    const summary = summarizeIssues([
      { severity: 'error', path: '', message: 'a' },
      { severity: 'warning', path: '', message: 'b' },
      { severity: 'warning', path: '', message: 'c' },
      { severity: 'info', path: '', message: 'd' }
    ])

    expect(summary).toEqual({ errors: 1, warnings: 2, infos: 1, total: 4 })
  })
})
