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

function table(columnSpec: string, headers: string[], rows: string[][]): string {
  if (rows.length === 0) {
    return '\\begin{quote}\\emph{No entries.}\\end{quote}\n'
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

function enumerate(items: string[]): string {
  if (items.length === 0) return '\\emph{None.}\n'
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

function scenarioLatex(project: Project, scenario: Project['specification']['scenarios'][number]): string {
  const links: Array<[string, string]> = [
    ['Parent scenario', scenario.parentId ? code(scenario.parentId) : '--'],
    ['Goal', scenario.goalId ? code(scenario.goalId) : '--'],
    ['Related goals', idList(scenario.relatedGoalIds)],
    ['Actors', idList(scenario.actorIds)],
    ['Perceptions', idList(scenario.perceptionIds)],
    ['Actions', idList(scenario.actionIds)],
    ['Input data', idList(scenario.inputDataIds)],
    ['Output data', idList(scenario.outputDataIds)],
    ['Agent types', idList(scenario.agentTypeIds)],
    ['Agents', idList(scenario.agentIds)]
  ]
  const legacy = [...scenario.legacyPercepts, ...scenario.legacyActions]
  if (legacy.length > 0) links.push(['Legacy text (v1)', plainList(legacy)])

  const execution =
    scenario.executionSteps.length > 0
      ? `\\textbf{Execution steps:}
${enumerate(
  scenario.executionSteps.map((step) => {
    const name = artifactName(project, step.kind, step.artifactId)
    return `${latexText(step.kind)} ${code(step.artifactId)}${
      name ? ` -- ${latexText(name)}` : ''
    }`
  })
)}`
      : ''

  const alternates = scenario.alternatePaths
    .map(
      (path) => `\\textbf{Alternate path: ${latexText(path.name)}}
${enumerate(path.steps.map((step) => latexText(step.description)))}`
    )
    .join('\n')

  return `\\paragraph{${code(scenario.id)} ${latexText(scenario.name)}}
${scenario.description ? `${latexText(scenario.description)}\n` : ''}
${descriptionList(links)}
\\textbf{Normal path:}
${enumerate(scenario.normalPath.map((step) => latexText(step.description)))}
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

  return `\\section{${translate(locale, 'reportSections.specification')}}

\\subsection{Goals}
${table(
  '@{}p{1.3cm}p{3.8cm}p{1.7cm}p{1.6cm}p{2.2cm}@{}',
  ['ID', 'Name', 'Type', 'Priority', 'Parent'],
  specification.goals.map((goal) => [
    code(goal.id),
    latexText(goal.name),
    latexText(goal.type),
    latexText(goal.priority),
    goal.parentId ? code(goal.parentId) : '--'
  ])
)}
${figure('goal-diagram', 'Goal hierarchy')}

\\subsection{Use Case Scenarios}
${
  scenarioOrder.length > 0
    ? scenarioOrder
        .map(({ scenario }) => scenarioLatex(project, scenario))
        .join('\n')
    : '\\emph{No scenarios.}\n'
}

\\subsection{Roles}
${table(
  '@{}p{1.3cm}p{3cm}p{2.4cm}p{2.4cm}p{2.4cm}p{2.4cm}@{}',
  ['ID', 'Name', 'Goals', 'Perceptions', 'Actions', 'Scenarios'],
  specification.roles.map((role) => [
    code(role.id),
    latexText(role.name),
    idList(role.goalIds),
    idList(role.perceptionIds),
    idList(role.actionIds),
    idList(role.scenarioIds)
  ])
)}

\\subsection{Actors}
${table(
  '@{}p{1.3cm}p{3.8cm}p{2.5cm}p{5cm}@{}',
  ['ID', 'Name', 'Kind', 'Scenarios'],
  specification.actors.map((actor) => [
    code(actor.id),
    latexText(actor.name),
    latexText(actor.kind),
    idList(
      specification.scenarios
        .filter((scenario) => scenario.actorIds.includes(actor.id))
        .map((scenario) => scenario.id)
    )
  ])
)}

\\subsection{Perceptions}
${table(
  '@{}p{1.3cm}p{3.4cm}p{2cm}p{3cm}p{4cm}@{}',
  ['ID', 'Name', 'Actor', 'External system', 'Data'],
  specification.perceptions.map((perception) => [
    code(perception.id),
    latexText(perception.name),
    perception.actorId ? code(perception.actorId) : '--',
    latexText(perception.externalSystem),
    idList(perception.dataIds)
  ])
)}

\\subsection{Actions}
${table(
  '@{}p{1.3cm}p{3.4cm}p{2cm}p{3cm}p{4cm}@{}',
  ['ID', 'Name', 'Actor', 'External system', 'Data'],
  specification.actions.map((action) => [
    code(action.id),
    latexText(action.name),
    action.actorId ? code(action.actorId) : '--',
    latexText(action.externalSystem),
    idList(action.dataIds)
  ])
)}

\\subsection{Data Descriptors}
${table(
  '@{}p{1.3cm}p{3.8cm}p{2cm}p{8cm}@{}',
  ['ID', 'Name', 'Kind', 'Fields'],
  specification.data.map((descriptor) => [
    code(descriptor.id),
    latexText(descriptor.name),
    latexText(descriptor.kind),
    descriptor.fields.length > 0
      ? descriptor.fields
          .map((field) => `${latexText(field.name)}: ${latexText(field.type)}`)
          .join('; ')
      : '--'
  ])
)}
${figure('role-diagram', 'Role associations')}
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
  ['Participants', plainList(protocol.roleNames)],
  ['Agents', idList(protocol.agentIds)]
])}
${table(
  '@{}p{1cm}p{1.2cm}p{3cm}p{2cm}p{2cm}p{5cm}@{}',
  ['Order', 'ID', 'Message', 'Sender', 'Receiver', 'Data'],
  [...protocol.messages]
    .sort((a, b) => a.order - b.order)
    .map((message) => [
      String(message.order),
      code(message.id),
      latexText(message.name),
      message.senderAgentId ? code(message.senderAgentId) : '--',
      message.receiverAgentId ? code(message.receiverAgentId) : '--',
      idList(message.dataIds)
    ])
)}
${figure(`protocol-${protocol.id}`, `Message sequence for ${protocol.id}`)}`
    )
    .join('\n')

  return `\\section{${translate(locale, 'reportSections.architecture')}}

\\subsection{Agent Types}
${table(
  '@{}p{1.3cm}p{5cm}p{8cm}@{}',
  ['ID', 'Name', 'Description'],
  architecture.agentTypes.map((agentType) => [
    code(agentType.id),
    latexText(agentType.name),
    latexText(agentType.description)
  ])
)}

\\subsection{Agents}
${table(
  '@{}p{1.3cm}p{3cm}p{1.8cm}p{2.5cm}p{2cm}p{2cm}@{}',
  ['ID', 'Name', 'Type', 'Roles', 'Perceptions', 'Actions'],
  architecture.agents.map((agent) => [
    code(agent.id),
    latexText(agent.name),
    agent.agentTypeId ? code(agent.agentTypeId) : '--',
    idList(agent.roleIds),
    idList(effectivePerceptionIds(project, agent)),
    idList(effectiveActionIds(project, agent))
  ])
)}

\\subsection{Data Sources}
${table(
  '@{}p{1.3cm}p{3.4cm}p{2cm}p{2.5cm}p{2.5cm}p{2.5cm}@{}',
  ['ID', 'Name', 'Kind', 'Technology', 'Data', 'Roles'],
  architecture.dataSources.map((dataSource) => [
    code(dataSource.id),
    latexText(dataSource.name),
    latexText(dataSource.kind),
    latexText(dataSource.technology),
    idList(dataSource.dataIds),
    idList(
      project.specification.roles
        .filter((role) => role.dataSourceIds.includes(dataSource.id))
        .map((role) => role.id)
    )
  ])
)}

\\subsection{Protocols}
${protocols.length > 0 ? protocols : '\\emph{No protocols.}\n'}

${figure('system-overview', 'System overview')}
${figure('acquaintance', 'Agent acquaintance')}
${figure('agent-role', 'Agent-role grouping')}
${figure('data-coupling', 'Data coupling')}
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
  ['Capability', plan.capabilityId ? code(plan.capabilityId) : '--'],
  ['Owned by agents', idList(owners.map((agent) => agent.id))],
  ['Performs actions', idList(plan.actionIds)],
  ['Receives perceptions', idList(plan.perceptionIds)],
  ['Sends', idList(sent)],
  ['Receives', idList(received)],
  ['Scenarios', idList(plan.scenarioIds)],
  ['Subgoals', idList(plan.subgoalIds)],
  ['Invokes', idList(plan.invokedPlanIds)],
  ['Data', idList(plan.dataIds)]
])}
${plan.context ? `\\textbf{Context:}\n\\begin{verbatim}\n${plan.context}\n\\end{verbatim}\n` : ''}
${plan.body ? `\\textbf{Plan body:}\n\\begin{verbatim}\n${plan.body}\n\\end{verbatim}\n` : ''}`
    })
    .join('\n')

  return `\\section{${translate(locale, 'reportSections.detailedDesign')}}

