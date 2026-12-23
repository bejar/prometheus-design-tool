import { collectArtifacts } from './artifacts'
import { makeId, type IdPrefix } from './ids'
import type {
  ActionDescriptor,
  ActorDescriptor,
  AgentDescriptor,
  AgentType,
  Architecture,
  Belief,
  Capability,
  DataDescriptor,
  DataSourceDescriptor,
  DetailedDesign,
  Event,
  Goal,
  MessageDescriptor,
  PerceptionDescriptor,
  Plan,
  PlanMessage,
  Project,
  Protocol,
  Role,
  Specification,
  UseCaseScenario
} from './schema'

export type SpecificationKind =
  | 'goal'
  | 'scenario'
  | 'role'
  | 'actor'
  | 'perception'
  | 'action'
  | 'data'

export interface SpecificationArtifactMap {
  goal: Goal
  scenario: UseCaseScenario
  role: Role
  actor: ActorDescriptor
  perception: PerceptionDescriptor
  action: ActionDescriptor
  data: DataDescriptor
}

export type SpecificationArtifact = SpecificationArtifactMap[SpecificationKind]

const SPECIFICATION_PREFIX: Record<SpecificationKind, IdPrefix> = {
  goal: 'goal',
  scenario: 'scenario',
  role: 'role',
  actor: 'actor',
  perception: 'perception',
  action: 'action',
  data: 'data'
}

/**
 * Fields that hold references to artifact identifiers. When an artifact is
 * removed, these are the only places where its identifier is stripped, so
 * ordinary text such as a description is never modified.
 */
const REFERENCE_FIELDS = new Set([
  'parentId',
  'goalId',
  'goalIds',
  'relatedGoalIds',
  'perceptionIds',
  'actionIds',
  'actorIds',
  'actorId',
  'agentTypeIds',
  'dataSourceIds',
  'roleIds',
  'senderPlanId',
  'receiverPlanId',
  'scenarioIds',
  'dataIds',
  'inputDataIds',
  'outputDataIds',
  'agentTypeId',
  'agentIds',
  'senderAgentId',
  'receiverAgentId',
  'agentId',
  'capabilityId',
  'triggerEventId',
  'subgoalIds',
  'invokedPlanIds',
  'beliefIds',
  'eventIds',
  'planIds',
  'ownerAgentId',
  'writtenByPlanIds',
  'readByPlanIds',
  'producerAgentId',
  'consumerPlanIds',
  'payloadDataIds'
])

function withSpecification(project: Project, patch: Partial<Specification>): Project {
  return {
    ...project,
    specification: { ...project.specification, ...patch }
  }
}

