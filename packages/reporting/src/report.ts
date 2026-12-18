import {
  agentsForPlan,
  buildScenarioForest,
  effectiveActionIds,
  effectivePerceptionIds
} from '@prometheus/core'
import { translate, type Locale } from '@prometheus/i18n'
import type {
  DataDescriptor,
  Plan,
  Project,
  Protocol,
  ScenarioTreeNode,
  UseCaseScenario
} from '@prometheus/core'
import {
  acquaintanceDiagramSvg,
  agentRoleDiagramSvg,
  dataCouplingDiagramSvg,
  goalDiagramSvg,
  planDiagramSvg,
  roleDiagramSvg,
  systemOverviewSvg
} from './diagrams'
import { protocolSequenceSvg } from './sequence'
import { escapeXml } from './xml'

export const REPORT_KINDS = [
  { value: 'full', label: 'Full design document' },
  { value: 'specification', label: 'System specification' },
  { value: 'architecture', label: 'Architectural design' },
  { value: 'detailedDesign', label: 'Detailed design' },
  { value: 'traceability', label: 'Traceability matrix' }
] as const

export type ReportKind = (typeof REPORT_KINDS)[number]['value']

export interface GeneratedReport {
  title: string
  fileName: string
  html: string
  sections: string[]
}

interface ReportSection {
  id: string
  title: string
  body: string
}

const REPORT_FILE_SUFFIX: Record<ReportKind, string> = {
  full: 'full-design',
  specification: 'system-specification',
  architecture: 'architectural-design',
  detailedDesign: 'detailed-design',
  traceability: 'traceability-matrix'
}

/* ------------------------------------------------------------------ */
/* Small HTML helpers                                                  */
/* ------------------------------------------------------------------ */

function code(value: string): string {
  return `<code>${escapeXml(value)}</code>`
}

function optional(value: string | null | undefined): string {
  return value ? escapeXml(value) : '<span class="muted">—</span>'
}

function enumLabel(locale: Locale, namespace: string, value: string): string {
  if (locale === 'en') return value
  const key = `enums.${namespace}.${value}`
  const translated = translate(locale, key)
  return translated === key ? value : translated
}

function idList(values: string[]): string {
  return values.length > 0
    ? values.map((value) => code(value)).join('<br>')
    : '<span class="muted">—</span>'
}

function plainList(values: string[]): string {
  return values.length > 0
    ? values.map((value) => escapeXml(value)).join('<br>')
    : '<span class="muted">—</span>'
}

function nameCell(name: string, description: string): string {
  return description
    ? `${escapeXml(name)}<br><span class="muted">${escapeXml(description)}</span>`
    : escapeXml(name)
}

function heading(locale: Locale, level: 3 | 4 | 5, key: string): string {
  return `<h${level}>${escapeXml(translate(locale, key))}</h${level}>`
}

function table(headers: string[], rows: string[][], locale: Locale): string {
  if (rows.length === 0) {
    return `<p class="muted">${escapeXml(translate(locale, 'common.noEntries'))}</p>`
  }
  return `<table>
<thead><tr>${headers.map((header) => `<th>${escapeXml(header)}</th>`).join('')}</tr></thead>
<tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('\n')}</tbody>
</table>`
}

function definitionList(pairs: Array<[string, string]>): string {
  return `<dl class="inline-dl">${pairs
    .map(
      ([term, description]) =>
        `<dt>${escapeXml(term)}</dt><dd>${description}</dd>`
    )
    .join('')}</dl>`
}

function stepsList(steps: Array<{ description: string }>, locale: Locale): string {
  if (steps.length === 0) {
    return `<p class="muted">${escapeXml(translate(locale, 'reportBody.scenario.noSteps'))}</p>`
  }
  return `<ol>${steps
    .map((step) => `<li>${escapeXml(step.description)}</li>`)
    .join('')}</ol>`
}

function figure(svg: string, caption: string): string {
  if (!svg) return ''
  return `<figure>${svg}<figcaption>${escapeXml(caption)}</figcaption></figure>`
}

/* ------------------------------------------------------------------ */
/* Phase sections                                                      */
/* ------------------------------------------------------------------ */