\\subsection{Capabilities}
${table(
  '@{}p{1.3cm}p{3.2cm}p{2.2cm}p{2.2cm}p{2.2cm}p{2.2cm}@{}',
  ['ID', 'Name', 'Agents', 'Plans', 'Beliefs', 'Events'],
  detailed.capabilities.map((capability) => [
    code(capability.id),
    latexText(capability.name),
    idList(capability.agentIds),
    idList(capability.planIds),
    idList(capability.beliefIds),
    idList(capability.eventIds)
  ])
)}

\\subsection{Beliefs}
${table(
  '@{}p{1.3cm}p{3cm}p{2cm}p{2cm}p{3cm}p{3cm}@{}',
  ['ID', 'Name', 'Owner', 'Type', 'Written by', 'Read by'],
  detailed.beliefs.map((belief) => [
    code(belief.id),
    latexText(belief.name),
    belief.ownerAgentId ? code(belief.ownerAgentId) : '--',
    code(belief.dataType),
    idList(belief.writtenByPlanIds),
    idList(belief.readByPlanIds)
  ])
)}

\\subsection{Events}
${table(
  '@{}p{1.3cm}p{3cm}p{1.8cm}p{2cm}p{3cm}p{3cm}@{}',
  ['ID', 'Name', 'Kind', 'Producer', 'Consumed by', 'Payload'],
  detailed.events.map((event) => [
    code(event.id),
    latexText(event.name),
    latexText(event.kind),
    event.producerAgentId ? code(event.producerAgentId) : '--',
    idList(event.consumerPlanIds),
    idList(event.payloadDataIds)
  ])
)}