function defaultArtifact(kind: SpecificationKind, id: string): SpecificationArtifact {
  switch (kind) {
    case 'goal':
      return {
        id,
        name: 'New goal',
        description: '',
        parentId: null,
        type: 'achieve',
        priority: 'medium'
      }
    case 'scenario':
      return {
        id,
        name: 'New use case scenario',
        description: '',
        parentId: null,
        goalId: null,
        relatedGoalIds: [],
        actorIds: [],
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
    case 'role':
      return {
        id,
        name: 'New role',
        description: '',
        responsibilities: [],
        goalIds: [],
        perceptionIds: [],
        actionIds: [],
        dataSourceIds: [],
        scenarioIds: []
      }
    case 'actor':
      return {
        id,
        name: 'New actor',
        description: '',
        kind: 'person'
      }
    case 'perception':
      return {
        id,
        name: 'New perception',
        description: '',
        externalSystem: '',
        actorId: null,
        dataIds: []
      }
    case 'action':
      return {
        id,
        name: 'New action',
        description: '',
        externalSystem: '',
        actorId: null,
        dataIds: []
      }
    case 'data':
      return {
        id,
        name: 'New data descriptor',
        description: '',
        kind: 'entity',
        fields: []
      }
  }
}

export function createSpecificationArtifact(
  project: Project,
  kind: SpecificationKind
): { project: Project; id: string } {
  const existingIds = collectArtifacts(project).map((artifact) => artifact.id)
  const id = makeId(SPECIFICATION_PREFIX[kind], existingIds)
  const artifact = defaultArtifact(kind, id)

  switch (kind) {
    case 'goal':
      return {
        id,
        project: withSpecification(project, {
          goals: [...project.specification.goals, artifact as Goal]
        })
      }
    case 'scenario': {
      const goalId = makeId(SPECIFICATION_PREFIX.goal, existingIds)
      const goal = defaultArtifact('goal', goalId) as Goal
      const scenario = { ...(artifact as UseCaseScenario), goalId }
      return {
        id,
        project: withSpecification(project, {
          goals: [...project.specification.goals, goal],
          scenarios: [...project.specification.scenarios, scenario]
        })
      }
    }
    case 'role':
      return {
        id,
        project: withSpecification(project, {
          roles: [...project.specification.roles, artifact as Role]
        })
      }
    case 'actor':
      return {
        id,
        project: withSpecification(project, {
          actors: [...project.specification.actors, artifact as ActorDescriptor]
        })
      }
    case 'perception':
      return {
        id,
        project: withSpecification(project, {
          perceptions: [
            ...project.specification.perceptions,
            artifact as PerceptionDescriptor
          ]
        })
      }
    case 'action':
      return {
        id,
        project: withSpecification(project, {
          actions: [...project.specification.actions, artifact as ActionDescriptor]
        })
      }
    case 'data':
      return {
        id,
        project: withSpecification(project, {
          data: [...project.specification.data, artifact as DataDescriptor]
        })
      }
  }
}

export function updateSpecificationArtifact<K extends SpecificationKind>(
  project: Project,
  kind: K,
  id: string,
  patch: Partial<SpecificationArtifactMap[K]>
): Project {
  switch (kind) {
    case 'goal': {
      const changes = patch as Partial<Goal>
      return withSpecification(project, {
        goals: project.specification.goals.map((artifact) =>
          artifact.id === id ? { ...artifact, ...changes } : artifact
        )
      })
    }
    case 'scenario': {
      const changes = patch as Partial<UseCaseScenario>
      return withSpecification(project, {
        scenarios: project.specification.scenarios.map((artifact) =>
          artifact.id === id ? { ...artifact, ...changes } : artifact
        )
      })
    }
    case 'role': {
      const changes = patch as Partial<Role>
      return withSpecification(project, {
        roles: project.specification.roles.map((artifact) =>
          artifact.id === id ? { ...artifact, ...changes } : artifact
        )
      })
    }
    case 'actor': {
      const changes = patch as Partial<ActorDescriptor>
      return withSpecification(project, {
        actors: project.specification.actors.map((artifact) =>
          artifact.id === id ? { ...artifact, ...changes } : artifact
        )
      })
    }
    case 'perception': {
      const changes = patch as Partial<PerceptionDescriptor>
      return withSpecification(project, {
        perceptions: project.specification.perceptions.map((artifact) =>
          artifact.id === id ? { ...artifact, ...changes } : artifact
        )
      })
    }
    case 'action': {
      const changes = patch as Partial<ActionDescriptor>
      return withSpecification(project, {
        actions: project.specification.actions.map((artifact) =>
          artifact.id === id ? { ...artifact, ...changes } : artifact
        )
      })
    }
    case 'data': {
      const changes = patch as Partial<DataDescriptor>
      return withSpecification(project, {
        data: project.specification.data.map((artifact) =>
          artifact.id === id ? { ...artifact, ...changes } : artifact
        )
      })
    }
  }
}

function removeFromSpecification(
  project: Project,
  kind: SpecificationKind,
  id: string
): Project {
  switch (kind) {
    case 'goal':
      return withSpecification(project, {
        goals: project.specification.goals.filter((artifact) => artifact.id !== id)
      })
    case 'scenario':
      return withSpecification(project, {
        scenarios: project.specification.scenarios.filter((artifact) => artifact.id !== id)
      })
    case 'role':
      return withSpecification(project, {
        roles: project.specification.roles.filter((artifact) => artifact.id !== id)
      })
    case 'actor':
      return withSpecification(project, {
        actors: project.specification.actors.filter((artifact) => artifact.id !== id)
      })
    case 'perception':
      return withSpecification(project, {
        perceptions: project.specification.perceptions.filter(
          (artifact) => artifact.id !== id
        )
      })
    case 'action':
      return withSpecification(project, {
        actions: project.specification.actions.filter((artifact) => artifact.id !== id)
      })
    case 'data':
      return withSpecification(project, {
        data: project.specification.data.filter((artifact) => artifact.id !== id)
      })
  }
}

function stripReferences<T>(value: T, removedId: string): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripReferences(item, removedId)) as T
  }

  if (typeof value === 'object' && value !== null) {
    const result: Record<string, unknown> = {}
    for (const [key, child] of Object.entries(value)) {
      if (REFERENCE_FIELDS.has(key)) {
        if (Array.isArray(child)) {
          result[key] = child.filter((item) => item !== removedId)
        } else if (child === removedId) {
          result[key] = null
        } else {
          result[key] = child
        }
      } else {
        result[key] = stripReferences(child, removedId)
      }
    }
    return result as T
  }

  return value
}

