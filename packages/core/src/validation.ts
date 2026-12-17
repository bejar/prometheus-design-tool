import { collectArtifacts } from './artifacts'
import { makeIssue, type IssueSeverity, type ProjectIssue } from './issues'
import type { Project } from './schema'

interface IdSets {
  goal: Set<string>
  scenario: Set<string>
  role: Set<string>
  actor: Set<string>
  perception: Set<string>
  action: Set<string>
  data: Set<string>
  agentType: Set<string>
  agent: Set<string>
  protocol: Set<string>
  dataSource: Set<string>
  message: Set<string>
  capability: Set<string>
  belief: Set<string>
  event: Set<string>
  plan: Set<string>
}

function collectIdSets(project: Project): IdSets {
  const {
    specification,
    architecture,
    detailedDesign
  } = project

  return {
    goal: new Set(specification.goals.map((item) => item.id)),
    scenario: new Set(specification.scenarios.map((item) => item.id)),
    role: new Set(specification.roles.map((item) => item.id)),
    actor: new Set(specification.actors.map((item) => item.id)),
    perception: new Set(specification.perceptions.map((item) => item.id)),
    action: new Set(specification.actions.map((item) => item.id)),
    data: new Set(specification.data.map((item) => item.id)),
    agentType: new Set(architecture.agentTypes.map((item) => item.id)),
    agent: new Set(architecture.agents.map((item) => item.id)),
    protocol: new Set(architecture.protocols.map((item) => item.id)),
    dataSource: new Set(architecture.dataSources.map((item) => item.id)),
    message: new Set(
      architecture.protocols.flatMap((protocol) =>
        protocol.messages.map((message) => message.id)
      )
    ),
    capability: new Set(detailedDesign.capabilities.map((item) => item.id)),
    belief: new Set(detailedDesign.beliefs.map((item) => item.id)),
    event: new Set(detailedDesign.events.map((item) => item.id)),
    plan: new Set(detailedDesign.plans.map((item) => item.id))
  }
}

/**
 * Checks cross-references, duplicates, cycles and methodology completeness.
 * Schema-level errors are reported separately by `validateProject`.
 */
