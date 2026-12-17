import { collectArtifacts } from './artifacts'
import { makeId } from './ids'
import type { Project, UseCaseScenario } from './schema'

export interface ScenarioTreeNode {
  scenario: UseCaseScenario
  children: ScenarioTreeNode[]
}

/**
 * Builds a forest from parent links. Orphans and cycles are treated as roots,
 * and every scenario appears exactly once.
 */
export function buildScenarioForest(scenarios: UseCaseScenario[]): ScenarioTreeNode[] {
  const ids = new Set(scenarios.map((scenario) => scenario.id))
  const children = new Map<string, UseCaseScenario[]>()
  const roots: UseCaseScenario[] = []

  for (const scenario of scenarios) {
    if (
      scenario.parentId &&
      scenario.parentId !== scenario.id &&
      ids.has(scenario.parentId)
    ) {
      const list = children.get(scenario.parentId) ?? []
      list.push(scenario)
      children.set(scenario.parentId, list)
    } else {
      roots.push(scenario)
    }
  }

  const visited = new Set<string>()
  const build = (scenario: UseCaseScenario): ScenarioTreeNode => {
    visited.add(scenario.id)
    const childrenNodes = (children.get(scenario.id) ?? [])
      .filter((child) => !visited.has(child.id))
      .map(build)
    return { scenario, children: childrenNodes }
  }

  const forest = roots.map(build)
  for (const scenario of scenarios) {
    if (!visited.has(scenario.id)) forest.push(build(scenario))
  }
  return forest
}

export function scenarioForest(project: Project): ScenarioTreeNode[] {
  return buildScenarioForest(project.specification.scenarios)
}

export function flattenScenarioForest(
  forest: ScenarioTreeNode[]
): Array<{ scenario: UseCaseScenario; depth: number }> {
  const result: Array<{ scenario: UseCaseScenario; depth: number }> = []
  const walk = (node: ScenarioTreeNode, depth: number): void => {
    result.push({ scenario: node.scenario, depth })
    node.children.forEach((child) => walk(child, depth + 1))
  }
  forest.forEach((node) => walk(node, 0))
  return result
}

export function scenarioDescendants(
  scenarios: UseCaseScenario[],
  scenarioId: string
): Set<string> {
  const descendants = new Set<string>([scenarioId])
  let changed = true
  while (changed) {
    changed = false
    for (const scenario of scenarios) {
      if (
        scenario.parentId &&
        descendants.has(scenario.parentId) &&
        !descendants.has(scenario.id)
      ) {
        descendants.add(scenario.id)
        changed = true
      }
    }
  }
  return descendants
}

/** Returns ancestors from root to immediate parent. */
export function scenarioAncestors(
  scenarios: UseCaseScenario[],
  scenarioId: string
): UseCaseScenario[] {
  const ancestors: UseCaseScenario[] = []
  const seen = new Set<string>([scenarioId])
  let parentId = scenarios.find((scenario) => scenario.id === scenarioId)?.parentId ?? null

  while (parentId && !seen.has(parentId)) {
    const parent = scenarios.find((scenario) => scenario.id === parentId)
    if (!parent) break
    ancestors.push(parent)
    seen.add(parentId)
    parentId = parent.parentId
  }

  return ancestors.reverse()
}

export function createSubScenario(
  project: Project,
  parentScenarioId: string
): { project: Project; id: string } {
  const parent = project.specification.scenarios.find(
    (scenario) => scenario.id === parentScenarioId
  )
  if (!parent) throw new Error(`Unknown scenario: ${parentScenarioId}`)

  const id = makeId(
    'scenario',
    collectArtifacts(project).map((artifact) => artifact.id)
  )
  const scenario: UseCaseScenario = {
    id,
    name: 'New sub-scenario',
    description: '',
    parentId: parent.id,
    goalId: parent.goalId,
    relatedGoalIds: [],
    actorIds: [...parent.actorIds],
    perceptionIds: [],
    actionIds: [],
    inputDataIds: [],
    outputDataIds: [],
    agentTypeIds: [],
    agentIds: [],
    legacyPercepts: [],
    legacyActions: [],
    normalPath: [],
    alternatePaths: [],
    executionSteps: []
  }

  return {
    id,
    project: {
      ...project,
      specification: {
        ...project.specification,
        scenarios: [...project.specification.scenarios, scenario]
      }
    }
  }
}