function scenarioBlock(
  project: Project,
  scenario: UseCaseScenario,
  locale: Locale
): string {
  const alternates = scenario.alternatePaths
    .map(
      (path) =>
        `<h5>${escapeXml(
          translate(locale, 'reportBody.scenario.alternatePath', {
            name: path.name
          })
        )}</h5>${stepsList(path.steps, locale)}`
    )
    .join('')

  const execution =
    scenario.executionSteps.length > 0
      ? `${heading(locale, 5, 'reportBody.scenario.executionSteps')}<ol>${scenario.executionSteps
          .map((step) => {
            const name =
              step.kind === 'goal'
                ? project.specification.goals.find((item) => item.id === step.artifactId)
                    ?.name
                : step.kind === 'action'
                  ? project.specification.actions.find(
                      (item) => item.id === step.artifactId
                    )?.name
                  : project.specification.perceptions.find(
                      (item) => item.id === step.artifactId
                    )?.name
            return `<li>${escapeXml(
              translate(locale, `reportBody.stepKind.${step.kind}`)
            )} ${code(step.artifactId)}${
              name ? ` · ${escapeXml(name)}` : ''
            }</li>`
          })
          .join('')}</ol>`
      : ''

  const links: Array<[string, string]> = [
    [translate(locale, 'artifacts.goal.one'), scenario.goalId ? code(scenario.goalId) : optional(null)],
    [translate(locale, 'fields.relatedGoals'), idList(scenario.relatedGoalIds)],
    [translate(locale, 'artifacts.actor.many'), idList(scenario.actorIds)],
    [translate(locale, 'artifacts.perception.many'), idList(scenario.perceptionIds)],
    [translate(locale, 'artifacts.action.many'), idList(scenario.actionIds)],
    [translate(locale, 'fields.inputData'), idList(scenario.inputDataIds)],
    [translate(locale, 'fields.outputData'), idList(scenario.outputDataIds)],
    [translate(locale, 'artifacts.agentType.many'), idList(scenario.agentTypeIds)],
    [translate(locale, 'artifacts.agent.many'), idList(scenario.agentIds)]
  ]
  const legacy = [...scenario.legacyPercepts, ...scenario.legacyActions]
  if (legacy.length > 0) {
    links.push([
      translate(locale, 'reportBody.scenario.legacyText'),
      plainList(legacy)
    ])
  }

  return `<div class="artifact-block">
<h4>${code(scenario.id)} ${escapeXml(scenario.name)}</h4>
${scenario.description ? `<p>${escapeXml(scenario.description)}</p>` : ''}
${definitionList(links)}
${heading(locale, 5, 'reportBody.scenario.normalPath')}
${stepsList(scenario.normalPath, locale)}
${alternates}
${execution}
</div>`
}

function scenarioTreeBlocks(
  project: Project,
  nodes: ScenarioTreeNode[],
  locale: Locale
): string {
  return nodes
    .map(
      (node) => `<div class="scenario-node">
${
  node.scenario.parentId
    ? `<p class="scenario-parent">${escapeXml(
        translate(locale, 'reportBody.scenario.subScenarioOf')
      )} ${code(node.scenario.parentId)}</p>`
    : ''
}
${scenarioBlock(project, node.scenario, locale)}
${
  node.children.length > 0
    ? `<div class="scenario-children">${scenarioTreeBlocks(project, node.children, locale)}</div>`
    : ''
}
</div>`
    )
    .join('')
}

function dataBlock(descriptor: DataDescriptor, locale: Locale): string {
  return `<div class="artifact-block">
<h4>${code(descriptor.id)} ${escapeXml(descriptor.name)} <span class="muted">(${escapeXml(
    enumLabel(locale, 'dataKind', descriptor.kind)
  )})</span></h4>
${descriptor.description ? `<p>${escapeXml(descriptor.description)}</p>` : ''}
${table(
  [
    translate(locale, 'reportBody.table.field'),
    translate(locale, 'common.type'),
    translate(locale, 'fields.description')
  ],
  descriptor.fields.map((field) => [
    escapeXml(field.name),
    code(field.type),
    escapeXml(field.description)
  ]),
  locale
)}
</div>`
}

