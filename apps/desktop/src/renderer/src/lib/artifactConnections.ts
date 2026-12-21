import type {
  EditableArtifactMap,
  EditableKind,
  Project
} from '@prometheus/core'

export type ConnectableKind =
  | 'actor'
  | 'role'
  | 'goal'
  | 'perception'
  | 'action'
  | 'agent'
  | 'protocol'
  | 'dataSource'
  | 'data'
  | 'belief'
  | 'plan'
  | 'event'

export type ConnectionDiagram =
  | 'roleDiagram'
  | 'systemOverviewDiagram'
  | 'dataCouplingDiagram'
  | 'agentRoleDiagram'
  | 'planDiagram'

export interface ConnectorEndpoint {
  kind: ConnectableKind
  id: string
}

export type ConnectionDescriptor =
  | { type: 'roleGoal'; roleId: string; goalId: string }
  | { type: 'rolePerception'; roleId: string; perceptionId: string }
  | { type: 'roleAction'; roleId: string; actionId: string }
  | { type: 'actorPerception'; actorId: string; perceptionId: string }
  | { type: 'actorAction'; actorId: string; actionId: string }
  | { type: 'agentPerception'; agentId: string; perceptionId: string }
  | { type: 'agentAction'; agentId: string; actionId: string }
  | { type: 'agentProtocol'; agentId: string; protocolId: string }
  | { type: 'roleDataSource'; roleId: string; dataSourceId: string }
  | { type: 'dataSourceData'; dataSourceId: string; dataId: string }
  | { type: 'agentRole'; agentId: string; roleId: string }
  | { type: 'planPerception'; planId: string; perceptionId: string }
  | { type: 'planAction'; planId: string; actionId: string }
  | { type: 'planGoal'; planId: string; goalId: string }
  | { type: 'planData'; planId: string; dataId: string }
  | { type: 'planEvent'; planId: string; eventId: string }
  | { type: 'planInvokesPlan'; planId: string; invokedPlanId: string }
  | { type: 'eventData'; eventId: string; dataId: string }

export type UpdateArtifact = <K extends EditableKind>(
  kind: K,
  id: string,
  patch: Partial<EditableArtifactMap[K]>
) => void

const KNOWN_KINDS: ConnectableKind[] = [
  'actor',
  'role',
  'goal',
  'perception',
  'action',
  'agent',
  'protocol',
  'dataSource',
  'data',
  'belief',
  'plan',
  'event'
]

export function connectorKind(value: string | undefined): ConnectableKind | null {
  return KNOWN_KINDS.find((kind) => kind === value) ?? null
}

function pairMatches(
  source: ConnectorEndpoint,
  target: ConnectorEndpoint,
  first: ConnectableKind,
  second: ConnectableKind
): boolean {
  return (
    (source.kind === first && target.kind === second) ||
    (source.kind === second && target.kind === first)
  )
}

function pick(
  source: ConnectorEndpoint,
  target: ConnectorEndpoint,
  kind: ConnectableKind
): string | null {
  if (source.kind === kind) return source.id
  if (target.kind === kind) return target.id
  return null
}

