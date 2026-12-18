import {
  effectiveActionIds,
  effectivePerceptionIds,
  layoutCircle,
  layoutTree,
  type Project
} from '@prometheus/core'
import { translate, type Locale } from '@prometheus/i18n'
import { protocolSequenceSvg } from './sequence'
import { renderGraphSvg, type SvgEdge, type SvgNode, type SvgTone } from './svg'

const ROW_GAP = 108
const COLUMN_X = { left: 0, middle: 330, right: 660 }
const PROTOCOL_COLORS = ['#6366f1', '#0ea5e9', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6']

function agentTypeName(project: Project, agentTypeId: string | null, locale: Locale): string {
  if (!agentTypeId) return translate(locale, 'diagrams.noAgentType')
  return (
    project.architecture.agentTypes.find((type) => type.id === agentTypeId)?.name ??
    translate(locale, 'diagrams.unknownAgentType')
  )
}

function capabilityName(
  project: Project,
  capabilityId: string | null,
  locale: Locale
): string {
  if (!capabilityId) return translate(locale, 'diagrams.noCapability')
  return (
    project.detailedDesign.capabilities.find(
      (capability) => capability.id === capabilityId
    )?.name ?? capabilityId
  )
}

export function goalDiagramPositions(
  project: Project
): Map<string, { x: number; y: number }> {
  const goals = project.specification.goals
  const fallback = layoutTree(goals, {
    nodeWidth: 160,
    nodeHeight: 160,
    horizontalGap: 50,
    verticalGap: 60
  })

  return new Map(
    goals.map((goal) => [
      goal.id,
      project.layout.goalDiagram[goal.id] ?? fallback.get(goal.id) ?? { x: 0, y: 0 }
    ])
  )
}

export function goalDiagramSvg(project: Project): string {
  const goals = project.specification.goals
  if (goals.length === 0) return ''

  const positions = goalDiagramPositions(project)

  const nodes: SvgNode[] = goals.map((goal) => {
    const position = positions.get(goal.id) ?? { x: 0, y: 0 }
    return {
      id: goal.id,
      x: position.x,
      y: position.y,
      title: goal.name,
      subtitle: `${goal.type} goal`,
      badge: goal.id,
      tone: 'goal',
      shape: 'circle',
      fill: '#fef3c7'
    }
  })

  const goalIds = new Set(goals.map((goal) => goal.id))
  const edges: SvgEdge[] = goals
    .filter((goal) => goal.parentId && goalIds.has(goal.parentId))
    .map((goal) => ({
      source: goal.parentId as string,
      target: goal.id,
      color: '#a5b4fc'
    }))

  return renderGraphSvg(nodes, edges, {
    idPrefix: 'goal-diagram',
    nodeWidth: 160,
    nodeHeight: 160
  })
}

function roleDiagramParts(project: Project) {
  const roles = project.specification.roles
  const goalIds = new Set(roles.flatMap((role) => role.goalIds))
  const perceptionIds = new Set(roles.flatMap((role) => role.perceptionIds))
  const actionIds = new Set(roles.flatMap((role) => role.actionIds))

  const goals = project.specification.goals.filter((goal) => goalIds.has(goal.id))
  const perceptions = project.specification.perceptions.filter((perception) =>
    perceptionIds.has(perception.id)
  )
  const actions = project.specification.actions.filter((action) =>
    actionIds.has(action.id)
  )

  const boundary = [
    ...perceptions.map((artifact) => ({ kind: 'perception' as const, artifact })),
    ...actions.map((artifact) => ({ kind: 'action' as const, artifact }))
  ]

  return { roles, goals, boundary, actors: project.specification.actors }
}

export function roleDiagramPositions(
  project: Project
): Map<string, { x: number; y: number }> {
  const { roles, goals, boundary, actors } = roleDiagramParts(project)
  const fallback = new Map<string, { x: number; y: number }>()
  const circleRowGap = 190
  const columns = { actor: 0, boundary: 300, role: 600, goal: 900 }

  actors.forEach((actor, index) => {
    fallback.set(actor.id, { x: columns.actor, y: index * circleRowGap })
  })
  boundary.forEach(({ artifact }, index) => {
    fallback.set(artifact.id, { x: columns.boundary, y: index * circleRowGap })
  })
  roles.forEach((role, index) => {
    fallback.set(role.id, { x: columns.role, y: index * circleRowGap })
  })
  goals.forEach((goal, index) => {
    fallback.set(goal.id, { x: columns.goal, y: index * circleRowGap })
  })

  const positions = new Map<string, { x: number; y: number }>()
  for (const [id, position] of fallback) {
    positions.set(id, project.layout.roleDiagram[id] ?? position)
  }
  return positions
}

export function roleDiagramSvg(project: Project): string {
  const { roles, goals, boundary, actors } = roleDiagramParts(project)
  if (roles.length === 0) return ''

  const positions = roleDiagramPositions(project)
  const shapeFor = (
    tone: SvgTone
  ): 'circle' | 'square' | 'pentagon' | 'banner' | 'star' | 'stickman' | 'roleRect' => {
    if (tone === 'actor') return 'stickman'
    if (tone === 'role') return 'roleRect'
    if (tone === 'perception') return 'star'
    if (tone === 'action') return 'banner'
    return 'circle'
  }

  const nodeAt = (
    id: string,
    title: string,
    subtitle: string,
    tone: SvgTone
  ): SvgNode => {
    const position = positions.get(id) ?? { x: 0, y: 0 }
    const shape = shapeFor(tone)
    return {
      id,
      x: position.x,
      y: position.y,
      title,
      subtitle,
      badge: id,
      tone,
      shape,
      ...(tone === 'goal' ? { fill: '#fef3c7' } : {}),
      ...(shape === 'roleRect' ? { width: 200, height: 80 } : {})
    }
  }

  const nodes: SvgNode[] = [
    ...actors.map((actor) =>
      nodeAt(actor.id, actor.name, actor.kind, 'actor')
    ),
    ...boundary.map(({ kind, artifact }) =>
      nodeAt(
        artifact.id,
        artifact.name,
        kind === 'perception'
          ? `Perception · ${artifact.externalSystem || 'no external system'}`
          : `Action · ${artifact.externalSystem || 'no external system'}`,
        kind
      )
    ),
    ...roles.map((role) =>
      nodeAt(role.id, role.name, `${role.scenarioIds.length} scenarios`, 'role')
    ),
    ...goals.map((goal) =>
      nodeAt(goal.id, goal.name, `${goal.type} goal`, 'goal')
    )
  ]

  const present = new Set(nodes.map((node) => node.id))
  const edges: SvgEdge[] = []
  const seen = new Set<string>()
  const addEdge = (source: string, target: string, color: string): void => {
    if (!present.has(source) || !present.has(target)) return
    const key = `${source}->${target}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ source, target, color })
  }

  for (const role of roles) {
    for (const goalId of role.goalIds) addEdge(role.id, goalId, '#6366f1')
    for (const perceptionId of role.perceptionIds) {
      addEdge(perceptionId, role.id, '#0ea5e9')
    }
    for (const actionId of role.actionIds) addEdge(actionId, role.id, '#f59e0b')
  }

  for (const actor of actors) {
    for (const { kind, artifact } of boundary) {
      if (artifact.actorId !== actor.id) continue
      addEdge(actor.id, artifact.id, kind === 'perception' ? '#ec4899' : '#f59e0b')
    }
  }

  return renderGraphSvg(nodes, edges, {
    idPrefix: 'role-diagram',
    nodeWidth: 160,
    nodeHeight: 160
  })
}

function dataCouplingParts(project: Project) {
  const roles = project.specification.roles
  const sourceIds = new Set(roles.flatMap((role) => role.dataSourceIds))
  const dataSources = project.architecture.dataSources.filter((source) =>
    sourceIds.has(source.id)
  )
  const dataIds = new Set(dataSources.flatMap((source) => source.dataIds))
  const data = project.specification.data.filter((descriptor) =>
    dataIds.has(descriptor.id)
  )
  return { roles, dataSources, data }
}

export function dataCouplingPositions(
  project: Project
): Map<string, { x: number; y: number }> {
  const { roles, dataSources, data } = dataCouplingParts(project)
  const fallback = new Map<string, { x: number; y: number }>()
  const place = <T extends { id: string }>(items: T[], x: number, height: number): void => {
    let y = 0
    for (const item of items) {
      fallback.set(item.id, { x, y })
      y += height + 40
    }
  }
  place(roles, COLUMN_X.left, 80)
  place(dataSources, COLUMN_X.middle, 160)
  place(data, COLUMN_X.right, 80)

  const positions = new Map<string, { x: number; y: number }>()
  for (const [id, position] of fallback) {
    positions.set(id, project.layout.dataCouplingDiagram[id] ?? position)
  }
  return positions
}

export function dataCouplingDiagramSvg(project: Project, locale: Locale = 'en'): string {
  const { roles, dataSources, data } = dataCouplingParts(project)
  if (roles.length === 0 || dataSources.length === 0) return ''

  const positions = dataCouplingPositions(project)
  const nodeAt = (
    id: string,
    title: string,
    subtitle: string,
    tone: SvgTone,
    shape?: 'database' | 'roleRect'
  ): SvgNode => {
    const position = positions.get(id) ?? { x: 0, y: 0 }
    return {
      id,
      x: position.x,
      y: position.y,
      title,
      subtitle,
      badge: id,
      tone,
      ...(shape ? { shape } : {}),
      ...(shape === 'database' ? { width: 160, height: 160 } : {})
    }
  }

  const nodes: SvgNode[] = [
    ...roles.map((role) =>
      nodeAt(
        role.id,
        role.name,
        `${role.scenarioIds.length} scenarios`,
        'role',
        'roleRect'
      )
    ),
    ...dataSources.map((source) =>
      nodeAt(
        source.id,
        source.name,
        `${source.kind} · ${source.technology || 'no technology'}`,
        'dataSource',
        'database'
      )
    ),
    ...data.map((descriptor) =>
      nodeAt(
        descriptor.id,
        descriptor.name,
        translate(locale, 'diagrams.dataKindSubtitle', {
          kind: translate(locale, `enums.dataKind.${descriptor.kind}`)
        }),
        'data'
      )
    )
  ]

  const present = new Set(nodes.map((node) => node.id))
  const edges: SvgEdge[] = []
  const seen = new Set<string>()
  const addEdge = (source: string, target: string, color: string): void => {
    if (!present.has(source) || !present.has(target)) return
    const key = `${source}->${target}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ source, target, color })
  }

  for (const role of roles) {
    for (const sourceId of role.dataSourceIds) {
      addEdge(role.id, sourceId, '#db2777')
    }
  }
  for (const source of dataSources) {
    for (const dataId of source.dataIds) {
      addEdge(source.id, dataId, '#0ea5e9')
    }
  }

  return renderGraphSvg(nodes, edges, { idPrefix: 'data-coupling' })
}