function specificationSection(project: Project, locale: Locale): ReportSection {
  const { goals, scenarios, roles, perceptions, actions, actors, data } =
    project.specification

  const body = [
    heading(locale, 3, 'artifacts.goal.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'common.type'),
        translate(locale, 'fields.priority'),
        translate(locale, 'reportBody.table.parent')
      ],
      goals.map((goal) => [
        code(goal.id),
        nameCell(goal.name, goal.description),
        escapeXml(enumLabel(locale, 'goalType', goal.type)),
        escapeXml(enumLabel(locale, 'priority', goal.priority)),
        goal.parentId ? code(goal.parentId) : optional(null)
      ]),
      locale
    ),
    figure(
      goalDiagramSvg(project),
      translate(locale, 'reportBody.figure.goalHierarchy')
    ),

    heading(locale, 3, 'artifacts.scenario.many'),
    scenarios.length > 0
      ? scenarioTreeBlocks(project, buildScenarioForest(scenarios), locale)
      : `<p class="muted">${escapeXml(translate(locale, 'reportBody.scenario.none'))}</p>`,

    heading(locale, 3, 'artifacts.role.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'artifacts.goal.many'),
        translate(locale, 'artifacts.perception.many'),
        translate(locale, 'artifacts.action.many'),
        translate(locale, 'artifacts.dataSource.many'),
        translate(locale, 'reportBody.table.scenarios'),
        translate(locale, 'fields.responsibilities')
      ],
      roles.map((role) => [
        code(role.id),
        nameCell(role.name, role.description),
        idList(role.goalIds),
        idList(role.perceptionIds),
        idList(role.actionIds),
        idList(role.dataSourceIds),
        idList(role.scenarioIds),
        plainList(role.responsibilities)
      ]),
      locale
    ),
    figure(
      roleDiagramSvg(project),
      translate(locale, 'reportBody.figure.roleAssociations')
    ),

    heading(locale, 3, 'artifacts.actor.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'fields.kind'),
        translate(locale, 'reportBody.table.scenarios')
      ],
      actors.map((actor) => [
        code(actor.id),
        nameCell(actor.name, actor.description),
        escapeXml(enumLabel(locale, 'actorKind', actor.kind)),
        idList(
          scenarios
            .filter((scenario) => scenario.actorIds.includes(actor.id))
            .map((scenario) => scenario.id)
        )
      ]),
      locale
    ),

    heading(locale, 3, 'artifacts.perception.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'artifacts.actor.one'),
        translate(locale, 'reportBody.table.sourceExternalSystem'),
        translate(locale, 'reportBody.table.data')
      ],
      perceptions.map((descriptor) => [
        code(descriptor.id),
        nameCell(descriptor.name, descriptor.description),
        descriptor.actorId ? code(descriptor.actorId) : optional(null),
        optional(descriptor.externalSystem),
        idList(descriptor.dataIds)
      ]),
      locale
    ),

    heading(locale, 3, 'artifacts.action.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'artifacts.actor.one'),
        translate(locale, 'reportBody.table.targetExternalSystem'),
        translate(locale, 'reportBody.table.data')
      ],
      actions.map((descriptor) => [
        code(descriptor.id),
        nameCell(descriptor.name, descriptor.description),
        descriptor.actorId ? code(descriptor.actorId) : optional(null),
        optional(descriptor.externalSystem),
        idList(descriptor.dataIds)
      ]),
      locale
    ),

    heading(locale, 3, 'artifacts.data.many'),
    data.length > 0
      ? data.map((descriptor) => dataBlock(descriptor, locale)).join('')
      : `<p class="muted">${escapeXml(translate(locale, 'reportBody.spec.noData'))}</p>`
  ].join('\n')

  return {
    id: 'specification',
    title: translate(locale, 'reportSections.specification'),
    body
  }
}

function protocolBlock(
  project: Project,
  protocol: Protocol,
  locale: Locale
): string {
  const messages = [...protocol.messages].sort((a, b) => a.order - b.order)
  return `<div class="artifact-block">
<h4>${code(protocol.id)} ${escapeXml(protocol.name)}</h4>
${protocol.description ? `<p>${escapeXml(protocol.description)}</p>` : ''}
${definitionList([
  [translate(locale, 'reportBody.protocol.participants'), plainList(protocol.roleNames)],
  [translate(locale, 'artifacts.agent.many'), idList(protocol.agentIds)]
])}
${table(
  [
    translate(locale, 'fields.order'),
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'reportBody.table.message'),
    translate(locale, 'fields.sender'),
    translate(locale, 'fields.receiver'),
    translate(locale, 'fields.content'),
    translate(locale, 'reportBody.table.data')
  ],
  messages.map((message) => [
    String(message.order),
    code(message.id),
    nameCell(message.name, message.description),
    message.senderAgentId ? code(message.senderAgentId) : optional(null),
    message.receiverAgentId ? code(message.receiverAgentId) : optional(null),
    optional(message.content),
    idList(message.dataIds)
  ]),
  locale
)}
${figure(
  protocolSequenceSvg(protocol, project.architecture.agents),
  translate(locale, 'reportBody.figure.messageSequence', { id: protocol.id })
)}
</div>`
}