/**
 * Removes a specification artifact and clears every reference to its
 * identifier across the whole project, including architecture and detailed
 * design artifacts.
 */
export function removeSpecificationArtifact(
  project: Project,
  kind: SpecificationKind,
  id: string
): Project {
  return stripReferences(removeFromSpecification(project, kind, id), id)
}

/* ------------------------------------------------------------------ */
/* Architecture artifacts                                              */
/* ------------------------------------------------------------------ */

export type ArchitectureKind =
  | 'agentType'
  | 'agent'
  | 'protocol'
  | 'message'
  | 'dataSource'

export interface ArchitectureArtifactMap {
  agentType: AgentType
  agent: AgentDescriptor
  protocol: Protocol
  message: MessageDescriptor
  dataSource: DataSourceDescriptor
}

export type DetailedKind =
  | 'capability'
  | 'belief'
  | 'event'
  | 'plan'
  | 'planMessage'

export interface DetailedArtifactMap {
  capability: Capability
  belief: Belief
  event: Event
  plan: Plan
  planMessage: PlanMessage
}

export type EditableKind = SpecificationKind | ArchitectureKind | DetailedKind

export interface EditableArtifactMap
  extends SpecificationArtifactMap,
    ArchitectureArtifactMap,
    DetailedArtifactMap {}

const ARCHITECTURE_PREFIX: Record<ArchitectureKind, IdPrefix> = {
  agentType: 'agentType',
  agent: 'agent',
  protocol: 'protocol',
  message: 'message',
  dataSource: 'dataSource'
}

function withArchitecture(project: Project, patch: Partial<Architecture>): Project {
  return {
    ...project,
    architecture: { ...project.architecture, ...patch }
  }
}

function defaultArchitectureArtifact(
  kind: Exclude<ArchitectureKind, 'message'>,
  id: string
): AgentType | AgentDescriptor | Protocol | DataSourceDescriptor {
  switch (kind) {
    case 'agentType':
      return {
        id,
        name: 'New agent type',
        description: ''
      }
    case 'agent':
      return {
        id,
        name: 'New agent',
        description: '',
        agentTypeId: null,
        roleIds: [],
        perceptionIds: [],
        actionIds: [],
        legacyPercepts: [],
        legacyActions: []
      }
    case 'protocol':
      return {
        id,
        name: 'New interaction protocol',
        description: '',
        roleNames: [],
        agentIds: [],
        messages: []
      }
    case 'dataSource':
      return {
        id,
        name: 'New data source',
        description: '',
        kind: 'database',
        technology: '',
        dataIds: []
      }
  }
}

export function createProtocolMessage(
  project: Project,
  protocolId: string
): { project: Project; id: string } {
  const protocol = project.architecture.protocols.find((item) => item.id === protocolId)
  if (!protocol) throw new Error(`Unknown protocol: ${protocolId}`)

  const id = makeId(
    'message',
    collectArtifacts(project).map((artifact) => artifact.id)
  )
  const order = protocol.messages.reduce((highest, message) => Math.max(highest, message.order), 0) + 1
  const message: MessageDescriptor = {
    id,
    name: 'New message',
    description: '',
    senderAgentId: null,
    receiverAgentId: null,
    content: '',
    dataIds: [],
    order
  }

  return {
    id,
    project: withArchitecture(project, {
      protocols: project.architecture.protocols.map((item) =>
        item.id === protocolId ? { ...item, messages: [...item.messages, message] } : item
      )
    })
  }
}