\\subsection{Plans}
${planBlocks || '\\emph{No plans.}\n'}

\\subsection{Plan Messages}
${table(
  '@{}p{1.3cm}p{3cm}p{2cm}p{2cm}p{5cm}p{3cm}@{}',
  ['ID', 'Name', 'Sender', 'Receiver', 'Content', 'Data'],
  detailed.planMessages.map((message) => [
    code(message.id),
    latexText(message.name),
    message.senderPlanId ? code(message.senderPlanId) : '--',
    message.receiverPlanId ? code(message.receiverPlanId) : '--',
    latexText(message.content),
    idList(message.dataIds)
  ])
)}
${figure('plan-diagram', 'Plan diagram')}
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
\\section{${translate(locale, 'reportSections.traceability')}}

\\subsection{Goals}
${table(
  '@{}p{3.5cm}p{4cm}p{4cm}p{4cm}p{4cm}@{}',
  ['Goal', 'Scenarios', 'Agent types', 'Agents', 'Plans'],
  goalRows
)}

\\subsection{Role Associations}
${table(
  '@{}p{3cm}p{3cm}p{3cm}p{3cm}p{3cm}p{4cm}@{}',
  ['Role', 'Goals', 'Perceptions', 'Actions', 'Data sources', 'Scenarios'],
  project.specification.roles.map((role) => [
    `${code(role.id)} ${latexText(role.name)}`,
    idList(role.goalIds),
    idList(role.perceptionIds),
    idList(role.actionIds),
    idList(role.dataSourceIds),
    idList(role.scenarioIds)
  ])
)}

\\subsection{Actor Associations}
${table(
  '@{}p{3cm}p{5cm}p{5cm}p{5cm}@{}',
  ['Actor', 'Perceptions', 'Actions', 'Scenarios'],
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
  ])
)}

\\subsection{System Boundary: Perceptions}
${table(
  '@{}p{3cm}p{2cm}p{3cm}p{3cm}p{3cm}p{3cm}@{}',
  ['Perception', 'Actor', 'Data', 'Scenarios', 'Agents', 'Plans'],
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
  ])
)}

\\subsection{System Boundary: Actions}
${table(
  '@{}p{3cm}p{2cm}p{3cm}p{3cm}p{3cm}p{3cm}@{}',
  ['Action', 'Actor', 'Data', 'Scenarios', 'Agents', 'Plans'],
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
  ])
)}

\\end{landscape}
`
}

export function generateLatexReport(
  project: Project,
  locale: Locale = 'en'
): LatexReport {
  const diagrams: LatexDiagramAsset[] = diagramExports(project).map((diagram) => ({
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