function architectureSection(project: Project, locale: Locale): ReportSection {
  const { agentTypes, agents, protocols, dataSources } = project.architecture

  const body = [
    heading(locale, 3, 'artifacts.agentType.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name')
      ],
      agentTypes.map((agentType) => [
        code(agentType.id),
        nameCell(agentType.name, agentType.description)
      ]),
      locale
    ),

    heading(locale, 3, 'artifacts.agent.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'fields.agentType'),
        translate(locale, 'fields.roles'),
        translate(locale, 'reportBody.table.scenarios'),
        translate(locale, 'artifacts.perception.many'),
        translate(locale, 'artifacts.action.many'),
        translate(locale, 'reportBody.table.legacy')
      ],
      agents.map((agent) => [
        code(agent.id),
        nameCell(agent.name, agent.description),
        agent.agentTypeId ? code(agent.agentTypeId) : optional(null),
        idList(agent.roleIds),
        idList(
          project.specification.scenarios
            .filter((scenario) => scenario.agentIds.includes(agent.id))
            .map((scenario) => scenario.id)
        ),
        idList(effectivePerceptionIds(project, agent)),
        idList(effectiveActionIds(project, agent)),
        [...agent.legacyPercepts, ...agent.legacyActions].length > 0
          ? plainList([...agent.legacyPercepts, ...agent.legacyActions])
          : optional(null)
      ]),
      locale
    ),

    heading(locale, 3, 'reportBody.architecture.agentRoleGrouping'),
    figure(
      agentRoleDiagramSvg(project),
      translate(locale, 'reportBody.figure.agentRole')
    ),

    heading(locale, 3, 'artifacts.dataSource.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'fields.kind'),
        translate(locale, 'fields.technology'),
        translate(locale, 'reportBody.table.data'),
        translate(locale, 'fields.roles')
      ],
      dataSources.map((dataSource) => [
        code(dataSource.id),
        nameCell(dataSource.name, dataSource.description),
        escapeXml(enumLabel(locale, 'dataSourceKind', dataSource.kind)),
        optional(dataSource.technology),
        idList(dataSource.dataIds),
        idList(
          project.specification.roles
            .filter((role) => role.dataSourceIds.includes(dataSource.id))
            .map((role) => role.id)
        )
      ]),
      locale
    ),

    heading(locale, 3, 'artifacts.protocol.many'),
    protocols.length > 0
      ? protocols.map((protocol) => protocolBlock(project, protocol, locale)).join('')
      : `<p class="muted">${escapeXml(translate(locale, 'reportBody.protocol.none'))}</p>`,

    heading(locale, 3, 'reportBody.architecture.dataCoupling'),
    figure(
      dataCouplingDiagramSvg(project),
      translate(locale, 'reportBody.figure.dataCoupling')
    ),

    heading(locale, 3, 'reportBody.architecture.systemOverview'),
    figure(
      systemOverviewSvg(project),
      translate(locale, 'reportBody.figure.systemOverview')
    ),

    heading(locale, 3, 'reportBody.architecture.acquaintance'),
    figure(
      acquaintanceDiagramSvg(project),
      translate(locale, 'reportBody.figure.acquaintance')
    )
  ].join('\n')

  return {
    id: 'architecture',
    title: translate(locale, 'reportSections.architecture'),
    body
  }
}