export function createArtifact(
  project: Project,
  kind: EditableKind,
  protocolId?: string
): { project: Project; id: string } {
  switch (kind) {
    case 'goal':
    case 'scenario':
    case 'role':
    case 'actor':
    case 'perception':
    case 'action':
    case 'data':
      return createSpecificationArtifact(project, kind)

    case 'message':
      if (!protocolId) throw new Error('A protocol is required to create a message.')
      return createProtocolMessage(project, protocolId)

    case 'agentType':
    case 'agent':
    case 'protocol':
    case 'dataSource': {
      const id = makeId(
        ARCHITECTURE_PREFIX[kind],
        collectArtifacts(project).map((artifact) => artifact.id)
      )
      const artifact = defaultArchitectureArtifact(kind, id)

      switch (kind) {
        case 'agentType':
          return {
            id,
            project: withArchitecture(project, {
              agentTypes: [...project.architecture.agentTypes, artifact as AgentType]
            })
          }
        case 'agent':
          return {
            id,
            project: withArchitecture(project, {
              agents: [...project.architecture.agents, artifact as AgentDescriptor]
            })
          }
        case 'protocol':
          return {
            id,
            project: withArchitecture(project, {
              protocols: [...project.architecture.protocols, artifact as Protocol]
            })
          }
        case 'dataSource':
          return {
            id,
            project: withArchitecture(project, {
              dataSources: [
                ...project.architecture.dataSources,
                artifact as DataSourceDescriptor
              ]
            })
          }
      }
    }

    case 'capability':
    case 'belief':
    case 'event':
    case 'plan':
    case 'planMessage':
      return createDetailedArtifact(project, kind)
  }
}

function updateProtocolMessage(
  project: Project,
  id: string,
  patch: Partial<MessageDescriptor>
): Project {
  return withArchitecture(project, {
    protocols: project.architecture.protocols.map((protocol) => ({
      ...protocol,
      messages: protocol.messages.map((message) =>
        message.id === id ? { ...message, ...patch } : message
      )
    }))
  })
}

export function updateArtifact<K extends EditableKind>(
  project: Project,
  kind: K,
  id: string,
  patch: Partial<EditableArtifactMap[K]>
): Project {
  switch (kind) {
    case 'goal':
      return updateSpecificationArtifact(project, 'goal', id, patch as Partial<Goal>)
    case 'scenario':
      return updateSpecificationArtifact(
        project,
        'scenario',
        id,
        patch as Partial<UseCaseScenario>
      )
    case 'role':
      return updateSpecificationArtifact(project, 'role', id, patch as Partial<Role>)
    case 'actor':
      return updateSpecificationArtifact(project, 'actor', id, patch as Partial<ActorDescriptor>)
    case 'perception':
      return updateSpecificationArtifact(
        project,
        'perception',
        id,
        patch as Partial<PerceptionDescriptor>
      )
    case 'action':
      return updateSpecificationArtifact(
        project,
        'action',
        id,
        patch as Partial<ActionDescriptor>
      )
    case 'data':
      return updateSpecificationArtifact(project, 'data', id, patch as Partial<DataDescriptor>)

    case 'agentType':
      return withArchitecture(project, {
        agentTypes: project.architecture.agentTypes.map((artifact) =>
          artifact.id === id
            ? { ...artifact, ...(patch as Partial<AgentType>) }
            : artifact
        )
      })

    case 'agent':
      return withArchitecture(project, {
        agents: project.architecture.agents.map((artifact) =>
          artifact.id === id
            ? { ...artifact, ...(patch as Partial<AgentDescriptor>) }
            : artifact
        )
      })

    case 'protocol':
      return withArchitecture(project, {
        protocols: project.architecture.protocols.map((artifact) =>
          artifact.id === id
            ? { ...artifact, ...(patch as Partial<Protocol>) }
            : artifact
        )
      })

    case 'message':
      return updateProtocolMessage(project, id, patch as Partial<MessageDescriptor>)

    case 'dataSource':
      return withArchitecture(project, {
        dataSources: project.architecture.dataSources.map((artifact) =>
          artifact.id === id
            ? { ...artifact, ...(patch as Partial<DataSourceDescriptor>) }
            : artifact
        )
      })

    case 'capability':
      return withDetailedDesign(project, {
        capabilities: project.detailedDesign.capabilities.map((artifact) =>
          artifact.id === id
            ? { ...artifact, ...(patch as Partial<Capability>) }
            : artifact
        )
      })

    case 'belief':
      return withDetailedDesign(project, {
        beliefs: project.detailedDesign.beliefs.map((artifact) =>
          artifact.id === id ? { ...artifact, ...(patch as Partial<Belief>) } : artifact
        )
      })

    case 'event':
      return withDetailedDesign(project, {
        events: project.detailedDesign.events.map((artifact) =>
          artifact.id === id ? { ...artifact, ...(patch as Partial<Event>) } : artifact
        )
      })

    case 'plan':
      return withDetailedDesign(project, {
        plans: project.detailedDesign.plans.map((artifact) =>
          artifact.id === id ? { ...artifact, ...(patch as Partial<Plan>) } : artifact
        )
      })

    case 'planMessage':
      return withDetailedDesign(project, {
        planMessages: project.detailedDesign.planMessages.map((artifact) =>
          artifact.id === id
            ? { ...artifact, ...(patch as Partial<PlanMessage>) }
            : artifact
        )
      })
  }
}