/** Maps a dragged connector to the association it edits, per diagram. */
export function resolveConnection(
  diagram: ConnectionDiagram,
  source: ConnectorEndpoint,
  target: ConnectorEndpoint
): ConnectionDescriptor | null {
  if (source.kind === target.kind) {
    if (diagram === 'planDiagram' && source.kind === 'plan' && source.id !== target.id) {
      return { type: 'planInvokesPlan', planId: source.id, invokedPlanId: target.id }
    }
    return null
  }

  const match = (
    first: ConnectableKind,
    second: ConnectableKind
  ): [string, string] | null => {
    if (!pairMatches(source, target, first, second)) return null
    const firstId = pick(source, target, first)
    const secondId = pick(source, target, second)
    return firstId && secondId ? [firstId, secondId] : null
  }

  if (diagram === 'roleDiagram') {
    const goal = match('role', 'goal')
    if (goal) return { type: 'roleGoal', roleId: goal[0], goalId: goal[1] }
    const perception = match('role', 'perception')
    if (perception) {
      return { type: 'rolePerception', roleId: perception[0], perceptionId: perception[1] }
    }
    const action = match('role', 'action')
    if (action) return { type: 'roleAction', roleId: action[0], actionId: action[1] }
    const actorPerception = match('actor', 'perception')
    if (actorPerception) {
      return {
        type: 'actorPerception',
        actorId: actorPerception[0],
        perceptionId: actorPerception[1]
      }
    }
    const actorAction = match('actor', 'action')
    if (actorAction) {
      return { type: 'actorAction', actorId: actorAction[0], actionId: actorAction[1] }
    }
    return null
  }

  if (diagram === 'systemOverviewDiagram') {
    const perception = match('agent', 'perception')
    if (perception) {
      return { type: 'agentPerception', agentId: perception[0], perceptionId: perception[1] }
    }
    const action = match('agent', 'action')
    if (action) return { type: 'agentAction', agentId: action[0], actionId: action[1] }
    const protocol = match('agent', 'protocol')
    if (protocol) {
      return { type: 'agentProtocol', agentId: protocol[0], protocolId: protocol[1] }
    }
    return null
  }

  if (diagram === 'dataCouplingDiagram') {
    const roleSource = match('role', 'dataSource')
    if (roleSource) {
      return {
        type: 'roleDataSource',
        roleId: roleSource[0],
        dataSourceId: roleSource[1]
      }
    }
    const sourceData = match('dataSource', 'data')
    if (sourceData) {
      return { type: 'dataSourceData', dataSourceId: sourceData[0], dataId: sourceData[1] }
    }
    return null
  }

  if (diagram === 'planDiagram') {
    const perception = match('plan', 'perception')
    if (perception) {
      return { type: 'planPerception', planId: perception[0], perceptionId: perception[1] }
    }
    const action = match('plan', 'action')
    if (action) return { type: 'planAction', planId: action[0], actionId: action[1] }
    const goal = match('plan', 'goal')
    if (goal) return { type: 'planGoal', planId: goal[0], goalId: goal[1] }
    const data = match('plan', 'data')
    if (data) return { type: 'planData', planId: data[0], dataId: data[1] }
    const event = match('plan', 'event')
    if (event) return { type: 'planEvent', planId: event[0], eventId: event[1] }
    const eventData = match('event', 'data')
    if (eventData) return { type: 'eventData', eventId: eventData[0], dataId: eventData[1] }
    return null
  }

  const agentRole = match('agent', 'role')
  if (agentRole) return { type: 'agentRole', agentId: agentRole[0], roleId: agentRole[1] }
  return null
}

function toggle(values: string[], id: string, mode: 'add' | 'remove'): string[] {
  return mode === 'add'
    ? [...new Set([...values, id])]
    : values.filter((value) => value !== id)
}