function planBlock(project: Project, plan: Plan, locale: Locale): string {
  const sent = project.detailedDesign.planMessages
    .filter((message) => message.senderPlanId === plan.id)
    .map((message) => message.id)
  const received = project.detailedDesign.planMessages
    .filter((message) => message.receiverPlanId === plan.id)
    .map((message) => message.id)

  return `<div class="artifact-block">
<h4>${code(plan.id)} ${escapeXml(plan.name)}</h4>
${plan.description ? `<p>${escapeXml(plan.description)}</p>` : ''}
${definitionList([
  [
    translate(locale, 'artifacts.capability.one'),
    plan.capabilityId ? code(plan.capabilityId) : optional(null)
  ],
  [
    translate(locale, 'reportBody.plan.ownedByAgents'),
    idList(agentsForPlan(project, plan).map((agent) => agent.id))
  ],
  [translate(locale, 'reportBody.plan.performsActions'), idList(plan.actionIds)],
  [
    translate(locale, 'reportBody.plan.receivesPerceptions'),
    idList(plan.perceptionIds)
  ],
  [translate(locale, 'reportBody.plan.sends'), idList(sent)],
  [translate(locale, 'reportBody.plan.receives'), idList(received)],
  [
    translate(locale, 'fields.triggerEvent'),
    plan.triggerEventId ? code(plan.triggerEventId) : optional(null)
  ],
  [translate(locale, 'reportBody.table.scenarios'), idList(plan.scenarioIds)],
  [translate(locale, 'reportBody.plan.subgoals'), idList(plan.subgoalIds)],
  [translate(locale, 'reportBody.plan.invokes'), idList(plan.invokedPlanIds)],
  [translate(locale, 'reportBody.table.data'), idList(plan.dataIds)]
])}
${
  plan.context
    ? `${heading(locale, 5, 'reportBody.plan.context')}<pre>${escapeXml(plan.context)}</pre>`
    : ''
}
${
  plan.body
    ? `${heading(locale, 5, 'reportBody.plan.body')}<pre>${escapeXml(plan.body)}</pre>`
    : ''
}
</div>`
}

function detailedDesignSection(project: Project, locale: Locale): ReportSection {
  const { capabilities, beliefs, events, plans, planMessages } = project.detailedDesign

  const body = [
    heading(locale, 3, 'artifacts.capability.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'artifacts.agent.many'),
        translate(locale, 'artifacts.plan.many'),
        translate(locale, 'artifacts.belief.many'),
        translate(locale, 'artifacts.event.many')
      ],
      capabilities.map((capability) => [
        code(capability.id),
        nameCell(capability.name, capability.description),
        idList(capability.agentIds),
        idList(capability.planIds),
        idList(capability.beliefIds),
        idList(capability.eventIds)
      ]),
      locale
    ),

    heading(locale, 3, 'artifacts.belief.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'reportBody.table.owner'),
        translate(locale, 'common.type'),
        translate(locale, 'reportBody.table.writtenBy'),
        translate(locale, 'reportBody.table.readBy')
      ],
      beliefs.map((belief) => [
        code(belief.id),
        nameCell(belief.name, belief.description),
        belief.ownerAgentId ? code(belief.ownerAgentId) : optional(null),
        code(belief.dataType),
        idList(belief.writtenByPlanIds),
        idList(belief.readByPlanIds)
      ]),
      locale
    ),

    heading(locale, 3, 'artifacts.event.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'fields.kind'),
        translate(locale, 'reportBody.table.producer'),
        translate(locale, 'reportBody.table.consumedBy'),
        translate(locale, 'reportBody.table.payload')
      ],
      events.map((event) => [
        code(event.id),
        nameCell(event.name, event.description),
        escapeXml(enumLabel(locale, 'eventKind', event.kind)),
        event.producerAgentId ? code(event.producerAgentId) : optional(null),
        idList(event.consumerPlanIds),
        idList(event.payloadDataIds)
      ]),
      locale
    ),

    heading(locale, 3, 'artifacts.plan.many'),
    plans.length > 0
      ? plans.map((plan) => planBlock(project, plan, locale)).join('')
      : `<p class="muted">${escapeXml(translate(locale, 'reportBody.plan.none'))}</p>`,

    heading(locale, 3, 'artifacts.planMessage.many'),
    table(
      [
        translate(locale, 'reportBody.table.id'),
        translate(locale, 'fields.name'),
        translate(locale, 'fields.sender'),
        translate(locale, 'fields.receiver'),
        translate(locale, 'fields.content'),
        translate(locale, 'reportBody.table.data')
      ],
      planMessages.map((message) => [
        code(message.id),
        nameCell(message.name, message.description),
        message.senderPlanId ? code(message.senderPlanId) : optional(null),
        message.receiverPlanId ? code(message.receiverPlanId) : optional(null),
        optional(message.content),
        idList(message.dataIds)
      ]),
      locale
    ),

    heading(locale, 3, 'reportBody.plan.diagram'),
    figure(
      planDiagramSvg(project),
      translate(locale, 'reportBody.figure.plan')
    )
  ].join('\n')

  return {
    id: 'detailed-design',
    title: translate(locale, 'reportSections.detailedDesign'),
    body
  }
}