export function agentRolePositions(
  project: Project
): Map<string, { x: number; y: number }> {
  const roles = project.specification.roles
  const agents = project.architecture.agents
  const fallback = new Map<string, { x: number; y: number }>()

  let roleY = 0
  for (const role of roles) {
    fallback.set(role.id, { x: COLUMN_X.left, y: roleY })
    roleY += 80 + 40
  }
  let agentY = 0
  for (const agent of agents) {
    fallback.set(agent.id, { x: COLUMN_X.middle, y: agentY })
    agentY += 120 + 40
  }

  const positions = new Map<string, { x: number; y: number }>()
  for (const [id, position] of fallback) {
    positions.set(id, project.layout.agentRoleDiagram[id] ?? position)
  }
  return positions
}

export function agentRoleDiagramSvg(project: Project, locale: Locale = 'en'): string {
  const roles = project.specification.roles
  const agents = project.architecture.agents
  if (roles.length === 0 || agents.length === 0) return ''

  const positions = agentRolePositions(project)
  const nodeAt = (
    id: string,
    title: string,
    subtitle: string,
    tone: SvgTone,
    variant?: 'actor' | 'roleRect'
  ): SvgNode => {
    const position = positions.get(id) ?? { x: 0, y: 0 }
    return {
      id,
      x: position.x,
      y: position.y,
      title,
      subtitle,
      badge: id,
      tone,
      ...(variant === 'actor'
        ? { shape: 'actor' as const, width: 200, height: 120 }
        : variant === 'roleRect'
          ? { shape: 'roleRect' as const }
          : {})
    }
  }

  const nodes: SvgNode[] = [
    ...roles.map((role) =>
      nodeAt(
        role.id,
        role.name,
        translate(locale, 'diagrams.agentsCount', {
          count: agents.filter((agent) => agent.roleIds.includes(role.id)).length
        }),
        'role',
        'roleRect'
      )
    ),
    ...agents.map((agent) =>
      nodeAt(
        agent.id,
        agent.name,
        `${agentTypeName(project, agent.agentTypeId, locale)} · ${translate(locale, 'diagrams.rolesCount', { count: agent.roleIds.length })}`,
        'agent',
        'actor'
      )
    )
  ]

  const present = new Set(nodes.map((node) => node.id))
  const edges: SvgEdge[] = []
  const seen = new Set<string>()
  const addEdge = (source: string, target: string): void => {
    if (!present.has(source) || !present.has(target)) return
    const key = `${source}->${target}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ source, target, color: '#db2777' })
  }

  for (const agent of agents) {
    for (const roleId of agent.roleIds) addEdge(roleId, agent.id)
  }

  return renderGraphSvg(nodes, edges, { idPrefix: 'agent-role' })
}

export function systemOverviewPositions(
  project: Project
): Map<string, { x: number; y: number }> {
  const { perceptions, actions } = project.specification
  const { agents, protocols, dataSources } = project.architecture

  const fallback = new Map<string, { x: number; y: number }>()
  const place = <T extends { id: string }>(items: T[], x: number, height: number): void => {
    let y = 0
    for (const item of items) {
      fallback.set(item.id, { x, y })
      y += height + 40
    }
  }
  place([...perceptions, ...actions], COLUMN_X.left, 160)
  place(agents, COLUMN_X.middle, 120)
  place([...protocols, ...dataSources], COLUMN_X.right, 80)

  const positions = new Map<string, { x: number; y: number }>()
  for (const [id, position] of fallback) {
    positions.set(id, project.layout.systemOverviewDiagram[id] ?? position)
  }
  return positions
}

export function systemOverviewSvg(project: Project, locale: Locale = 'en'): string {
  const { perceptions, actions } = project.specification
  const { agents, protocols, dataSources } = project.architecture

  if (
    perceptions.length === 0 &&
    actions.length === 0 &&
    agents.length === 0 &&
    protocols.length === 0 &&
    dataSources.length === 0
  ) {
    return ''
  }

  const participantsOf = (protocolId: string): string[] => {
    const protocol = protocols.find((item) => item.id === protocolId)
    if (!protocol) return []
    return [
      ...new Set([
        ...protocol.agentIds,
        ...protocol.messages.flatMap((message) =>
          [message.senderAgentId, message.receiverAgentId].filter(
            (id): id is string => Boolean(id)
          )
        )
      ])
    ]
  }

  const positions = systemOverviewPositions(project)
  const nodeAt = (
    id: string,
    title: string,
    subtitle: string,
    tone: SvgTone,
    shape?: 'star' | 'banner' | 'doubleArrow' | 'database' | 'actor'
  ): SvgNode => {
    const position = positions.get(id) ?? { x: 0, y: 0 }
    const large = tone === 'perception' || tone === 'action' || shape === 'database'
    return {
      id,
      x: position.x,
      y: position.y,
      title,
      subtitle,
      badge: id,
      tone,
      ...(shape ? { shape } : {}),
      ...(shape === 'actor'
        ? { width: 200, height: 120 }
        : large
          ? { width: 160, height: 160 }
          : {})
    }
  }

  const nodes: SvgNode[] = [
    ...perceptions.map((item) =>
      nodeAt(
        item.id,
        item.name,
        `Perception · ${item.externalSystem || 'no external system'}`,
        'perception',
        'star'
      )
    ),
    ...actions.map((item) =>
      nodeAt(
        item.id,
        item.name,
        `Action · ${item.externalSystem || 'no external system'}`,
        'action',
        'banner'
      )
    ),
    ...agents.map((agent) =>
      nodeAt(
        agent.id,
        agent.name,
        agentTypeName(project, agent.agentTypeId, locale),
        'agent',
        'actor'
      )
    ),
    ...protocols.map((protocol) =>
      nodeAt(
        protocol.id,
        protocol.name,
        translate(locale, 'diagrams.messagesAgentsCount', {
          count: protocol.messages.length,
          agents: participantsOf(protocol.id).length
        }),
        'protocol',
        'doubleArrow'
      )
    ),
    ...dataSources.map((source) =>
      nodeAt(
        source.id,
        source.name,
        `${source.kind} · ${source.technology || 'no technology'}`,
        'dataSource',
        'database'
      )
    )
  ]

  const present = new Set(nodes.map((node) => node.id))
  const edges: SvgEdge[] = []
  const seen = new Set<string>()
  const addEdge = (source: string, target: string, color: string): void => {
    if (!present.has(source) || !present.has(target)) return
    const key = `${source}->${target}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ source, target, color })
  }

  const roleById = new Map(project.specification.roles.map((role) => [role.id, role]))

  for (const agent of agents) {
    for (const id of effectivePerceptionIds(project, agent)) {
      addEdge(id, agent.id, '#0ea5e9')
    }
    for (const id of effectiveActionIds(project, agent)) {
      addEdge(id, agent.id, '#f59e0b')
    }
    const sourceIds = new Set(
      agent.roleIds.flatMap((roleId) => roleById.get(roleId)?.dataSourceIds ?? [])
    )
    for (const sourceId of sourceIds) addEdge(agent.id, sourceId, '#0891b2')
  }

  for (const protocol of protocols) {
    for (const agentId of participantsOf(protocol.id)) {
      addEdge(agentId, protocol.id, '#8b5cf6')
    }
  }

  return renderGraphSvg(nodes, edges, { idPrefix: 'system-overview' })
}