export function validateDesign(project: Project): ProjectIssue[] {
  const issues: ProjectIssue[] = []
  const ids = collectIdSets(project)

  const add = (
    ruleId: string,
    severity: IssueSeverity,
    path: string,
    message: string,
    artifactId?: string,
    params?: Record<string, string | number>
  ): void => {
    issues.push({
      ...makeIssue(message, path, severity, { ruleId, artifactId }),
      messageKey: `validation.${ruleId}`,
      ...(params ? { params } : {})
    })
  }

  const checkRef = (
    ownerId: string,
    path: string,
    value: string | null,
    known: Set<string>,
    label: string
  ): void => {
    if (!value || known.has(value)) return
    add('unknown-reference', 'error', path, `${label} ${value} does not exist.`, ownerId, {
      id: value
    })
  }

  const checkRefs = (
    ownerId: string,
    path: string,
    values: string[],
    known: Set<string>,
    label: string
  ): void => {
    for (const value of values) {
      if (!known.has(value)) {
        add(
          'unknown-reference',
          'error',
          path,
          `${label} ${value} does not exist.`,
          ownerId,
          { id: value }
        )
      }
    }
  }

  // Duplicate identifiers -------------------------------------------------
  const occurrences = new Map<string, number>()
  for (const artifact of collectArtifacts(project)) {
    occurrences.set(artifact.id, (occurrences.get(artifact.id) ?? 0) + 1)
  }
  for (const [id, count] of occurrences) {
    if (count > 1) {
      add(
        'duplicate-id',
        'error',
        '',
        `Identifier ${id} is used by ${count} artifacts.`,
        id
      )
    }
  }

  // Persisted diagram layout ----------------------------------------------
  for (const goalId of Object.keys(project.layout.goalDiagram)) {
    if (!ids.goal.has(goalId)) {
      add(
        'layout-unknown-goal',
        'warning',
        `layout.goalDiagram.${goalId}`,
        `Saved goal layout references unknown goal ${goalId}.`
      )
    }
  }

  const allArtifactIds = new Set(occurrences.keys())
  for (const nodeId of Object.keys(project.layout.roleDiagram)) {
    if (!allArtifactIds.has(nodeId)) {
      add(
        'layout-unknown-artifact',
        'warning',
        `layout.roleDiagram.${nodeId}`,
        `Saved role layout references unknown artifact ${nodeId}.`
      )
    }
  }

  // System specification -------------------------------------------------
  const { goals, scenarios, roles, perceptions, actions, actors, data } =
    project.specification

  goals.forEach((goal, index) => {
    const path = `specification.goals.${index}`
    checkRef(goal.id, `${path}.parentId`, goal.parentId, ids.goal, 'Parent goal')

    const hasChildren = goals.some((candidate) => candidate.parentId === goal.id)
    const hasScenario = scenarios.some(
      (scenario) =>
        scenario.goalId === goal.id || scenario.relatedGoalIds.includes(goal.id)
    )
    if (!hasScenario && !hasChildren) {
      add(
        'goal-without-scenario',
        'warning',
        path,
        `Leaf goal ${goal.id} is not referenced by any scenario.`,
        goal.id
      )
    }

    const seen = new Set<string>([goal.id])
    let parentId = goal.parentId
    while (parentId) {
      if (seen.has(parentId)) {
        add(
          'goal-hierarchy-cycle',
          'error',
          `${path}.parentId`,
          `Goal ${goal.id} is part of a parent cycle.`,
          goal.id
        )
        break
      }
      seen.add(parentId)
      parentId = goals.find((candidate) => candidate.id === parentId)?.parentId ?? null
    }
  })

  scenarios.forEach((scenario, index) => {
    const path = `specification.scenarios.${index}`
    checkRef(scenario.id, `${path}.goalId`, scenario.goalId, ids.goal, 'Goal')
    checkRef(
      scenario.id,
      `${path}.parentId`,
      scenario.parentId,
      ids.scenario,
      'Parent scenario'
    )
    checkRefs(scenario.id, `${path}.actorIds`, scenario.actorIds, ids.actor, 'Actor')
    checkRefs(
      scenario.id,
      `${path}.perceptionIds`,
      scenario.perceptionIds,
      ids.perception,
      'Perception'
    )
    checkRefs(
      scenario.id,
      `${path}.actionIds`,
      scenario.actionIds,
      ids.action,
      'Action'
    )
    checkRefs(
      scenario.id,
      `${path}.relatedGoalIds`,
      scenario.relatedGoalIds,
      ids.goal,
      'Related goal'
    )
    checkRefs(
      scenario.id,
      `${path}.inputDataIds`,
      scenario.inputDataIds,
      ids.data,
      'Input data'
    )
    checkRefs(
      scenario.id,
      `${path}.outputDataIds`,
      scenario.outputDataIds,
      ids.data,
      'Output data'
    )
    checkRefs(
      scenario.id,
      `${path}.agentTypeIds`,
      scenario.agentTypeIds,
      ids.agentType,
      'Agent type'
    )
    checkRefs(scenario.id, `${path}.agentIds`, scenario.agentIds, ids.agent, 'Agent')
    if (!scenario.goalId) {
      add(
        'scenario-without-goal',
        'warning',
        path,
        `Scenario ${scenario.id} is not linked to a goal.`,
        scenario.id
      )
    }
    if (scenario.legacyPercepts.length > 0 || scenario.legacyActions.length > 0) {
      add(
        'legacy-interface-text',
        'warning',
        path,
        `Scenario ${scenario.id} still has legacy percept/action text. Re-link it and clear it.`,
        scenario.id
      )
    }

    const seenParents = new Set<string>([scenario.id])
    let parentId = scenario.parentId
    while (parentId) {
      if (seenParents.has(parentId)) {
        add(
          'scenario-hierarchy-cycle',
          'error',
          `${path}.parentId`,
          `Scenario ${scenario.id} is part of a parent cycle.`,
          scenario.id
        )
        break
      }
      seenParents.add(parentId)
      parentId =
        scenarios.find((candidate) => candidate.id === parentId)?.parentId ?? null
    }

    if (scenario.parentId && scenario.goalId) {
      const parent = scenarios.find((candidate) => candidate.id === scenario.parentId)
      if (parent?.goalId && parent.goalId !== scenario.goalId) {
        add(
          'scenario-goal-mismatch',
          'info',
          path,
          `Scenario ${scenario.id} refines ${parent.id} but targets a different goal.`,
          scenario.id
        )
      }
    }

    const available = {
      goal: new Set([
        ...(scenario.goalId ? [scenario.goalId] : []),
        ...scenario.relatedGoalIds
      ]),
      action: new Set(scenario.actionIds),
      perception: new Set(scenario.perceptionIds)
    }
    const known = {
      goal: ids.goal,
      action: ids.action,
      perception: ids.perception
    }

    scenario.executionSteps.forEach((step, stepIndex) => {
      const stepPath = `${path}.executionSteps.${stepIndex}`
      if (!known[step.kind].has(step.artifactId)) {
        add(
          'execution-step-unknown-artifact',
          'error',
          stepPath,
          `Execution step references unknown artifact ${step.artifactId}.`,
          scenario.id
        )
      } else if (!available[step.kind].has(step.artifactId)) {
        add(
          'execution-step-not-in-scenario',
          'warning',
          stepPath,
          `Execution step artifact ${step.artifactId} is not linked to scenario ${scenario.id}.`,
          scenario.id
        )
      }
    })
  })

  roles.forEach((role, index) => {
    const path = `specification.roles.${index}`
    checkRefs(role.id, `${path}.goalIds`, role.goalIds, ids.goal, 'Goal')
    checkRefs(
      role.id,
      `${path}.perceptionIds`,
      role.perceptionIds,
      ids.perception,
      'Perception'
    )
    checkRefs(role.id, `${path}.actionIds`, role.actionIds, ids.action, 'Action')
    checkRefs(
      role.id,
      `${path}.dataSourceIds`,
      role.dataSourceIds,
      ids.dataSource,
      'Data source'
    )
    checkRefs(
      role.id,
      `${path}.scenarioIds`,
      role.scenarioIds,
      ids.scenario,
      'Scenario'
    )
  })

  actors.forEach((actor, index) => {
    const path = `specification.actors.${index}`
    if (!scenarios.some((scenario) => scenario.actorIds.includes(actor.id))) {
      add(
        'actor-unused',
        'info',
        path,
        `Actor ${actor.id} participates in no scenario.`,
        actor.id
      )
    }
  })

  const usedPerceptions = new Set<string>()
  const usedActions = new Set<string>()
  for (const scenario of scenarios) {
    for (const id of scenario.perceptionIds) usedPerceptions.add(id)
    for (const id of scenario.actionIds) usedActions.add(id)
  }
  for (const agent of project.architecture.agents) {
    for (const id of agent.perceptionIds) usedPerceptions.add(id)
    for (const id of agent.actionIds) usedActions.add(id)
  }

  perceptions.forEach((descriptor, index) => {
    const path = `specification.perceptions.${index}`
    checkRefs(
      descriptor.id,
      `${path}.dataIds`,
      descriptor.dataIds,
      ids.data,
      'Data descriptor'
    )
    checkRef(descriptor.id, `${path}.actorId`, descriptor.actorId, ids.actor, 'Actor')
    if (!descriptor.actorId) {
      add(
        'perception-without-actor',
        'info',
        path,
        `Perception ${descriptor.id} has no generating actor.`,
        descriptor.id
      )
    }
    if (!descriptor.externalSystem.trim()) {
      add(
        'perception-without-external-system',
        'info',
        path,
        `Perception ${descriptor.id} has no external system.`,
        descriptor.id
      )
    }
    if (!usedPerceptions.has(descriptor.id)) {
      add(
        'perception-unused',
        'warning',
        path,
        `Perception ${descriptor.id} is not used by any scenario or agent.`,
        descriptor.id
      )
    }
  })

  actions.forEach((descriptor, index) => {
    const path = `specification.actions.${index}`
    checkRefs(
      descriptor.id,
      `${path}.dataIds`,
      descriptor.dataIds,
      ids.data,
      'Data descriptor'
    )
    checkRef(descriptor.id, `${path}.actorId`, descriptor.actorId, ids.actor, 'Actor')
    if (!descriptor.actorId) {
      add(
        'action-without-actor',
        'error',
        path,
        `Action ${descriptor.id} has no receiving actor.`,
        descriptor.id
      )
    }
    if (!descriptor.externalSystem.trim()) {
      add(
        'action-without-external-system',
        'info',
        path,
        `Action ${descriptor.id} has no external system.`,
        descriptor.id
      )
    }
    if (!usedActions.has(descriptor.id)) {
      add(
        'action-unused',
        'warning',
        path,
        `Action ${descriptor.id} is not used by any scenario or agent.`,
        descriptor.id
      )
    }
  })

  data.forEach((descriptor, index) => {
    const path = `specification.data.${index}`
    descriptor.fields.forEach((field, fieldIndex) => {
      if (!field.name.trim()) {
        add(
          'empty-field-name',
          'warning',
          `${path}.fields.${fieldIndex}.name`,
          `Field ${fieldIndex + 1} of ${descriptor.id} has no name.`,
          descriptor.id
        )
      }
    })
  })

  // Architectural design --------------------------------------------------
  const { agentTypes, agents, protocols, dataSources } = project.architecture

  agentTypes.forEach((agentType, index) => {
    if (!agents.some((agent) => agent.agentTypeId === agentType.id)) {
      add(
        'agent-type-without-agent',
        'info',
        `architecture.agentTypes.${index}`,
        `Agent type ${agentType.id} has no agent instance.`,
        agentType.id
      )
    }
  })

  agents.forEach((agent, index) => {
    const path = `architecture.agents.${index}`
    checkRef(agent.id, `${path}.agentTypeId`, agent.agentTypeId, ids.agentType, 'Agent type')
    checkRefs(agent.id, `${path}.roleIds`, agent.roleIds, ids.role, 'Role')
    checkRefs(
      agent.id,
      `${path}.perceptionIds`,
      agent.perceptionIds,
      ids.perception,
      'Perception'
    )
    checkRefs(agent.id, `${path}.actionIds`, agent.actionIds, ids.action, 'Action')
    if (!scenarios.some((scenario) => scenario.agentIds.includes(agent.id))) {
      add(
        'agent-without-scenario',
        'warning',
        path,
        `Agent ${agent.id} is not assigned to any scenario.`,
        agent.id
      )
    }
    if (agent.roleIds.length === 0) {
      add(
        'agent-without-role',
        'info',
        path,
        `Agent ${agent.id} does not group any role.`,
        agent.id
      )
    }
    if (agent.legacyPercepts.length > 0 || agent.legacyActions.length > 0) {
      add(
        'legacy-interface-text',
        'warning',
        path,
        `Agent ${agent.id} still has legacy percept/action text. Re-link it and clear it.`,
        agent.id
      )
    }
  })

  protocols.forEach((protocol, index) => {
    const path = `architecture.protocols.${index}`
    checkRefs(protocol.id, `${path}.agentIds`, protocol.agentIds, ids.agent, 'Agent')

    if (protocol.messages.length === 0) {
      add(
        'protocol-without-messages',
        'warning',
        path,
        `Protocol ${protocol.id} has no messages.`,
        protocol.id
      )
    }

    const orders = new Map<number, string[]>()
    protocol.messages.forEach((message, messageIndex) => {
      const messagePath = `${path}.messages.${messageIndex}`
      checkRef(
        message.id,
        `${messagePath}.senderAgentId`,
        message.senderAgentId,
        ids.agent,
        'Sender agent'
      )
      checkRef(
        message.id,
        `${messagePath}.receiverAgentId`,
        message.receiverAgentId,
        ids.agent,
        'Receiver agent'
      )
      checkRefs(
        message.id,
        `${messagePath}.dataIds`,
        message.dataIds,
        ids.data,
        'Data descriptor'
      )

      if (!message.senderAgentId || !message.receiverAgentId) {
        add(
          'message-without-endpoints',
          'warning',
          messagePath,
          `Message ${message.id} needs both a sender and a receiver.`,
          message.id
        )
      }

      const orderIds = orders.get(message.order) ?? []
      orderIds.push(message.id)
      orders.set(message.order, orderIds)
    })

    for (const [order, messageIds] of orders) {
      if (messageIds.length > 1) {
        add(
          'duplicate-message-order',
          'warning',
          path,
          `Messages ${messageIds.join(', ')} share order ${order} in ${protocol.id}.`,
          protocol.id
        )
      }
    }
  })

  dataSources.forEach((dataSource, index) => {
    const path = `architecture.dataSources.${index}`
    checkRefs(dataSource.id, `${path}.dataIds`, dataSource.dataIds, ids.data, 'Data descriptor')

    if (dataSource.dataIds.length === 0) {
      add(
        'data-source-without-data',
        'warning',
        path,
        `Data source ${dataSource.id} does not store any data descriptor.`,
        dataSource.id
      )
    }
    if (!roles.some((role) => role.dataSourceIds.includes(dataSource.id))) {
      add(
        'data-source-unused',
        'info',
        path,
        `Data source ${dataSource.id} is not linked to any role.`,
        dataSource.id
      )
    }
  })

  // Detailed design -------------------------------------------------------
  const { capabilities, beliefs, events, plans, planMessages } = project.detailedDesign

  capabilities.forEach((capability, index) => {
    const path = `detailedDesign.capabilities.${index}`
    checkRefs(capability.id, `${path}.agentIds`, capability.agentIds, ids.agent, 'Agent')
    checkRefs(capability.id, `${path}.planIds`, capability.planIds, ids.plan, 'Plan')
    checkRefs(capability.id, `${path}.beliefIds`, capability.beliefIds, ids.belief, 'Belief')
    checkRefs(capability.id, `${path}.eventIds`, capability.eventIds, ids.event, 'Event')

    if (capability.agentIds.length === 0) {
      add(
        'capability-without-agent',
        'warning',
        path,
        `Capability ${capability.id} has no owner agent.`,
        capability.id
      )
    }
  })

  beliefs.forEach((belief, index) => {
    const path = `detailedDesign.beliefs.${index}`
    checkRef(belief.id, `${path}.ownerAgentId`, belief.ownerAgentId, ids.agent, 'Agent')
    checkRefs(
      belief.id,
      `${path}.writtenByPlanIds`,
      belief.writtenByPlanIds,
      ids.plan,
      'Plan'
    )
    checkRefs(belief.id, `${path}.readByPlanIds`, belief.readByPlanIds, ids.plan, 'Plan')

    if (belief.readByPlanIds.length > 0 && belief.writtenByPlanIds.length === 0) {
      add(
        'belief-read-not-written',
        'warning',
        path,
        `Belief ${belief.id} is read by plans but never written by one.`,
        belief.id
      )
    }
  })

  events.forEach((event, index) => {
    const path = `detailedDesign.events.${index}`
    checkRef(event.id, `${path}.producerAgentId`, event.producerAgentId, ids.agent, 'Agent')
    checkRefs(
      event.id,
      `${path}.consumerPlanIds`,
      event.consumerPlanIds,
      ids.plan,
      'Plan'
    )
    checkRefs(
      event.id,
      `${path}.payloadDataIds`,
      event.payloadDataIds,
      ids.data,
      'Data descriptor'
    )

    if (event.consumerPlanIds.length === 0) {
      add(
        'event-without-consumer',
        'warning',
        path,
        `Event ${event.id} is not consumed by any plan.`,
        event.id
      )
    }
    if (event.kind === 'message' && !event.producerAgentId) {
      add(
        'message-event-without-producer',
        'warning',
        path,
        `Message event ${event.id} has no producer agent.`,
        event.id
      )
    }
  })

  plans.forEach((plan, index) => {
    const path = `detailedDesign.plans.${index}`
    checkRef(plan.id, `${path}.capabilityId`, plan.capabilityId, ids.capability, 'Capability')
    checkRef(plan.id, `${path}.triggerEventId`, plan.triggerEventId, ids.event, 'Event')
    checkRefs(plan.id, `${path}.scenarioIds`, plan.scenarioIds, ids.scenario, 'Scenario')
    checkRefs(plan.id, `${path}.actionIds`, plan.actionIds, ids.action, 'Action')
    checkRefs(
      plan.id,
      `${path}.perceptionIds`,
      plan.perceptionIds,
      ids.perception,
      'Perception'
    )
    checkRefs(plan.id, `${path}.subgoalIds`, plan.subgoalIds, ids.goal, 'Goal')
    checkRefs(
      plan.id,
      `${path}.invokedPlanIds`,
      plan.invokedPlanIds,
      ids.plan,
      'Plan'
    )
    checkRefs(plan.id, `${path}.dataIds`, plan.dataIds, ids.data, 'Data descriptor')

    if (!plan.capabilityId) {
      add(
        'plan-without-capability',
        'info',
        path,
        `Plan ${plan.id} is not linked to a capability and therefore has no owner.`,
        plan.id
      )
    }
    if (!plan.triggerEventId) {
      add(
        'plan-without-trigger',
        'warning',
        path,
        `Plan ${plan.id} has no trigger event.`,
        plan.id
      )
    }
    if (plan.scenarioIds.length === 0) {
      add(
        'plan-without-scenario',
        'info',
        path,
        `Plan ${plan.id} is not linked to any scenario.`,
        plan.id
      )
    }
    if (plan.invokedPlanIds.includes(plan.id)) {
      add(
        'plan-invokes-itself',
        'error',
        `${path}.invokedPlanIds`,
        `Plan ${plan.id} invokes itself.`,
        plan.id
      )
    }
  })

  planMessages.forEach((message, index) => {
    const path = `detailedDesign.planMessages.${index}`
    checkRef(message.id, `${path}.senderPlanId`, message.senderPlanId, ids.plan, 'Sender plan')
    checkRef(
      message.id,
      `${path}.receiverPlanId`,
      message.receiverPlanId,
      ids.plan,
      'Receiver plan'
    )
    checkRefs(message.id, `${path}.dataIds`, message.dataIds, ids.data, 'Data descriptor')

    if (!message.senderPlanId) {
      add(
        'plan-message-without-sender',
        'warning',
        path,
        `Plan message ${message.id} has no sender plan.`,
        message.id
      )
    }
    if (!message.receiverPlanId) {
      add(
        'plan-message-without-receiver',
        'warning',
        path,
        `Plan message ${message.id} has no receiver plan.`,
        message.id
      )
    }
    if (
      message.senderPlanId &&
      message.receiverPlanId &&
      message.senderPlanId === message.receiverPlanId
    ) {
      add(
        'plan-message-same-plan',
        'warning',
        path,
        `Plan message ${message.id} has the same sender and receiver.`,
        message.id
      )
    }
    if (message.dataIds.length === 0) {
      add(
        'plan-message-without-data',
        'info',
        path,
        `Plan message ${message.id} carries no data descriptor.`,
        message.id
      )
    }
  })

  const rank: Record<IssueSeverity, number> = { error: 0, warning: 1, info: 2 }
  return issues.sort(
    (a, b) =>
      rank[a.severity] - rank[b.severity] ||
      a.path.localeCompare(b.path) ||
      a.message.localeCompare(b.message)
  )
}