function traceabilitySection(project: Project, locale: Locale): ReportSection {
  const scenarios = project.specification.scenarios
  const agents = project.architecture.agents
  const plans = project.detailedDesign.plans

  const rows = project.specification.goals.map((goal) => {
    const relatedScenarios = scenarios.filter(
      (scenario) =>
        scenario.goalId === goal.id || scenario.relatedGoalIds.includes(goal.id)
    )
    const scenarioIds = new Set(relatedScenarios.map((scenario) => scenario.id))
    const agentTypeIds = [
      ...new Set(relatedScenarios.flatMap((scenario) => scenario.agentTypeIds))
    ]
    const agentIds = [
      ...new Set(relatedScenarios.flatMap((scenario) => scenario.agentIds))
    ]
    const relatedPlans = plans.filter(
      (plan) =>
        plan.subgoalIds.includes(goal.id) ||
        plan.scenarioIds.some((id) => scenarioIds.has(id))
    )

    return [
      `${code(goal.id)}<br>${escapeXml(goal.name)}`,
      idList([...scenarioIds]),
      idList(agentTypeIds),
      idList(agentIds),
      idList(relatedPlans.map((plan) => plan.id))
    ]
  })

  const perceptionRows = project.specification.perceptions.map((perception) => [
    `${code(perception.id)}<br>${escapeXml(perception.name)}`,
    perception.actorId ? code(perception.actorId) : optional(null),
    optional(perception.externalSystem),
    idList(perception.dataIds),
    idList(
      scenarios
        .filter((scenario) => scenario.perceptionIds.includes(perception.id))
        .map((scenario) => scenario.id)
    ),
    idList(
      agents
        .filter((agent) => agent.perceptionIds.includes(perception.id))
        .map((agent) => agent.id)
    ),
    idList(
      project.detailedDesign.plans
        .filter((plan) => plan.perceptionIds.includes(perception.id))
        .map((plan) => plan.id)
    )
  ])

  const actionRows = project.specification.actions.map((action) => [
    `${code(action.id)}<br>${escapeXml(action.name)}`,
    action.actorId ? code(action.actorId) : optional(null),
    optional(action.externalSystem),
    idList(action.dataIds),
    idList(
      scenarios
        .filter((scenario) => scenario.actionIds.includes(action.id))
        .map((scenario) => scenario.id)
    ),
    idList(
      agents
        .filter((agent) => agent.actionIds.includes(action.id))
        .map((agent) => agent.id)
    ),
    idList(
      project.detailedDesign.plans
        .filter((plan) => plan.actionIds.includes(action.id))
        .map((plan) => plan.id)
    )
  ])

  const roleRows = project.specification.roles.map((role) => [
    `${code(role.id)}<br>${escapeXml(role.name)}`,
    idList(role.goalIds),
    idList(role.perceptionIds),
    idList(role.actionIds),
    idList(role.dataSourceIds),
    idList(role.scenarioIds)
  ])

  const body = `<p>${escapeXml(translate(locale, 'reportBody.traceability.note'))}</p>
${table(
  [
    translate(locale, 'artifacts.goal.one'),
    translate(locale, 'reportBody.table.scenarios'),
    translate(locale, 'artifacts.agentType.many'),
    translate(locale, 'artifacts.agent.many'),
    translate(locale, 'artifacts.plan.many')
  ],
  rows,
  locale
)}
${heading(locale, 3, 'reportBody.traceability.roleAssociations')}
${table(
  [
    translate(locale, 'artifacts.role.one'),
    translate(locale, 'artifacts.goal.many'),
    translate(locale, 'artifacts.perception.many'),
    translate(locale, 'artifacts.action.many'),
    translate(locale, 'artifacts.dataSource.many'),
    translate(locale, 'reportBody.table.scenarios')
  ],
  roleRows,
  locale
)}
${heading(locale, 3, 'reportBody.traceability.actorAssociations')}
${table(
  [
    translate(locale, 'artifacts.actor.one'),
    translate(locale, 'artifacts.perception.many'),
    translate(locale, 'artifacts.action.many'),
    translate(locale, 'reportBody.table.scenarios')
  ],
  project.specification.actors.map((actor) => [
    `${code(actor.id)}<br>${escapeXml(actor.name)}`,
    idList(
      project.specification.perceptions
        .filter((perception) => perception.actorId === actor.id)
        .map((perception) => perception.id)
    ),
    idList(
      project.specification.actions
        .filter((action) => action.actorId === actor.id)
        .map((action) => action.id)
    ),
    idList(
      scenarios
        .filter((scenario) => scenario.actorIds.includes(actor.id))
        .map((scenario) => scenario.id)
    )
  ]),
  locale
)}
${heading(locale, 3, 'reportBody.traceability.systemBoundary')}
${heading(locale, 4, 'artifacts.perception.many')}
${table(
  [
    translate(locale, 'artifacts.perception.one'),
    translate(locale, 'artifacts.actor.one'),
    translate(locale, 'fields.externalSystem'),
    translate(locale, 'reportBody.table.data'),
    translate(locale, 'reportBody.table.scenarios'),
    translate(locale, 'artifacts.agent.many'),
    translate(locale, 'artifacts.plan.many')
  ],
  perceptionRows,
  locale
)}
${heading(locale, 4, 'artifacts.action.many')}
${table(
  [
    translate(locale, 'artifacts.action.one'),
    translate(locale, 'artifacts.actor.one'),
    translate(locale, 'fields.externalSystem'),
    translate(locale, 'reportBody.table.data'),
    translate(locale, 'reportBody.table.scenarios'),
    translate(locale, 'artifacts.agent.many'),
    translate(locale, 'artifacts.plan.many')
  ],
  actionRows,
  locale
)}`

  return {
    id: 'traceability',
    title: translate(locale, 'reportSections.traceability'),
    body
  }
}