export function findMessageProtocol(
  project: Project,
  messageId: string
): Protocol | undefined {
  return project.architecture.protocols.find((protocol) =>
    protocol.messages.some((message) => message.id === messageId)
  )
}

function removeArtifactFromProject(
  project: Project,
  kind: EditableKind,
  id: string
): Project {
  switch (kind) {
    case 'goal':
    case 'scenario':
    case 'role':
    case 'actor':
    case 'perception':
    case 'action':
    case 'data':
      return removeSpecificationArtifact(project, kind, id)

    case 'agentType':
      return stripReferences(
        withArchitecture(project, {
          agentTypes: project.architecture.agentTypes.filter((item) => item.id !== id)
        }),
        id
      )

    case 'agent':
      return stripReferences(
        withArchitecture(project, {
          agents: project.architecture.agents.filter((item) => item.id !== id)
        }),
        id
      )

    case 'protocol':
      return stripReferences(
        withArchitecture(project, {
          protocols: project.architecture.protocols.filter((item) => item.id !== id)
        }),
        id
      )

    case 'message':
      return stripReferences(
        withArchitecture(project, {
          protocols: project.architecture.protocols.map((protocol) => ({
            ...protocol,
            messages: protocol.messages.filter((message) => message.id !== id)
          }))
        }),
        id
      )

    case 'dataSource':
      return stripReferences(
        withArchitecture(project, {
          dataSources: project.architecture.dataSources.filter((item) => item.id !== id)
        }),
        id
      )

    case 'capability':
      return stripReferences(
        withDetailedDesign(project, {
          capabilities: project.detailedDesign.capabilities.filter((item) => item.id !== id)
        }),
        id
      )

    case 'belief':
      return stripReferences(
        withDetailedDesign(project, {
          beliefs: project.detailedDesign.beliefs.filter((item) => item.id !== id)
        }),
        id
      )

    case 'event':
      return stripReferences(
        withDetailedDesign(project, {
          events: project.detailedDesign.events.filter((item) => item.id !== id)
        }),
        id
      )

    case 'plan':
      return stripReferences(
        withDetailedDesign(project, {
          plans: project.detailedDesign.plans.filter((item) => item.id !== id)
        }),
        id
      )

    case 'planMessage':
      return stripReferences(
        withDetailedDesign(project, {
          planMessages: project.detailedDesign.planMessages.filter(
            (item) => item.id !== id
          )
        }),
        id
      )
  }
}

function pruneDiagramLayout(project: Project, id: string): Project {
  const inGoalDiagram = id in project.layout.goalDiagram
  const inRoleDiagram = id in project.layout.roleDiagram
  if (!inGoalDiagram && !inRoleDiagram) return project

  const goalDiagram = { ...project.layout.goalDiagram }
  const roleDiagram = { ...project.layout.roleDiagram }
  const dataCouplingDiagram = { ...project.layout.dataCouplingDiagram }
  const agentRoleDiagram = { ...project.layout.agentRoleDiagram }
  const systemOverviewDiagram = { ...project.layout.systemOverviewDiagram }
  const planDiagram = { ...project.layout.planDiagram }
  const acquaintanceDiagram = { ...project.layout.acquaintanceDiagram }
  delete goalDiagram[id]
  delete roleDiagram[id]
  delete dataCouplingDiagram[id]
  delete agentRoleDiagram[id]
  delete systemOverviewDiagram[id]
  delete planDiagram[id]
  delete acquaintanceDiagram[id]
  return {
    ...project,
    layout: {
      goalDiagram,
      roleDiagram,
      dataCouplingDiagram,
      agentRoleDiagram,
      systemOverviewDiagram,
      planDiagram,
      acquaintanceDiagram
    }
  }
}

/**
 * Removes an artifact, clears references to it and prunes its saved positions
 * from every persisted diagram.
 */