export function acquaintancePositions(
  project: Project
): Map<string, { x: number; y: number }> {
  const agents = project.architecture.agents
  const fallback = layoutCircle(
    agents.map((agent) => agent.id),
    { nodeWidth: 200, nodeHeight: 120 }
  )

  const positions = new Map<string, { x: number; y: number }>()
  for (const agent of agents) {
    positions.set(
      agent.id,
      project.layout.acquaintanceDiagram[agent.id] ??
        fallback.get(agent.id) ?? { x: 0, y: 0 }
    )
  }
  return positions
}

export function acquaintanceDiagramSvg(project: Project, locale: Locale = 'en'): string {
  const agents = project.architecture.agents
  if (agents.length === 0) return ''

  const positions = acquaintancePositions(project)

  const nodes: SvgNode[] = agents.map((agent) => {
    const position = positions.get(agent.id) ?? { x: 0, y: 0 }
    return {
      id: agent.id,
      x: position.x,
      y: position.y,
      title: agent.name,
      subtitle: agentTypeName(project, agent.agentTypeId, locale),
      badge: agent.id,
      tone: 'agent',
      shape: 'actor',
      width: 200,
      height: 120
    }
  })

  const pairs = new Map<
    string,
    { source: string; target: string; protocolIndex: number; protocolId: string; count: number }
  >()

  project.architecture.protocols.forEach((protocol, protocolIndex) => {
    for (const message of protocol.messages) {
      if (
        !message.senderAgentId ||
        !message.receiverAgentId ||
        message.senderAgentId === message.receiverAgentId
      ) {
        continue
      }
      const key = `${message.senderAgentId}->${message.receiverAgentId}:${protocol.id}`
      const existing = pairs.get(key)
      if (existing) existing.count += 1
      else {
        pairs.set(key, {
          source: message.senderAgentId,
          target: message.receiverAgentId,
          protocolIndex,
          protocolId: protocol.id,
          count: 1
        })
      }
    }
  })

  const edges: SvgEdge[] = [...pairs.values()].map((pair) => ({
    source: pair.source,
    target: pair.target,
    color: PROTOCOL_COLORS[pair.protocolIndex % PROTOCOL_COLORS.length] ?? '#6366f1',
    label: pair.count > 1 ? `${pair.protocolId} ×${pair.count}` : pair.protocolId
  }))

  return renderGraphSvg(nodes, edges, { idPrefix: 'acquaintance' })
}