/* ------------------------------------------------------------------ */
/* Document assembly                                                   */
/* ------------------------------------------------------------------ */

const PRINT_CSS = `
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: Inter, 'Segoe UI', Helvetica, Arial, sans-serif;
  color: #1b2233;
  font-size: 10.5pt;
  line-height: 1.5;
}
h1, h2, h3, h4, h5 { color: #111827; line-height: 1.25; }
h2 {
  font-size: 18pt;
  margin: 0 0 14px;
  padding-bottom: 8px;
  border-bottom: 2px solid #eef2ff;
}
h3 { font-size: 12.5pt; margin: 18px 0 8px; color: #3730a3; }
h4 { font-size: 11pt; margin: 14px 0 6px; }
h5 {
  font-size: 9pt;
  margin: 10px 0 4px;
  text-transform: uppercase;
  letter-spacing: .06em;
  color: #667085;
}
p { margin: 6px 0; }
.cover {
  min-height: 245mm;
  display: flex;
  flex-direction: column;
  justify-content: center;
  page-break-after: always;
}
.cover-eyebrow {
  text-transform: uppercase;
  letter-spacing: .16em;
  font-size: 9pt;
  font-weight: 700;
  color: #6366f1;
  margin: 0 0 10px;
}
.cover h1 { font-size: 30pt; margin: 0 0 6px; letter-spacing: -.02em; }
.cover-project { font-size: 16pt; color: #4338ca; margin: 0 0 12px; }
.cover-description { max-width: 150mm; color: #475467; font-size: 11pt; }
.cover-meta {
  display: grid;
  grid-template-columns: 35mm 1fr;
  gap: 4px 10px;
  margin-top: 28px;
  font-size: 10pt;
}
.cover-meta dt { color: #667085; font-weight: 600; }
.cover-meta dd { margin: 0; }
.toc h2 { font-size: 16pt; }
.toc ol { padding-left: 20px; line-height: 2; font-size: 11pt; }
.report-section { break-before: page; }
table {
  width: 100%;
  border-collapse: collapse;
  margin: 8px 0 14px;
  font-size: 8.6pt;
}
th, td {
  border: 1px solid #dfe3ec;
  padding: 4px 6px;
  text-align: left;
  vertical-align: top;
}
th {
  background: #f6f7fb;
  color: #475467;
  font-size: 8pt;
  text-transform: uppercase;
  letter-spacing: .04em;
}
tr { break-inside: avoid; }
code {
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
  font-size: .9em;
  background: #f2f4f7;
  padding: 0 3px;
  border-radius: 3px;
}
pre {
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
  font-size: 8.6pt;
  background: #f8fafc;
  border: 1px solid #eef1f6;
  border-radius: 5px;
  padding: 8px 10px;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 4px 0 10px;
}
.muted { color: #98a2b3; }
.artifact-block {
  margin: 10px 0 16px;
  padding: 8px 0 2px;
  border-top: 1px dashed #e4e7ec;
}
.scenario-children {
  margin-left: 14px;
  padding-left: 10px;
  border-left: 2px solid #eef2ff;
}
.scenario-parent {
  margin: 4px 0 0;
  font-size: 8.5pt;
  color: #667085;
}
.inline-dl {
  display: grid;
  grid-template-columns: 32mm 1fr;
  gap: 3px 8px;
  margin: 6px 0;
  font-size: 9.5pt;
}
.inline-dl dt { color: #667085; font-weight: 600; }
.inline-dl dd { margin: 0; }
figure { margin: 10px 0 16px; break-inside: avoid; }
figure svg {
  max-width: 100%;
  height: auto;
  display: block;
  border: 1px solid #eef1f6;
  border-radius: 6px;
  padding: 6px;
  background: #fff;
}
figcaption {
  margin-top: 4px;
  font-size: 8.5pt;
  color: #667085;
  text-align: center;
}
ol, ul { margin: 4px 0 8px; padding-left: 18px; }
li { margin: 2px 0; }
`

