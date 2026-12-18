import {
  agentsForPlan,
  buildScenarioForest,
  effectiveActionIds,
  effectivePerceptionIds,
  flattenScenarioForest,
  type Project
} from '@prometheus/core'
import { translate, type Locale } from '@prometheus/i18n'
import { diagramExports } from './diagrams'

export interface LatexDiagramAsset {
  id: string
  label: string
  fileName: string
  svg: string
}

export interface LatexReport {
  tex: string
  diagrams: LatexDiagramAsset[]
}

const LATEX_ESCAPES: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '&': '\\&',
  '%': '\\%',
  $: '\\$',
  '#': '\\#',
  _: '\\_',
  '{': '\\{',
  '}': '\\}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}'
}

export function escapeLatex(value: string): string {
  return value.replace(/[\\&%$#_{}~^]/g, (character) => LATEX_ESCAPES[character] ?? character)
}

/** Escapes LaTeX and normalises common Unicode punctuation and symbols. */
export function latexText(value: string): string {
  const escaped = escapeLatex(value)
  return escaped
    .replace(/→/g, '$\\rightarrow$')
    .replace(/←/g, '$\\leftarrow$')
    .replace(/↔/g, '$\\leftrightarrow$')
    .replace(/[–]/g, '--')
    .replace(/[—]/g, '---')
    .replace(/·/g, '\\textperiodcentered{}')
    .replace(/…/g, '\\ldots{}')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x00-\x7F\u00A0-\u00FF]/g, '?')
}

function code(value: string): string {
  return `\\texttt{${latexText(value)}}`
}

function idList(values: string[]): string {
  return values.length > 0 ? values.map(code).join(', ') : '--'
}

function plainList(values: string[]): string {
  return values.length > 0 ? values.map(latexText).join(', ') : '--'
}

function enumLabel(locale: Locale, namespace: string, value: string): string {
  if (locale === 'en') return value
  const key = `enums.${namespace}.${value}`
  const translated = translate(locale, key)
  return translated === key ? value : translated
}

function table(
  columnSpec: string,
  headers: string[],
  rows: string[][],
  locale: Locale
): string {
  if (rows.length === 0) {
    return `\\begin{quote}\\emph{${latexText(
      translate(locale, 'common.noEntries')
    )}}\\end{quote}\n`
  }

  return `\\begingroup\\small
\\begin{longtable}{${columnSpec}}
\\toprule
${headers.map((header) => latexText(header)).join(' & ')} \\\\
\\midrule
\\endhead
${rows.map((row) => `${row.join(' & ')} \\\\`).join('\n')}
\\bottomrule
\\end{longtable}
\\endgroup
`
}

function descriptionList(pairs: Array<[string, string]>): string {
  return `\\begin{description}
${pairs.map(([term, value]) => `\\item[${latexText(term)}] ${value}`).join('\n')}
\\end{description}
`
}

function enumerate(items: string[], locale: Locale): string {
  if (items.length === 0) {
    return `\\emph{${latexText(translate(locale, 'reportBody.latex.none'))}}\n`
  }
  return `\\begin{enumerate}
${items.map((item) => `\\item ${item}`).join('\n')}
\\end{enumerate}
`
}

function artifactName(
  project: Project,
  kind: 'goal' | 'action' | 'perception',
  id: string
): string | undefined {
  if (kind === 'goal') {
    return project.specification.goals.find((item) => item.id === id)?.name
  }
  if (kind === 'action') {
    return project.specification.actions.find((item) => item.id === id)?.name
  }
  return project.specification.perceptions.find((item) => item.id === id)?.name
}