function planDiagramParts(project: Project) {
  const plans = project.detailedDesign.plans
  const planIds = new Set(plans.map((plan) => plan.id))
  const events = project.detailedDesign.events.filter(
    (event) =>
      plans.some((plan) => plan.triggerEventId === event.id) ||
      event.consumerPlanIds.some((id) => planIds.has(id))
  )
  const beliefs = project.detailedDesign.beliefs.filter(
    (belief) =>
      belief.writtenByPlanIds.some((id) => planIds.has(id)) ||
      belief.readByPlanIds.some((id) => planIds.has(id))
  )
  const goals = project.specification.goals.filter((goal) =>
    plans.some((plan) => plan.subgoalIds.includes(goal.id))
  )
  const data = project.specification.data.filter((descriptor) =>
    plans.some((plan) => plan.dataIds.includes(descriptor.id))
  )
  const actions = project.specification.actions.filter((action) =>
    plans.some((plan) => plan.actionIds.includes(action.id))
  )
  const perceptions = project.specification.perceptions.filter((perception) =>
    plans.some((plan) => plan.perceptionIds.includes(perception.id))
  )

  return { plans, events, beliefs, goals, data, actions, perceptions }
}

export function planDiagramPositions(
  project: Project
): Map<string, { x: number; y: number }> {
  const { plans, events, beliefs, goals, data, actions, perceptions } =
    planDiagramParts(project)
  const fallback = new Map<string, { x: number; y: number }>()

  let leftY = 0
  const placeLeft = (id: string, height: number): void => {
    fallback.set(id, { x: COLUMN_X.left, y: leftY })
    leftY += height + 40
  }
  events.forEach((event) => placeLeft(event.id, 110))
  perceptions.forEach((perception) => placeLeft(perception.id, 160))

  plans.forEach((plan, index) => {
    fallback.set(plan.id, { x: COLUMN_X.middle, y: index * ROW_GAP })
  })
  let rightY = 0
  const placeRight = (id: string, height: number): void => {
    fallback.set(id, { x: COLUMN_X.right, y: rightY })
    rightY += height + 40
  }
  goals.forEach((goal) => placeRight(goal.id, 80))
  beliefs.forEach((belief) => placeRight(belief.id, 80))
  data.forEach((descriptor) => placeRight(descriptor.id, 80))
  actions.forEach((action) => placeRight(action.id, 160))

  const positions = new Map<string, { x: number; y: number }>()
  for (const [id, position] of fallback) {
    positions.set(id, project.layout.planDiagram[id] ?? position)
  }
  return positions
}