/** Applies (or reverts) a resolved connection on the project. */
export function applyConnection(
  descriptor: ConnectionDescriptor,
  mode: 'add' | 'remove',
  project: Project,
  update: UpdateArtifact
): void {
  switch (descriptor.type) {
    case 'roleGoal': {
      const role = project.specification.roles.find((item) => item.id === descriptor.roleId)
      if (role) update('role', role.id, { goalIds: toggle(role.goalIds, descriptor.goalId, mode) })
      return
    }
    case 'rolePerception': {
      const role = project.specification.roles.find((item) => item.id === descriptor.roleId)
      if (role) {
        update('role', role.id, {
          perceptionIds: toggle(role.perceptionIds, descriptor.perceptionId, mode)
        })
      }
      return
    }
    case 'roleAction': {
      const role = project.specification.roles.find((item) => item.id === descriptor.roleId)
      if (role) {
        update('role', role.id, {
          actionIds: toggle(role.actionIds, descriptor.actionId, mode)
        })
      }
      return
    }
    case 'actorPerception': {
      const perception = project.specification.perceptions.find(
        (item) => item.id === descriptor.perceptionId
      )
      if (!perception) return
      if (mode === 'add') update('perception', perception.id, { actorId: descriptor.actorId })
      else if (perception.actorId === descriptor.actorId) {
        update('perception', perception.id, { actorId: null })
      }
      return
    }
    case 'actorAction': {
      const action = project.specification.actions.find(
        (item) => item.id === descriptor.actionId
      )
      if (!action) return
      if (mode === 'add') update('action', action.id, { actorId: descriptor.actorId })
      else if (action.actorId === descriptor.actorId) {
        update('action', action.id, { actorId: null })
      }
      return
    }
    case 'agentPerception': {
      const agent = project.architecture.agents.find((item) => item.id === descriptor.agentId)
      if (agent) {
        update('agent', agent.id, {
          perceptionIds: toggle(agent.perceptionIds, descriptor.perceptionId, mode)
        })
      }
      return
    }
    case 'agentAction': {
      const agent = project.architecture.agents.find((item) => item.id === descriptor.agentId)
      if (agent) {
        update('agent', agent.id, {
          actionIds: toggle(agent.actionIds, descriptor.actionId, mode)
        })
      }
      return
    }
    case 'agentProtocol': {
      const protocol = project.architecture.protocols.find(
        (item) => item.id === descriptor.protocolId
      )
      if (protocol) {
        update('protocol', protocol.id, {
          agentIds: toggle(protocol.agentIds, descriptor.agentId, mode)
        })
      }
      return
    }
    case 'roleDataSource': {
      const role = project.specification.roles.find((item) => item.id === descriptor.roleId)
      if (role) {
        update('role', role.id, {
          dataSourceIds: toggle(role.dataSourceIds, descriptor.dataSourceId, mode)
        })
      }
      return
    }
    case 'dataSourceData': {
      const source = project.architecture.dataSources.find(
        (item) => item.id === descriptor.dataSourceId
      )
      if (source) {
        update('dataSource', source.id, {
          dataIds: toggle(source.dataIds, descriptor.dataId, mode)
        })
      }
      return
    }
    case 'agentRole': {
      const agent = project.architecture.agents.find((item) => item.id === descriptor.agentId)
      if (agent) {
        update('agent', agent.id, {
          roleIds: toggle(agent.roleIds, descriptor.roleId, mode)
        })
      }
      return
    }
    case 'planPerception': {
      const plan = project.detailedDesign.plans.find((item) => item.id === descriptor.planId)
      if (plan) {
        update('plan', plan.id, {
          perceptionIds: toggle(plan.perceptionIds, descriptor.perceptionId, mode)
        })
      }
      return
    }
    case 'planAction': {
      const plan = project.detailedDesign.plans.find((item) => item.id === descriptor.planId)
      if (plan) {
        update('plan', plan.id, {
          actionIds: toggle(plan.actionIds, descriptor.actionId, mode)
        })
      }
      return
    }
    case 'planGoal': {
      const plan = project.detailedDesign.plans.find((item) => item.id === descriptor.planId)
      if (plan) {
        update('plan', plan.id, {
          subgoalIds: toggle(plan.subgoalIds, descriptor.goalId, mode)
        })
      }
      return
    }
    case 'planData': {
      const plan = project.detailedDesign.plans.find((item) => item.id === descriptor.planId)
      if (plan) {
        update('plan', plan.id, {
          dataIds: toggle(plan.dataIds, descriptor.dataId, mode)
        })
      }
      return
    }
    case 'planEvent': {
      const plan = project.detailedDesign.plans.find((item) => item.id === descriptor.planId)
      if (!plan) return
      if (mode === 'add') update('plan', plan.id, { triggerEventId: descriptor.eventId })
      else if (plan.triggerEventId === descriptor.eventId) {
        update('plan', plan.id, { triggerEventId: null })
      }
      return
    }
    case 'planInvokesPlan': {
      const plan = project.detailedDesign.plans.find((item) => item.id === descriptor.planId)
      if (plan) {
        update('plan', plan.id, {
          invokedPlanIds: toggle(plan.invokedPlanIds, descriptor.invokedPlanId, mode)
        })
      }
      return
    }
    case 'eventData': {
      const event = project.detailedDesign.events.find(
        (item) => item.id === descriptor.eventId
      )
      if (event) {
        update('event', event.id, {
          payloadDataIds: toggle(event.payloadDataIds, descriptor.dataId, mode)
        })
      }
      return
    }
  }
}