function scenarioLatex(
  project: Project,
  scenario: Project['specification']['scenarios'][number],
  locale: Locale
): string {
  const links: Array<[string, string]> = [
    [
      translate(locale, 'fields.parentScenario'),
      scenario.parentId ? code(scenario.parentId) : '--'
    ],
    [
      translate(locale, 'artifacts.goal.one'),
      scenario.goalId ? code(scenario.goalId) : '--'
    ],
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

  const execution =
    scenario.executionSteps.length > 0
      ? `\\textbf{${latexText(
          translate(locale, 'reportBody.scenario.executionSteps')
        )}:}
${enumerate(
  scenario.executionSteps.map((step) => {
    const name = artifactName(project, step.kind, step.artifactId)
    return `${latexText(
      translate(locale, `reportBody.stepKind.${step.kind}`)
    )} ${code(step.artifactId)}${
      name ? ` -- ${latexText(name)}` : ''
    }`
  }),
  locale
)}`
      : ''

  const alternates = scenario.alternatePaths
    .map(
      (path) => `\\textbf{${latexText(
        translate(locale, 'reportBody.scenario.alternatePath', {
          name: path.name
        })
      )}}
${enumerate(
  path.steps.map((step) => latexText(step.description)),
  locale
)}`
    )
    .join('\n')

  return `\\paragraph{${code(scenario.id)} ${latexText(scenario.name)}}
${scenario.description ? `${latexText(scenario.description)}\n` : ''}
${descriptionList(links)}
\\textbf{${latexText(translate(locale, 'reportBody.scenario.normalPath'))}:}
${enumerate(
  scenario.normalPath.map((step) => latexText(step.description)),
  locale
)}
${alternates}
${execution}
`
}

function specificationSection(
  project: Project,
  figure: (id: string, caption: string) => string,
  locale: Locale
): string {
  const specification = project.specification
  const scenarioOrder = flattenScenarioForest(
    buildScenarioForest(specification.scenarios)
  )

  return `\\section{${latexText(
    translate(locale, 'reportSections.specification')
  )}}

\\subsection{${latexText(translate(locale, 'artifacts.goal.many'))}}
${table(
  '@{}p{1.3cm}p{3.8cm}p{1.7cm}p{1.6cm}p{2.2cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'common.type'),
    translate(locale, 'fields.priority'),
    translate(locale, 'reportBody.table.parent')
  ],
  specification.goals.map((goal) => [
    code(goal.id),
    latexText(goal.name),
    latexText(enumLabel(locale, 'goalType', goal.type)),
    latexText(enumLabel(locale, 'priority', goal.priority)),
    goal.parentId ? code(goal.parentId) : '--'
  ]),
  locale
)}
${figure('goal-diagram', translate(locale, 'reportBody.figure.goalHierarchy'))}

\\subsection{${latexText(
  translate(locale, 'reportBody.spec.useCaseScenariosLatex')
)}}
${
  scenarioOrder.length > 0
    ? scenarioOrder
        .map(({ scenario }) => scenarioLatex(project, scenario, locale))
        .join('\n')
    : `\\emph{${latexText(translate(locale, 'reportBody.scenario.none'))}}\n`
}

\\subsection{${latexText(translate(locale, 'artifacts.role.many'))}}
${table(
  '@{}p{1.3cm}p{3cm}p{2.4cm}p{2.4cm}p{2.4cm}p{2.4cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'artifacts.goal.many'),
    translate(locale, 'artifacts.perception.many'),
    translate(locale, 'artifacts.action.many'),
    translate(locale, 'reportBody.table.scenarios')
  ],
  specification.roles.map((role) => [
    code(role.id),
    latexText(role.name),
    idList(role.goalIds),
    idList(role.perceptionIds),
    idList(role.actionIds),
    idList(role.scenarioIds)
  ]),
  locale
)}

\\subsection{${latexText(translate(locale, 'artifacts.actor.many'))}}
${table(
  '@{}p{1.3cm}p{3.8cm}p{2.5cm}p{5cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'fields.kind'),
    translate(locale, 'reportBody.table.scenarios')
  ],
  specification.actors.map((actor) => [
    code(actor.id),
    latexText(actor.name),
    latexText(enumLabel(locale, 'actorKind', actor.kind)),
    idList(
      specification.scenarios
        .filter((scenario) => scenario.actorIds.includes(actor.id))
        .map((scenario) => scenario.id)
    )
  ]),
  locale
)}

\\subsection{${latexText(translate(locale, 'artifacts.perception.many'))}}
${table(
  '@{}p{1.3cm}p{3.4cm}p{2cm}p{3cm}p{4cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'artifacts.actor.one'),
    translate(locale, 'fields.externalSystem'),
    translate(locale, 'reportBody.table.data')
  ],
  specification.perceptions.map((perception) => [
    code(perception.id),
    latexText(perception.name),
    perception.actorId ? code(perception.actorId) : '--',
    latexText(perception.externalSystem),
    idList(perception.dataIds)
  ]),
  locale
)}

\\subsection{${latexText(translate(locale, 'artifacts.action.many'))}}
${table(
  '@{}p{1.3cm}p{3.4cm}p{2cm}p{3cm}p{4cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'artifacts.actor.one'),
    translate(locale, 'fields.externalSystem'),
    translate(locale, 'reportBody.table.data')
  ],
  specification.actions.map((action) => [
    code(action.id),
    latexText(action.name),
    action.actorId ? code(action.actorId) : '--',
    latexText(action.externalSystem),
    idList(action.dataIds)
  ]),
  locale
)}

\\subsection{${latexText(translate(locale, 'reportBody.spec.dataDescriptorsLatex'))}}
${table(
  '@{}p{1.3cm}p{3.8cm}p{2cm}p{8cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'fields.kind'),
    translate(locale, 'reportBody.table.fields')
  ],
  specification.data.map((descriptor) => [
    code(descriptor.id),
    latexText(descriptor.name),
    latexText(enumLabel(locale, 'dataKind', descriptor.kind)),
    descriptor.fields.length > 0
      ? descriptor.fields
          .map((field) => `${latexText(field.name)}: ${latexText(field.type)}`)
          .join('; ')
      : '--'
  ]),
  locale
)}
${figure('role-diagram', translate(locale, 'reportBody.traceability.roleAssociations'))}
`
}

function architectureSection(
  project: Project,
  figure: (id: string, caption: string) => string,
  locale: Locale
): string {
  const architecture = project.architecture
  const protocols = architecture.protocols
    .map(
      (protocol) => `\\subsection{${code(protocol.id)} ${latexText(protocol.name)}}
${protocol.description ? `${latexText(protocol.description)}\n` : ''}
${descriptionList([
  [
    translate(locale, 'reportBody.protocol.participants'),
    plainList(protocol.roleNames)
  ],
  [translate(locale, 'artifacts.agent.many'), idList(protocol.agentIds)]
])}
${table(
  '@{}p{1cm}p{1.2cm}p{3cm}p{2cm}p{2cm}p{5cm}@{}',
  [
    translate(locale, 'fields.order'),
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'reportBody.table.message'),
    translate(locale, 'fields.sender'),
    translate(locale, 'fields.receiver'),
    translate(locale, 'reportBody.table.data')
  ],
  [...protocol.messages]
    .sort((a, b) => a.order - b.order)
    .map((message) => [
      String(message.order),
      code(message.id),
      latexText(message.name),
      message.senderAgentId ? code(message.senderAgentId) : '--',
      message.receiverAgentId ? code(message.receiverAgentId) : '--',
      idList(message.dataIds)
    ]),
  locale
)}
${figure(
  `protocol-${protocol.id}`,
  translate(locale, 'reportBody.figure.messageSequence', { id: protocol.id })
)}`
    )
    .join('\n')

  return `\\section{${latexText(
    translate(locale, 'reportSections.architecture')
  )}}

\\subsection{${latexText(
    translate(locale, 'reportBody.architecture.agentTypesLatex')
  )}}
${table(
  '@{}p{1.3cm}p{5cm}p{8cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'fields.description')
  ],
  architecture.agentTypes.map((agentType) => [
    code(agentType.id),
    latexText(agentType.name),
    latexText(agentType.description)
  ]),
  locale
)}

\\subsection{${latexText(translate(locale, 'artifacts.agent.many'))}}
${table(
  '@{}p{1.3cm}p{3cm}p{1.8cm}p{2.5cm}p{2cm}p{2cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'common.type'),
    translate(locale, 'fields.roles'),
    translate(locale, 'artifacts.perception.many'),
    translate(locale, 'artifacts.action.many')
  ],
  architecture.agents.map((agent) => [
    code(agent.id),
    latexText(agent.name),
    agent.agentTypeId ? code(agent.agentTypeId) : '--',
    idList(agent.roleIds),
    idList(effectivePerceptionIds(project, agent)),
    idList(effectiveActionIds(project, agent))
  ]),
  locale
)}

\\subsection{${latexText(
    translate(locale, 'reportBody.architecture.dataSourcesLatex')
  )}}
${table(
  '@{}p{1.3cm}p{3.4cm}p{2cm}p{2.5cm}p{2.5cm}p{2.5cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'fields.kind'),
    translate(locale, 'fields.technology'),
    translate(locale, 'reportBody.table.data'),
    translate(locale, 'fields.roles')
  ],
  architecture.dataSources.map((dataSource) => [
    code(dataSource.id),
    latexText(dataSource.name),
    latexText(enumLabel(locale, 'dataSourceKind', dataSource.kind)),
    latexText(dataSource.technology),
    idList(dataSource.dataIds),
    idList(
      project.specification.roles
        .filter((role) => role.dataSourceIds.includes(dataSource.id))
        .map((role) => role.id)
    )
  ]),
  locale
)}

\\subsection{${latexText(translate(locale, 'reportBody.architecture.protocolsLatex'))}}
${
  protocols.length > 0
    ? protocols
    : `\\emph{${latexText(translate(locale, 'reportBody.protocol.none'))}}\n`
}

${figure('system-overview', translate(locale, 'reportBody.architecture.systemOverview'))}
${figure('acquaintance', translate(locale, 'reportBody.architecture.acquaintance'))}
${figure('agent-role', translate(locale, 'reportBody.figure.agentRoleLatex'))}
${figure('data-coupling', translate(locale, 'reportBody.architecture.dataCoupling'))}
`
}

function detailedDesignSection(
  project: Project,
  figure: (id: string, caption: string) => string,
  locale: Locale
): string {
  const detailed = project.detailedDesign

  const planBlocks = detailed.plans
    .map((plan) => {
      const owners = agentsForPlan(project, plan)
      const sent = detailed.planMessages
        .filter((message) => message.senderPlanId === plan.id)
        .map((message) => message.id)
      const received = detailed.planMessages
        .filter((message) => message.receiverPlanId === plan.id)
        .map((message) => message.id)

      return `\\paragraph{${code(plan.id)} ${latexText(plan.name)}}
${plan.description ? `${latexText(plan.description)}\n` : ''}
${descriptionList([
  [
    translate(locale, 'artifacts.capability.one'),
    plan.capabilityId ? code(plan.capabilityId) : '--'
  ],
  [
    translate(locale, 'reportBody.plan.ownedByAgents'),
    idList(owners.map((agent) => agent.id))
  ],
  [translate(locale, 'reportBody.plan.performsActions'), idList(plan.actionIds)],
  [
    translate(locale, 'reportBody.plan.receivesPerceptions'),
    idList(plan.perceptionIds)
  ],
  [translate(locale, 'reportBody.plan.sends'), idList(sent)],
  [translate(locale, 'reportBody.plan.receives'), idList(received)],
  [translate(locale, 'reportBody.table.scenarios'), idList(plan.scenarioIds)],
  [translate(locale, 'reportBody.plan.subgoals'), idList(plan.subgoalIds)],
  [translate(locale, 'reportBody.plan.invokes'), idList(plan.invokedPlanIds)],
  [translate(locale, 'reportBody.table.data'), idList(plan.dataIds)]
])}
${
  plan.context
    ? `\\textbf{${latexText(
        translate(locale, 'reportBody.plan.context')
      )}:}\n\\begin{verbatim}\n${plan.context}\n\\end{verbatim}\n`
    : ''
}
${
  plan.body
    ? `\\textbf{${latexText(
        translate(locale, 'reportBody.plan.body')
      )}:}\n\\begin{verbatim}\n${plan.body}\n\\end{verbatim}\n`
    : ''
}`
    })
    .join('\n')

  return `\\section{${latexText(
    translate(locale, 'reportSections.detailedDesign')
  )}}

\\subsection{${latexText(translate(locale, 'artifacts.capability.many'))}}
${table(
  '@{}p{1.3cm}p{3.2cm}p{2.2cm}p{2.2cm}p{2.2cm}p{2.2cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'artifacts.agent.many'),
    translate(locale, 'artifacts.plan.many'),
    translate(locale, 'artifacts.belief.many'),
    translate(locale, 'artifacts.event.many')
  ],
  detailed.capabilities.map((capability) => [
    code(capability.id),
    latexText(capability.name),
    idList(capability.agentIds),
    idList(capability.planIds),
    idList(capability.beliefIds),
    idList(capability.eventIds)
  ]),
  locale
)}

\\subsection{${latexText(translate(locale, 'artifacts.belief.many'))}}
${table(
  '@{}p{1.3cm}p{3cm}p{2cm}p{2cm}p{3cm}p{3cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'reportBody.table.owner'),
    translate(locale, 'common.type'),
    translate(locale, 'reportBody.table.writtenBy'),
    translate(locale, 'reportBody.table.readBy')
  ],
  detailed.beliefs.map((belief) => [
    code(belief.id),
    latexText(belief.name),
    belief.ownerAgentId ? code(belief.ownerAgentId) : '--',
    code(belief.dataType),
    idList(belief.writtenByPlanIds),
    idList(belief.readByPlanIds)
  ]),
  locale
)}

\\subsection{${latexText(translate(locale, 'artifacts.event.many'))}}
${table(
  '@{}p{1.3cm}p{3cm}p{1.8cm}p{2cm}p{3cm}p{3cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'fields.kind'),
    translate(locale, 'reportBody.table.producer'),
    translate(locale, 'reportBody.table.consumedBy'),
    translate(locale, 'reportBody.table.payload')
  ],
  detailed.events.map((event) => [
    code(event.id),
    latexText(event.name),
    latexText(enumLabel(locale, 'eventKind', event.kind)),
    event.producerAgentId ? code(event.producerAgentId) : '--',
    idList(event.consumerPlanIds),
    idList(event.payloadDataIds)
  ]),
  locale
)}

\\subsection{${latexText(translate(locale, 'artifacts.plan.many'))}}
${
  planBlocks ||
  `\\emph{${latexText(translate(locale, 'reportBody.plan.none'))}}\n`
}

\\subsection{${latexText(translate(locale, 'reportBody.plan.messagesLatex'))}}
${table(
  '@{}p{1.3cm}p{3cm}p{2cm}p{2cm}p{5cm}p{3cm}@{}',
  [
    translate(locale, 'reportBody.table.id'),
    translate(locale, 'fields.name'),
    translate(locale, 'fields.sender'),
    translate(locale, 'fields.receiver'),
    translate(locale, 'fields.content'),
    translate(locale, 'reportBody.table.data')
  ],
  detailed.planMessages.map((message) => [
    code(message.id),
    latexText(message.name),
    message.senderPlanId ? code(message.senderPlanId) : '--',
    message.receiverPlanId ? code(message.receiverPlanId) : '--',
    latexText(message.content),
    idList(message.dataIds)
  ]),
  locale
)}
${figure('plan-diagram', translate(locale, 'reportBody.plan.diagram'))}
`
}

function traceabilitySection(project: Project, locale: Locale): string {
  const scenarios = project.specification.scenarios
  const agents = project.architecture.agents
  const plans = project.detailedDesign.plans

  const goalRows = project.specification.goals.map((goal) => {
    const related = scenarios.filter(
      (scenario) =>
        scenario.goalId === goal.id || scenario.relatedGoalIds.includes(goal.id)
    )
    const scenarioIds = new Set(related.map((scenario) => scenario.id))
    const agentTypeIds = [
      ...new Set(related.flatMap((scenario) => scenario.agentTypeIds))
    ]
    const agentIds = [...new Set(related.flatMap((scenario) => scenario.agentIds))]
    const relatedPlans = plans.filter(
      (plan) =>
        plan.subgoalIds.includes(goal.id) ||
        plan.scenarioIds.some((id) => scenarioIds.has(id))
    )
    return [
      `${code(goal.id)} ${latexText(goal.name)}`,
      idList([...scenarioIds]),
      idList(agentTypeIds),
      idList(agentIds),
      idList(relatedPlans.map((plan) => plan.id))
    ]
  })

  return `\\begin{landscape}
\\section{${latexText(translate(locale, 'reportSections.traceability'))}}

\\subsection{${latexText(translate(locale, 'artifacts.goal.many'))}}
${table(
  '@{}p{3.5cm}p{4cm}p{4cm}p{4cm}p{4cm}@{}',
  [
    translate(locale, 'artifacts.goal.one'),
    translate(locale, 'reportBody.table.scenarios'),
    translate(locale, 'artifacts.agentType.many'),
    translate(locale, 'artifacts.agent.many'),
    translate(locale, 'artifacts.plan.many')
  ],
  goalRows,
  locale
)}

\\subsection{${latexText(
    translate(locale, 'reportBody.traceability.roleAssociationsLatex')
  )}}
${table(
  '@{}p{3cm}p{3cm}p{3cm}p{3cm}p{3cm}p{4cm}@{}',
  [
    translate(locale, 'artifacts.role.one'),
    translate(locale, 'artifacts.goal.many'),
    translate(locale, 'artifacts.perception.many'),
    translate(locale, 'artifacts.action.many'),
    translate(locale, 'artifacts.dataSource.many'),
    translate(locale, 'reportBody.table.scenarios')
  ],
  project.specification.roles.map((role) => [
    `${code(role.id)} ${latexText(role.name)}`,
    idList(role.goalIds),
    idList(role.perceptionIds),
    idList(role.actionIds),
    idList(role.dataSourceIds),
    idList(role.scenarioIds)
  ]),
  locale
)}

\\subsection{${latexText(
    translate(locale, 'reportBody.traceability.actorAssociationsLatex')
  )}}
${table(
  '@{}p{3cm}p{5cm}p{5cm}p{5cm}@{}',
  [
    translate(locale, 'artifacts.actor.one'),
    translate(locale, 'artifacts.perception.many'),
    translate(locale, 'artifacts.action.many'),
    translate(locale, 'reportBody.table.scenarios')
  ],
  project.specification.actors.map((actor) => [
    `${code(actor.id)} ${latexText(actor.name)}`,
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

\\subsection{${latexText(
    translate(locale, 'reportBody.traceability.systemBoundaryPerceptionsLatex')
  )}}
${table(
  '@{}p{3cm}p{2cm}p{3cm}p{3cm}p{3cm}p{3cm}@{}',
  [
    translate(locale, 'artifacts.perception.one'),
    translate(locale, 'artifacts.actor.one'),
    translate(locale, 'reportBody.table.data'),
    translate(locale, 'reportBody.table.scenarios'),
    translate(locale, 'artifacts.agent.many'),
    translate(locale, 'artifacts.plan.many')
  ],
  project.specification.perceptions.map((perception) => [
    `${code(perception.id)} ${latexText(perception.name)}`,
    perception.actorId ? code(perception.actorId) : '--',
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
      plans
        .filter((plan) => plan.perceptionIds.includes(perception.id))
        .map((plan) => plan.id)
    )
  ]),
  locale
)}

\\subsection{${latexText(
    translate(locale, 'reportBody.traceability.systemBoundaryActionsLatex')
  )}}
${table(
  '@{}p{3cm}p{2cm}p{3cm}p{3cm}p{3cm}p{3cm}@{}',
  [
    translate(locale, 'artifacts.action.one'),
    translate(locale, 'artifacts.actor.one'),
    translate(locale, 'reportBody.table.data'),
    translate(locale, 'reportBody.table.scenarios'),
    translate(locale, 'artifacts.agent.many'),
    translate(locale, 'artifacts.plan.many')
  ],
  project.specification.actions.map((action) => [
    `${code(action.id)} ${latexText(action.name)}`,
    action.actorId ? code(action.actorId) : '--',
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
      plans
        .filter((plan) => plan.actionIds.includes(action.id))
        .map((plan) => plan.id)
    )
  ]),
  locale
)}

\\end{landscape}
`
}

export function generateLatexReport(
  project: Project,
  locale: Locale = 'en'
): LatexReport {
  const diagrams: LatexDiagramAsset[] = diagramExports(project, locale).map((diagram) => ({
    id: diagram.id,
    label: diagram.label,
    fileName: diagram.fileName.replace(/\.svg$/, '.png'),
    svg: diagram.svg
  }))
  const byId = new Map(diagrams.map((diagram) => [diagram.id, diagram]))

  const figure = (id: string, caption: string): string => {
    const diagram = byId.get(id)
    if (!diagram) return ''
    return `\\begin{figure}[htbp]
\\centering
\\includegraphics[width=\\linewidth]{diagrams/${diagram.fileName}}
\\caption{${latexText(caption)}}
\\end{figure}
`
  }

  const authors =
    project.metadata.authors.length > 0
      ? project.metadata.authors.map(latexText).join(', ')
      : '--'

  const tex = `\\documentclass[11pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[margin=2.2cm]{geometry}
\\usepackage{graphicx}
\\usepackage{longtable}
\\usepackage{booktabs}
\\usepackage{array}
\\usepackage{xcolor}
\\usepackage{hyperref}
\\usepackage{pdflscape}
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{4pt}
\\title{${latexText(translate(locale, 'reportTitles.full'))} \\\\ \\large ${latexText(project.metadata.name)}}
\\author{${authors}}
\\date{${latexText(project.metadata.updatedAt.slice(0, 10))}}
\\begin{document}
\\maketitle
\\tableofcontents
\\newpage

${specificationSection(project, figure, locale)}
${architectureSection(project, figure, locale)}
${detailedDesignSection(project, figure, locale)}
${traceabilitySection(project, locale)}

\\end{document}
`

  return { tex, diagrams }
}