export function planDiagramSvg(project: Project, locale: Locale = 'en'): string {
  const { plans, events, beliefs, goals, data, actions, perceptions } =
    planDiagramParts(project)
  if (plans.length === 0) return ''

  const planIds = new Set(plans.map((plan) => plan.id))
  const positions = planDiagramPositions(project)
  const nodeAt = (
    id: string,
    title: string,
    subtitle: string,
    tone: SvgTone
  ): SvgNode => {
    const position = positions.get(id) ?? { x: 0, y: 0 }
    return { id, x: position.x, y: position.y, title, subtitle, badge: id, tone }
  }

  const nodes: SvgNode[] = [
    ...events.map((event) => ({
      ...nodeAt(event.id, event.name, `${event.kind} event`, 'event'),
      shape: 'envelope' as const,
      width: 200,
      height: 110
    })),
    ...plans.map((plan) =>
      nodeAt(plan.id, plan.name, capabilityName(project, plan.capabilityId, locale), 'plan')
    ),
    ...goals.map((goal) => nodeAt(goal.id, goal.name, `${goal.type} goal`, 'goal')),
    ...beliefs.map((belief) => nodeAt(belief.id, belief.name, belief.dataType, 'belief')),
    ...data.map((descriptor) =>
      nodeAt(
        descriptor.id,
        descriptor.name,
        translate(locale, 'diagrams.dataKindSubtitle', {
          kind: translate(locale, `enums.dataKind.${descriptor.kind}`)
        }),
        'data'
      )
    ),
    ...actions.map((action) => ({
      ...nodeAt(
        action.id,
        action.name,
        `Action · ${action.externalSystem || 'no external system'}`,
        'action'
      ),
      shape: 'banner' as const,
      width: 160,
      height: 160
    })),
    ...perceptions.map((perception) => ({
      ...nodeAt(
        perception.id,
        perception.name,
        `Perception · ${perception.externalSystem || 'no external system'}`,
        'perception'
      ),
      shape: 'star' as const,
      width: 160,
      height: 160
    }))
  ]

  const present = new Set(nodes.map((node) => node.id))
  const edges: SvgEdge[] = []
  const seen = new Set<string>()
  const addEdge = (
    source: string,
    target: string,
    color: string,
    dashed = false,
    label?: string
  ): void => {
    if (!present.has(source) || !present.has(target)) return
    const key = `${source}->${target}:${label ?? ''}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ source, target, color, dashed, label })
  }

  for (const plan of plans) {
    if (plan.triggerEventId) {
      addEdge(plan.triggerEventId, plan.id, '#475467')
    }
    for (const event of events) {
      if (event.consumerPlanIds.includes(plan.id)) {
        addEdge(event.id, plan.id, '#94a3b8', true)
      }
    }
    for (const goalId of plan.subgoalIds) {
      addEdge(plan.id, goalId, '#6366f1')
    }
    for (const invokedId of plan.invokedPlanIds) {
      addEdge(plan.id, invokedId, '#8b5cf6', true)
    }
    for (const dataId of plan.dataIds) {
      addEdge(plan.id, dataId, '#0ea5e9')
    }
    for (const actionId of plan.actionIds) {
      addEdge(plan.id, actionId, '#f59e0b')
    }
    for (const perceptionId of plan.perceptionIds) {
      addEdge(perceptionId, plan.id, '#ec4899')
    }
  }

  for (const belief of beliefs) {
    for (const planId of belief.writtenByPlanIds) {
      if (planIds.has(planId)) addEdge(planId, belief.id, '#10b981')
    }
    for (const planId of belief.readByPlanIds) {
      if (planIds.has(planId)) addEdge(belief.id, planId, '#f59e0b')
    }
  }

  for (const message of project.detailedDesign.planMessages) {
    if (!message.senderPlanId || !message.receiverPlanId) continue
    addEdge(
      message.senderPlanId,
      message.receiverPlanId,
      '#14b8a6',
      true,
      message.id
    )
  }

  return renderGraphSvg(nodes, edges, { idPrefix: 'plan-diagram' })
}

export interface DiagramExport {
  id: string
  label: string
  fileName: string
  svg: string
}

export function diagramExports(project: Project, locale: Locale = 'en'): DiagramExport[] {
  const diagrams: DiagramExport[] = [
    {
      id: 'goal-diagram',
      label: translate(locale, 'tabs.goalDiagram'),
      fileName: 'goal-diagram.svg',
      svg: goalDiagramSvg(project)
    },
    {
      id: 'role-diagram',
      label: translate(locale, 'tabs.roleDiagram'),
      fileName: 'role-diagram.svg',
      svg: roleDiagramSvg(project)
    },
    {
      id: 'data-coupling',
      label: translate(locale, 'tabs.dataCoupling'),
      fileName: 'data-coupling.svg',
      svg: dataCouplingDiagramSvg(project, locale)
    },
    {
      id: 'agent-role',
      label: translate(locale, 'tabs.agentRole'),
      fileName: 'agent-role-grouping.svg',
      svg: agentRoleDiagramSvg(project, locale)
    },
    {
      id: 'acquaintance',
      label: translate(locale, 'tabs.acquaintance'),
      fileName: 'agent-acquaintance.svg',
      svg: acquaintanceDiagramSvg(project, locale)
    },
    {
      id: 'plan-diagram',
      label: translate(locale, 'tabs.planDiagram'),
      fileName: 'plan-diagram.svg',
      svg: planDiagramSvg(project, locale)
    },
    {
      id: 'system-overview',
      label: translate(locale, 'tabs.systemOverview'),
      fileName: 'system-overview.svg',
      svg: systemOverviewSvg(project, locale)
    },
    ...project.architecture.protocols.map((protocol) => ({
      id: `protocol-${protocol.id}`,
      label: translate(locale, 'diagrams.protocolSequenceLabel', {
        id: protocol.id,
        name: protocol.name
      }),
      fileName: `protocol-${protocol.id}.svg`,
      svg: protocolSequenceSvg(protocol, project.architecture.agents, locale)
    }))
  ]

  return diagrams.filter((diagram) => diagram.svg.length > 0)
}