export function removeArtifact(project: Project, kind: EditableKind, id: string): Project {
  const scenario =
    kind === 'scenario'
      ? project.specification.scenarios.find((item) => item.id === id)
      : undefined
  const childIds =
    kind === 'scenario'
      ? project.specification.scenarios
          .filter((item) => item.parentId === id)
          .map((item) => item.id)
      : []

  let next = removeArtifactFromProject(project, kind, id)

  // Deleting a parent scenario promotes its children instead of orphaning them.
  if (scenario && childIds.length > 0) {
    next = {
      ...next,
      specification: {
        ...next.specification,
        scenarios: next.specification.scenarios.map((item) =>
          childIds.includes(item.id)
            ? { ...item, parentId: scenario.parentId }
            : item
        )
      }
    }
  }

  next = pruneExecutionSteps(next, id)
  return pruneDiagramLayout(next, id)
}

function pruneExecutionSteps(project: Project, id: string): Project {
  let changed = false
  const scenarios = project.specification.scenarios.map((scenario) => {
    const executionSteps = scenario.executionSteps.filter(
      (step) => step.artifactId !== id
    )
    if (executionSteps.length === scenario.executionSteps.length) return scenario
    changed = true
    return { ...scenario, executionSteps }
  })

  return changed
    ? { ...project, specification: { ...project.specification, scenarios } }
    : project
}

/* ------------------------------------------------------------------ */
/* Detailed design artifacts                                          */
/* ------------------------------------------------------------------ */

function withDetailedDesign(project: Project, patch: Partial<DetailedDesign>): Project {
  return {
    ...project,
    detailedDesign: { ...project.detailedDesign, ...patch }
  }
}

const DETAILED_PREFIX: Record<DetailedKind, IdPrefix> = {
  capability: 'capability',
  belief: 'belief',
  event: 'event',
  plan: 'plan',
  planMessage: 'planMessage'
}

function defaultDetailedArtifact(
  kind: DetailedKind,
  id: string
): Capability | Belief | Event | Plan | PlanMessage {
  switch (kind) {
    case 'capability':
      return {
        id,
        name: 'New capability',
        description: '',
        agentIds: [],
        planIds: [],
        beliefIds: [],
        eventIds: []
      }
    case 'belief':
      return {
        id,
        name: 'New belief',
        description: '',
        ownerAgentId: null,
        dataType: 'string',
        writtenByPlanIds: [],
        readByPlanIds: []
      }
    case 'event':
      return {
        id,
        name: 'New event',
        description: '',
        kind: 'internal',
        producerAgentId: null,
        consumerPlanIds: [],
        payloadDataIds: []
      }
    case 'plan':
      return {
        id,
        name: 'New plan',
        description: '',
        capabilityId: null,
        triggerEventId: null,
        context: '',
        body: '',
        scenarioIds: [],
        actionIds: [],
        perceptionIds: [],
        subgoalIds: [],
        invokedPlanIds: [],
        dataIds: []
      }
    case 'planMessage':
      return {
        id,
        name: 'New plan message',
        description: '',
        senderPlanId: null,
        receiverPlanId: null,
        content: '',
        dataIds: [],
        order: 0
      }
  }
}

export function createDetailedArtifact(
  project: Project,
  kind: DetailedKind
): { project: Project; id: string } {
  const id = makeId(
    DETAILED_PREFIX[kind],
    collectArtifacts(project).map((artifact) => artifact.id)
  )
  const artifact = defaultDetailedArtifact(kind, id)

  switch (kind) {
    case 'capability':
      return {
        id,
        project: withDetailedDesign(project, {
          capabilities: [...project.detailedDesign.capabilities, artifact as Capability]
        })
      }
    case 'belief':
      return {
        id,
        project: withDetailedDesign(project, {
          beliefs: [...project.detailedDesign.beliefs, artifact as Belief]
        })
      }
    case 'event':
      return {
        id,
        project: withDetailedDesign(project, {
          events: [...project.detailedDesign.events, artifact as Event]
        })
      }
    case 'plan':
      return {
        id,
        project: withDetailedDesign(project, {
          plans: [...project.detailedDesign.plans, artifact as Plan]
        })
      }
    case 'planMessage':
      return {
        id,
        project: withDetailedDesign(project, {
          planMessages: [
            ...project.detailedDesign.planMessages,
            artifact as PlanMessage
          ]
        })
      }
  }
}
