import type { Project } from './schema'

export type Phase = 'specification' | 'architecture' | 'detailedDesign'

export type ArtifactKind =
  | 'goal'
  | 'scenario'
  | 'role'
  | 'actor'
  | 'perception'
  | 'action'
  | 'data'
  | 'agentType'
  | 'agent'
  | 'protocol'
  | 'dataSource'
  | 'message'
  | 'capability'
  | 'belief'
  | 'event'
  | 'plan'
  | 'planMessage'

export interface ArtifactRef {
  id: string
  name: string
  description: string
  kind: ArtifactKind
  phase: Phase
  /** The underlying artifact value, used by generic inspectors. */
  data: unknown
}

export const PHASES: Phase[] = ['specification', 'architecture', 'detailedDesign']

export const PHASE_LABELS: Record<Phase, string> = {
  specification: 'System Specification',
  architecture: 'Architectural Design',
  detailedDesign: 'Detailed Design'
}

export const PHASE_DESCRIPTIONS: Record<Phase, string> = {
  specification:
    'Capture goals, use case scenarios, roles, interfaces, functionalities and shared data.',
  architecture:
    'Group functionalities into agent types, describe agents, and design interaction protocols.',
  detailedDesign:
    'Design beliefs, events, plans and capabilities inside each agent.'
}

export const ARTIFACT_LABELS: Record<ArtifactKind, { singular: string; plural: string }> = {
  goal: { singular: 'Goal', plural: 'Goals' },
  scenario: { singular: 'Use case scenario', plural: 'Use case scenarios' },
  role: { singular: 'Role', plural: 'Roles' },
  actor: { singular: 'Actor', plural: 'Actors' },
  perception: { singular: 'Perception', plural: 'Perceptions' },
  action: { singular: 'Action', plural: 'Actions' },
  data: { singular: 'Data descriptor', plural: 'Data descriptors' },
  agentType: { singular: 'Agent type', plural: 'Agent types' },
  agent: { singular: 'Agent', plural: 'Agents' },
  protocol: { singular: 'Interaction protocol', plural: 'Interaction protocols' },
  dataSource: { singular: 'Data source', plural: 'Data sources' },
  message: { singular: 'Message', plural: 'Messages' },
  capability: { singular: 'Capability', plural: 'Capabilities' },
  belief: { singular: 'Belief', plural: 'Beliefs' },
  event: { singular: 'Event', plural: 'Events' },
  plan: { singular: 'Plan', plural: 'Plans' },
  planMessage: { singular: 'Plan message', plural: 'Plan messages' }
}

export function collectArtifacts(project: Project): ArtifactRef[] {
  const refs: ArtifactRef[] = []

  const add = (
    kind: ArtifactKind,
    phase: Phase,
    artifact: { id: string; name: string; description: string }
  ): void => {
    refs.push({
      id: artifact.id,
      name: artifact.name,
      description: artifact.description,
      kind,
      phase,
      data: artifact
    })
  }

  const { specification, architecture, detailedDesign } = project

  specification.goals.forEach((artifact) => add('goal', 'specification', artifact))
  specification.scenarios.forEach((artifact) => add('scenario', 'specification', artifact))
  specification.roles.forEach((artifact) => add('role', 'specification', artifact))
  specification.actors.forEach((artifact) => add('actor', 'specification', artifact))
  specification.perceptions.forEach((artifact) =>
    add('perception', 'specification', artifact)
  )
  specification.actions.forEach((artifact) => add('action', 'specification', artifact))
  specification.data.forEach((artifact) => add('data', 'specification', artifact))

  architecture.agentTypes.forEach((artifact) => add('agentType', 'architecture', artifact))
  architecture.agents.forEach((artifact) => add('agent', 'architecture', artifact))
  architecture.dataSources.forEach((artifact) =>
    add('dataSource', 'architecture', artifact)
  )
  architecture.protocols.forEach((protocol) => {
    add('protocol', 'architecture', protocol)
    protocol.messages.forEach((message) => add('message', 'architecture', message))
  })

  detailedDesign.capabilities.forEach((artifact) =>
    add('capability', 'detailedDesign', artifact)
  )
  detailedDesign.beliefs.forEach((artifact) => add('belief', 'detailedDesign', artifact))
  detailedDesign.events.forEach((artifact) => add('event', 'detailedDesign', artifact))
  detailedDesign.plans.forEach((artifact) => add('plan', 'detailedDesign', artifact))
  detailedDesign.planMessages.forEach((artifact) =>
    add('planMessage', 'detailedDesign', artifact)
  )

  return refs
}

export function findArtifact(project: Project, id: string): ArtifactRef | undefined {
  return collectArtifacts(project).find((artifact) => artifact.id === id)
}

export function countArtifacts(project: Project): Record<Phase, number> {
  const counts: Record<Phase, number> = {
    specification: 0,
    architecture: 0,
    detailedDesign: 0
  }
  for (const artifact of collectArtifacts(project)) {
    counts[artifact.phase] += 1
  }
  return counts
}