function cover(project: Project, title: string, locale: Locale): string {
  const metadata = project.metadata
  return `<header class="cover">
<p class="cover-eyebrow">${escapeXml(translate(locale, 'reportBody.cover.eyebrow'))}</p>
<h1>${escapeXml(title)}</h1>
<p class="cover-project">${escapeXml(metadata.name)}</p>
${
  metadata.description
    ? `<p class="cover-description">${escapeXml(metadata.description)}</p>`
    : ''
}
<dl class="cover-meta">
  <dt>${escapeXml(translate(locale, 'reportBody.cover.course'))}</dt><dd>${optional(metadata.course)}</dd>
  <dt>${escapeXml(translate(locale, 'reportBody.cover.authors'))}</dt><dd>${metadata.authors.length > 0 ? metadata.authors.map(escapeXml).join(', ') : '—'}</dd>
  <dt>${escapeXml(translate(locale, 'reportBody.cover.projectVersion'))}</dt><dd>${escapeXml(metadata.version)}</dd>
  <dt>${escapeXml(translate(locale, 'reportBody.cover.schemaVersion'))}</dt><dd>${project.schemaVersion}</dd>
  <dt>${escapeXml(translate(locale, 'reportBody.cover.lastUpdated'))}</dt><dd>${escapeXml(metadata.updatedAt.slice(0, 10))}</dd>
</dl>
</header>`
}

function tableOfContents(sections: ReportSection[], locale: Locale): string {
  return `<nav class="toc"><h2>${escapeXml(
    translate(locale, 'reportBody.toc')
  )}</h2><ol>${sections
    .map((section) => `<li>${escapeXml(section.title)}</li>`)
    .join('')}</ol></nav>`
}

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'prometheus-project'
  )
}

export function generateReport(
  project: Project,
  kind: ReportKind,
  locale: Locale = 'en'
): GeneratedReport {
  const sections: ReportSection[] = []

  if (kind === 'full' || kind === 'specification') {
    sections.push(specificationSection(project, locale))
  }
  if (kind === 'full' || kind === 'architecture') {
    sections.push(architectureSection(project, locale))
  }
  if (kind === 'full' || kind === 'detailedDesign') {
    sections.push(detailedDesignSection(project, locale))
  }
  if (kind === 'full' || kind === 'traceability') {
    sections.push(traceabilitySection(project, locale))
  }

  const title = translate(locale, `reportTitles.${kind}`)
  const body = sections
    .map(
      (section, index) =>
        `<section class="report-section" id="${section.id}">
<h2>${index + 1}. ${escapeXml(section.title)}</h2>
${section.body}
</section>`
    )
    .join('\n')

  const html = `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8" />
<title>${escapeXml(title)} · ${escapeXml(project.metadata.name)}</title>
<style>${PRINT_CSS}</style>
</head>
<body>
${cover(project, title, locale)}
${tableOfContents(sections, locale)}
${body}
</body>
</html>`

  return {
    title,
    fileName: `${slug(project.metadata.name)}-${REPORT_FILE_SUFFIX[kind]}.pdf`,
    html,
    sections: sections.map((section) => section.title)
  }
}
