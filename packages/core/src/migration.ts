import { z } from 'zod'
import { makeId } from './ids'
import { schemaIssue, type ProjectIssue } from './issues'
import {
  ActionDescriptorSchema,
  AgentDescriptorSchema,
  AlternatePathSchema,
  ArchitectureSchema,
  BeliefSchema,
  DataDescriptorSchema,
  DetailedDesignSchema,
  DiagramLayoutSchema,
  DiagramPositionSchema,
  EventSchema,
  PerceptionDescriptorSchema,
  PlanSchema,
  ProjectMetadataSchema,
  ProjectSchema,
  ProtocolSchema,
  RoleSchema,
  ScenarioStepSchema,
  SpecificationSchema,
  UseCaseScenarioSchema,
  idSchema,
  type ActionDescriptor,
  type PerceptionDescriptor
} from './schema'
import { CURRENT_SCHEMA_VERSION } from './version'

const referenceList = () => z.array(idSchema).default([])

const legacyArtifact = {
  id: idSchema,
  name: z.string().min(1),
  description: z.string().default('')
}

/* ------------------------------------------------------------------ */
/* Frozen v6 schemas                                                   */
/* ------------------------------------------------------------------ */

const V6GoalSchema = z.object({
  ...legacyArtifact,
  parentId: idSchema.nullable().default(null),
  type: z.enum(['achieve', 'maintain', 'query', 'softgoal']).default('achieve'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  functionalityIds: referenceList()
})

const V6ScenarioSchema = z.object({
  ...legacyArtifact,
  parentId: idSchema.nullable().default(null),
  goalId: idSchema.nullable().default(null),
  actors: z.array(z.string()).default([]),
  perceptionIds: referenceList(),
  actionIds: referenceList(),
  legacyPercepts: z.array(z.string()).default([]),
  legacyActions: z.array(z.string()).default([]),
  normalPath: z.array(ScenarioStepSchema).default([]),
  alternatePaths: z.array(AlternatePathSchema).default([])
})

// v7-v16 scenario shape: free-text actors, no actor artifact references.
const V7ScenarioSchema = UseCaseScenarioSchema.omit({
  actorIds: true,
  executionSteps: true
}).extend({
  actors: z.array(z.string()).default([])
})

type V7Scenario = z.infer<typeof V7ScenarioSchema>

const V6FunctionalitySchema = z.object({
  ...legacyArtifact,
  goalIds: referenceList(),
  scenarioIds: referenceList(),
  inputDataIds: referenceList(),
  outputDataIds: referenceList()
})

const V6AgentTypeSchema = z.object({
  ...legacyArtifact,
  functionalityIds: referenceList()
})

const V6AgentSchema = z.object({
  ...legacyArtifact,
  agentTypeId: idSchema.nullable().default(null),
  functionalityIds: referenceList(),
  perceptionIds: referenceList(),
  actionIds: referenceList(),
  legacyPercepts: z.array(z.string()).default([]),
  legacyActions: z.array(z.string()).default([])
})

const V6CapabilitySchema = z.object({
  ...legacyArtifact,
  agentId: idSchema.nullable().default(null),
  functionalityIds: referenceList(),
  planIds: referenceList(),
  beliefIds: referenceList(),
  eventIds: referenceList()
})

const V6PlanSchema = z.object({
  ...legacyArtifact,
  agentId: idSchema.nullable().default(null),
  capabilityId: idSchema.nullable().default(null),
  triggerEventId: idSchema.nullable().default(null),
  context: z.string().default(''),
  body: z.string().default(''),
  realizesFunctionalityIds: referenceList(),
  subgoalIds: referenceList(),
  invokedPlanIds: referenceList(),
  dataIds: referenceList()
})

const V6DetailedDesignSchema = z.object({
  capabilities: z.array(V6CapabilitySchema).default([]),
  beliefs: z.array(BeliefSchema).default([]),
  events: z.array(EventSchema).default([]),
  plans: z.array(V6PlanSchema).default([])
})

const V6RoleSchema = z.object({
  ...legacyArtifact,
  responsibilities: z.array(z.string()).default([]),
  goalIds: referenceList(),
  perceptionIds: referenceList(),
  actionIds: referenceList(),
  scenarioIds: referenceList()
})

const V6SpecificationSchema = z.object({
  goals: z.array(V6GoalSchema).default([]),
  scenarios: z.array(V6ScenarioSchema).default([]),
  roles: z.array(V6RoleSchema).default([]),
  perceptions: z.array(PerceptionDescriptorSchema).default([]),
  actions: z.array(ActionDescriptorSchema).default([]),
  functionalities: z.array(V6FunctionalitySchema).default([]),
  data: z.array(DataDescriptorSchema).default([])
})

const V6ArchitectureSchema = z.object({
  agentTypes: z.array(V6AgentTypeSchema).default([]),
  agents: z.array(V6AgentSchema).default([]),
  protocols: z.array(ProtocolSchema).default([])
})

const V6DiagramLayoutSchema = z.object({
  goalDiagram: z.record(z.string(), DiagramPositionSchema).default({}),
  roleDiagram: z.record(z.string(), DiagramPositionSchema).default({})
})

const V6ProjectSchema = z.object({
  schemaVersion: z.literal(6),
  metadata: ProjectMetadataSchema,
  specification: V6SpecificationSchema,
  architecture: V6ArchitectureSchema,
  detailedDesign: V6DetailedDesignSchema,
  layout: V6DiagramLayoutSchema
})

/* ------------------------------------------------------------------ */
/* Frozen v1-v5 schemas, derived from the v6 snapshot                  */
/* ------------------------------------------------------------------ */

const V1InterfaceDescriptorSchema = z.object({
  id: idSchema,
  name: z.string(),
  description: z.string().default(''),
  kind: z.enum(['percept', 'action', 'both']).default('action'),
  externalSystem: z.string().default(''),
  dataIds: z.array(idSchema).default([])
})

const V1ScenarioSchema = V6ScenarioSchema.omit({
  parentId: true,
  perceptionIds: true,
  actionIds: true,
  legacyPercepts: true,
  legacyActions: true
}).extend({
  percepts: z.array(z.string()).default([]),
  actions: z.array(z.string()).default([])
})

const V1AgentSchema = V6AgentSchema.omit({
  perceptionIds: true,
  actionIds: true,
  legacyPercepts: true,
  legacyActions: true
}).extend({
  percepts: z.array(z.string()).default([]),
  actions: z.array(z.string()).default([])
})

const V1SpecificationSchema = V6SpecificationSchema.omit({
  perceptions: true,
  actions: true
}).extend({
  scenarios: z.array(V1ScenarioSchema).default([]),
  interfaces: z.array(V1InterfaceDescriptorSchema).default([])
})

const V1ArchitectureSchema = V6ArchitectureSchema.extend({
  agents: z.array(V1AgentSchema).default([])
})

const V1ProjectSchema = z.object({
  schemaVersion: z.literal(1),
  metadata: ProjectMetadataSchema,
  specification: V1SpecificationSchema,
  architecture: V1ArchitectureSchema,
  detailedDesign: V6DetailedDesignSchema
})

const V2RoleSchema = RoleSchema.omit({
  goalIds: true,
  perceptionIds: true,
  actionIds: true,
  dataSourceIds: true
})

const V2SpecificationSchema = V6SpecificationSchema.extend({
  roles: z.array(V2RoleSchema).default([])
})

const V2ProjectSchema = V6ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  layout: true
}).extend({
  schemaVersion: z.literal(2),
  specification: V2SpecificationSchema
})

const V3ProjectSchema = V6ProjectSchema.omit({
  schemaVersion: true,
  layout: true
}).extend({
  schemaVersion: z.literal(3)
})

const V4DiagramLayoutSchema = V6DiagramLayoutSchema.omit({ roleDiagram: true })

const V4ProjectSchema = V6ProjectSchema.omit({
  schemaVersion: true,
  layout: true
}).extend({
  schemaVersion: z.literal(4),
  layout: V4DiagramLayoutSchema
})

const V5ScenarioSchema = V6ScenarioSchema.omit({ parentId: true })

const V5SpecificationSchema = V6SpecificationSchema.extend({
  scenarios: z.array(V5ScenarioSchema).default([])
})

const V5ProjectSchema = V6ProjectSchema.omit({
  schemaVersion: true,
  specification: true
}).extend({
  schemaVersion: z.literal(5),
  specification: V5SpecificationSchema
})

const V7RoleSchema = RoleSchema.omit({ dataSourceIds: true })

const V7SpecificationSchema = SpecificationSchema.omit({
  scenarios: true,
  actors: true
}).extend({
  scenarios: z.array(V7ScenarioSchema).default([]),
  roles: z.array(V7RoleSchema).default([])
})

const V8ToV15SpecificationSchema = SpecificationSchema.omit({
  scenarios: true,
  actors: true
}).extend({
  scenarios: z.array(V7ScenarioSchema).default([])
})

const V7AgentSchema = AgentDescriptorSchema.omit({ roleIds: true })

const V7ArchitectureSchema = ArchitectureSchema.omit({ dataSources: true }).extend({
  agents: z.array(V7AgentSchema).default([])
})

const V7DiagramLayoutSchema = DiagramLayoutSchema.omit({
  dataCouplingDiagram: true,
  agentRoleDiagram: true,
  systemOverviewDiagram: true,
  planDiagram: true,
  acquaintanceDiagram: true
})

const V7CapabilitySchema = z.object({
  ...legacyArtifact,
  agentId: idSchema.nullable().default(null),
  planIds: referenceList(),
  beliefIds: referenceList(),
  eventIds: referenceList()
})

const V7PlanSchema = z.object({
  ...legacyArtifact,
  agentId: idSchema.nullable().default(null),
  capabilityId: idSchema.nullable().default(null),
  triggerEventId: idSchema.nullable().default(null),
  context: z.string().default(''),
  body: z.string().default(''),
  scenarioIds: referenceList(),
  subgoalIds: referenceList(),
  invokedPlanIds: referenceList(),
  dataIds: referenceList()
})

const V7DetailedDesignSchema = z.object({
  capabilities: z.array(V7CapabilitySchema).default([]),
  beliefs: z.array(BeliefSchema).default([]),
  events: z.array(EventSchema).default([]),
  plans: z.array(V7PlanSchema).default([])
})

const V7ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  architecture: true,
  detailedDesign: true,
  layout: true
}).extend({
  schemaVersion: z.literal(7),
  specification: V7SpecificationSchema,
  architecture: V7ArchitectureSchema,
  detailedDesign: V7DetailedDesignSchema,
  layout: V7DiagramLayoutSchema
})

const V8AgentSchema = AgentDescriptorSchema.omit({ roleIds: true })

const V8ArchitectureSchema = ArchitectureSchema.extend({
  agents: z.array(V8AgentSchema).default([])
})

const V8DiagramLayoutSchema = DiagramLayoutSchema.omit({
  agentRoleDiagram: true,
  systemOverviewDiagram: true,
  planDiagram: true,
  acquaintanceDiagram: true
})

const V8ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  architecture: true,
  detailedDesign: true,
  layout: true
}).extend({
  schemaVersion: z.literal(8),
  specification: V8ToV15SpecificationSchema,
  architecture: V8ArchitectureSchema,
  detailedDesign: V7DetailedDesignSchema,
  layout: V8DiagramLayoutSchema
})

const V9DiagramLayoutSchema = DiagramLayoutSchema.omit({
  systemOverviewDiagram: true,
  planDiagram: true,
  acquaintanceDiagram: true
})

const V9ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  detailedDesign: true,
  layout: true
}).extend({
  schemaVersion: z.literal(9),
  specification: V8ToV15SpecificationSchema,
  detailedDesign: V7DetailedDesignSchema,
  layout: V9DiagramLayoutSchema
})

const V10DiagramLayoutSchema = DiagramLayoutSchema.omit({
  planDiagram: true,
  acquaintanceDiagram: true
})

// The layout keys are unchanged from v11 through v15; only v16 adds acquaintance.
const V11ToV15DiagramLayoutSchema = DiagramLayoutSchema.omit({
  acquaintanceDiagram: true
})

const V10ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  detailedDesign: true,
  layout: true
}).extend({
  schemaVersion: z.literal(10),
  specification: V8ToV15SpecificationSchema,
  detailedDesign: V7DetailedDesignSchema,
  layout: V10DiagramLayoutSchema
})

const V11ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  detailedDesign: true,
  layout: true
}).extend({
  schemaVersion: z.literal(11),
  specification: V8ToV15SpecificationSchema,
  detailedDesign: V7DetailedDesignSchema,
  layout: V11ToV15DiagramLayoutSchema
})

const V12DetailedDesignSchema = DetailedDesignSchema.omit({ planMessages: true })

const V12ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  detailedDesign: true,
  layout: true
}).extend({
  schemaVersion: z.literal(12),
  specification: V8ToV15SpecificationSchema,
  detailedDesign: V12DetailedDesignSchema,
  layout: V11ToV15DiagramLayoutSchema
})

const V13PlanSchema = PlanSchema.omit({ actionIds: true, perceptionIds: true })

const V13DetailedDesignSchema = DetailedDesignSchema.extend({
  plans: z.array(V13PlanSchema).default([])
})

const V13ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  detailedDesign: true,
  layout: true
}).extend({
  schemaVersion: z.literal(13),
  specification: V8ToV15SpecificationSchema,
  detailedDesign: V13DetailedDesignSchema,
  layout: V11ToV15DiagramLayoutSchema
})

const V14PlanSchema = PlanSchema.omit({ perceptionIds: true })

const V14DetailedDesignSchema = DetailedDesignSchema.extend({
  plans: z.array(V14PlanSchema).default([])
})

const V14ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  detailedDesign: true,
  layout: true
}).extend({
  schemaVersion: z.literal(14),
  specification: V8ToV15SpecificationSchema,
  detailedDesign: V14DetailedDesignSchema,
  layout: V11ToV15DiagramLayoutSchema
})

const V15ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true,
  layout: true
}).extend({
  schemaVersion: z.literal(15),
  specification: V8ToV15SpecificationSchema,
  layout: V11ToV15DiagramLayoutSchema
})

const V16ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true
}).extend({
  schemaVersion: z.literal(16),
  specification: V8ToV15SpecificationSchema
})

const V17PerceptionSchema = PerceptionDescriptorSchema.omit({ actorId: true })

const V17ToV19ScenarioSchema = UseCaseScenarioSchema.omit({ executionSteps: true })

const V17SpecificationSchema = SpecificationSchema.extend({
  perceptions: z.array(V17PerceptionSchema).default([]),
  scenarios: z.array(V17ToV19ScenarioSchema).default([])
})

const V17ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true
}).extend({
  schemaVersion: z.literal(17),
  specification: V17SpecificationSchema
})

const V18ActionSchema = ActionDescriptorSchema.omit({ actorId: true })

const V18SpecificationSchema = SpecificationSchema.extend({
  actions: z.array(V18ActionSchema).default([]),
  scenarios: z.array(V17ToV19ScenarioSchema).default([])
})

const V18ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true
}).extend({
  schemaVersion: z.literal(18),
  specification: V18SpecificationSchema
})

const V19SpecificationSchema = SpecificationSchema.extend({
  scenarios: z.array(V17ToV19ScenarioSchema).default([])
})

const V19ProjectSchema = ProjectSchema.omit({
  schemaVersion: true,
  specification: true
}).extend({
  schemaVersion: z.literal(19),
  specification: V19SpecificationSchema
})

export type MigrationResult =
  | { success: true; project: unknown }
  | { success: false; issues: ProjectIssue[] }

function nextId(prefix: string, counter: number): string {
  return `${prefix}-${String(counter).padStart(3, '0')}`
}

function union(base: string[], extra: string[]): string[] {
  return [...new Set([...base, ...extra])]
}

/* ------------------------------------------------------------------ */
/* Migration steps                                                     */
/* ------------------------------------------------------------------ */

/**
 * Converts a v1 project to the v2 shape:
 * - interface descriptors become perception and/or action descriptors;
 * - scenario and agent percept/action text is preserved in legacy fields.
 */
export function migrateV1ToV2(raw: unknown): MigrationResult {
  const parsed = V1ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  const v1 = parsed.data
  const perceptions: PerceptionDescriptor[] = []
  const actions: ActionDescriptor[] = []
  let perceptionCounter = 0
  let actionCounter = 0

  for (const descriptor of v1.specification.interfaces) {
    if (descriptor.kind === 'percept' || descriptor.kind === 'both') {
      perceptionCounter += 1
      perceptions.push({
        id: nextId('PER', perceptionCounter),
        name: descriptor.name,
        description: descriptor.description,
        externalSystem: descriptor.externalSystem,
        actorId: null,
        dataIds: descriptor.dataIds
      })
    }
    if (descriptor.kind === 'action' || descriptor.kind === 'both') {
      actionCounter += 1
      actions.push({
        id: nextId('ACT', actionCounter),
        name: descriptor.name,
        description: descriptor.description,
        externalSystem: descriptor.externalSystem,
        actorId: null,
        dataIds: descriptor.dataIds
      })
    }
  }

  const project = {
    schemaVersion: 2,
    metadata: v1.metadata,
    specification: {
      goals: v1.specification.goals,
      roles: v1.specification.roles,
      functionalities: v1.specification.functionalities,
      data: v1.specification.data,
      perceptions,
      actions,
      scenarios: v1.specification.scenarios.map((scenario) => {
        const { percepts, actions: scenarioActions, ...rest } = scenario
        return {
          ...rest,
          perceptionIds: [],
          actionIds: [],
          legacyPercepts: percepts,
          legacyActions: scenarioActions
        }
      })
    },
    architecture: {
      ...v1.architecture,
      agents: v1.architecture.agents.map((agent) => {
        const { percepts, actions: agentActions, ...rest } = agent
        return {
          ...rest,
          perceptionIds: [],
          actionIds: [],
          legacyPercepts: percepts,
          legacyActions: agentActions
        }
      })
    },
    detailedDesign: v1.detailedDesign
  }

  return { success: true, project }
}

/**
 * Converts v2 to v3 by deriving each role's goal, perception and action
 * associations from its scenarios.
 */
export function migrateV2ToV3(raw: unknown): MigrationResult {
  const parsed = V2ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  const v2 = parsed.data
  const scenariosById = new Map(
    v2.specification.scenarios.map((scenario) => [scenario.id, scenario])
  )

  const roles = v2.specification.roles.map((role) => {
    const goalIds: string[] = []
    const perceptionIds: string[] = []
    const actionIds: string[] = []

    for (const scenarioId of role.scenarioIds) {
      const scenario = scenariosById.get(scenarioId)
      if (!scenario) continue

      if (scenario.goalId && !goalIds.includes(scenario.goalId)) {
        goalIds.push(scenario.goalId)
      }
      for (const id of scenario.perceptionIds) {
        if (!perceptionIds.includes(id)) perceptionIds.push(id)
      }
      for (const id of scenario.actionIds) {
        if (!actionIds.includes(id)) actionIds.push(id)
      }
    }

    return { ...role, goalIds, perceptionIds, actionIds }
  })

  return {
    success: true,
    project: {
      ...v2,
      schemaVersion: 3,
      specification: { ...v2.specification, roles }
    }
  }
}

/** Adds the persisted goal-diagram layout (v3 to v4). */
export function migrateV3ToV4(raw: unknown): MigrationResult {
  const parsed = V3ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 4,
      layout: { goalDiagram: {} }
    }
  }
}

/** Adds the persisted role-diagram layout (v4 to v5). */
export function migrateV4ToV5(raw: unknown): MigrationResult {
  const parsed = V4ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 5,
      layout: { ...parsed.data.layout, roleDiagram: {} }
    }
  }
}

/** Adds scenario parent links, keeping every existing scenario a root (v5 to v6). */
export function migrateV5ToV6(raw: unknown): MigrationResult {
  const parsed = V5ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 6,
      specification: {
        ...parsed.data.specification,
        scenarios: parsed.data.specification.scenarios.map((scenario) => ({
          ...scenario,
          parentId: null
        }))
      }
    }
  }
}

/**
 * Merges functionalities into scenarios (v6 to v7):
 * - data and agent assignments move to the scenario;
 * - functionality goals become the primary or related goals;
 * - plans link to scenarios instead of functionalities;
 * - functionalities and their reference fields are removed.
 */
export function migrateV6ToV7(raw: unknown): MigrationResult {
  const parsed = V6ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  const v6 = parsed.data
  const { specification, architecture, detailedDesign } = v6

  const allIds = new Set<string>([
    ...specification.goals.map((item) => item.id),
    ...specification.scenarios.map((item) => item.id),
    ...specification.roles.map((item) => item.id),
    ...specification.perceptions.map((item) => item.id),
    ...specification.actions.map((item) => item.id),
    ...specification.functionalities.map((item) => item.id),
    ...specification.data.map((item) => item.id),
    ...architecture.agentTypes.map((item) => item.id),
    ...architecture.agents.map((item) => item.id),
    ...architecture.protocols.map((item) => item.id),
    ...architecture.protocols.flatMap((protocol) =>
      protocol.messages.map((message) => message.id)
    ),
    ...detailedDesign.capabilities.map((item) => item.id),
    ...detailedDesign.beliefs.map((item) => item.id),
    ...detailedDesign.events.map((item) => item.id),
    ...detailedDesign.plans.map((item) => item.id)
  ])

  const mergedScenarios: V7Scenario[] = specification.scenarios.map(
    (scenario) => ({
      ...scenario,
      relatedGoalIds: [],
      inputDataIds: [],
      outputDataIds: [],
      agentTypeIds: [],
      agentIds: []
    })
  )
  const scenarioById = new Map(
    mergedScenarios.map((scenario) => [scenario.id, scenario])
  )

  const functionalityScenarios = new Map<string, string[]>()

  for (const functionality of specification.functionalities) {
    const linked = functionality.scenarioIds.filter((id) => scenarioById.has(id))

    if (linked.length === 0) {
      const id = makeId('scenario', allIds)
      allIds.add(id)
      const [primaryGoal, ...relatedGoals] = functionality.goalIds
      const scenario: V7Scenario = {
        id,
        name: functionality.name,
        description: functionality.description,
        parentId: null,
        goalId: primaryGoal ?? null,
        relatedGoalIds: relatedGoals,
        actors: [],
        perceptionIds: [],
        actionIds: [],
        inputDataIds: functionality.inputDataIds,
        outputDataIds: functionality.outputDataIds,
        agentTypeIds: architecture.agentTypes
          .filter((item) => item.functionalityIds.includes(functionality.id))
          .map((item) => item.id),
        agentIds: architecture.agents
          .filter((item) => item.functionalityIds.includes(functionality.id))
          .map((item) => item.id),
        legacyPercepts: [],
        legacyActions: [],
        normalPath: [],
        alternatePaths: []
      }
      mergedScenarios.push(scenario)
      scenarioById.set(id, scenario)
      linked.push(id)
    }

    functionalityScenarios.set(functionality.id, linked)

    for (const scenarioId of linked) {
      const scenario = scenarioById.get(scenarioId)
      if (!scenario) continue

      for (const goalId of functionality.goalIds) {
        if (!scenario.goalId) scenario.goalId = goalId
        else if (
          goalId !== scenario.goalId &&
          !scenario.relatedGoalIds.includes(goalId)
        ) {
          scenario.relatedGoalIds.push(goalId)
        }
      }

      scenario.inputDataIds = union(
        scenario.inputDataIds,
        functionality.inputDataIds
      )
      scenario.outputDataIds = union(
        scenario.outputDataIds,
        functionality.outputDataIds
      )
      scenario.agentTypeIds = union(
        scenario.agentTypeIds,
        architecture.agentTypes
          .filter((item) => item.functionalityIds.includes(functionality.id))
          .map((item) => item.id)
      )
      scenario.agentIds = union(
        scenario.agentIds,
        architecture.agents
          .filter((item) => item.functionalityIds.includes(functionality.id))
          .map((item) => item.id)
      )
    }
  }

  const goals = specification.goals.map((goal) => ({
    id: goal.id,
    name: goal.name,
    description: goal.description,
    parentId: goal.parentId,
    type: goal.type,
    priority: goal.priority
  }))

  const agentTypes = architecture.agentTypes.map((agentType) => ({
    id: agentType.id,
    name: agentType.name,
    description: agentType.description
  }))

  const agents = architecture.agents.map((agent) => ({
    id: agent.id,
    name: agent.name,
    description: agent.description,
    agentTypeId: agent.agentTypeId,
    perceptionIds: agent.perceptionIds,
    actionIds: agent.actionIds,
    legacyPercepts: agent.legacyPercepts,
    legacyActions: agent.legacyActions
  }))

  const capabilities = detailedDesign.capabilities.map((capability) => ({
    id: capability.id,
    name: capability.name,
    description: capability.description,
    agentId: capability.agentId,
    planIds: capability.planIds,
    beliefIds: capability.beliefIds,
    eventIds: capability.eventIds
  }))

  const plans = detailedDesign.plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    agentId: plan.agentId,
    capabilityId: plan.capabilityId,
    triggerEventId: plan.triggerEventId,
    context: plan.context,
    body: plan.body,
    scenarioIds: [
      ...new Set(
        plan.realizesFunctionalityIds.flatMap(
          (functionalityId) => functionalityScenarios.get(functionalityId) ?? []
        )
      )
    ],
    subgoalIds: plan.subgoalIds,
    invokedPlanIds: plan.invokedPlanIds,
    dataIds: plan.dataIds
  }))

  return {
    success: true,
    project: {
      schemaVersion: 7,
      metadata: v6.metadata,
      specification: {
        goals,
        scenarios: mergedScenarios,
        roles: specification.roles,
        perceptions: specification.perceptions,
        actions: specification.actions,
        data: specification.data
      },
      architecture: {
        agentTypes,
        agents,
        protocols: architecture.protocols
      },
      detailedDesign: {
        capabilities,
        beliefs: detailedDesign.beliefs,
        events: detailedDesign.events,
        plans
      },
      layout: v6.layout
    }
  }
}

/**
 * Converts a v7 project to v8 by adding internal data sources, role links and
 * the persisted data-coupling diagram layout.
 */
export function migrateV7ToV8(raw: unknown): MigrationResult {
  const parsed = V7ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 8,
      specification: {
        ...parsed.data.specification,
        roles: parsed.data.specification.roles.map((role) => ({
          ...role,
          dataSourceIds: []
        }))
      },
      architecture: {
        ...parsed.data.architecture,
        dataSources: []
      },
      layout: {
        ...parsed.data.layout,
        dataCouplingDiagram: {}
      }
    }
  }
}

/**
 * Converts a v8 project to v9 by adding agent-role grouping and its diagram
 * layout. Agent perceptions and actions remain direct; inherited values are
 * derived at runtime.
 */
export function migrateV8ToV9(raw: unknown): MigrationResult {
  const parsed = V8ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 9,
      architecture: {
        ...parsed.data.architecture,
        agents: parsed.data.architecture.agents.map((agent) => ({
          ...agent,
          roleIds: []
        }))
      },
      layout: {
        ...parsed.data.layout,
        agentRoleDiagram: {}
      }
    }
  }
}

/**
 * Converts a v9 project to v10 by adding the persisted whole-system overview
 * layout.
 */
export function migrateV9ToV10(raw: unknown): MigrationResult {
  const parsed = V9ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 10,
      layout: {
        ...parsed.data.layout,
        systemOverviewDiagram: {}
      }
    }
  }
}

/**
 * Converts a v10 project to v11 by adding the persisted plan-diagram layout.
 */
export function migrateV10ToV11(raw: unknown): MigrationResult {
  const parsed = V10ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 11,
      layout: {
        ...parsed.data.layout,
        planDiagram: {}
      }
    }
  }
}

/**
 * Converts a v11 project to v12:
 * - capability agent ownership becomes a list;
 * - plan ownership moves to the capability, creating migrated capabilities
 *   for plans that had an agent but no capability.
 */
export function migrateV11ToV12(raw: unknown): MigrationResult {
  const parsed = V11ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  const v11 = parsed.data
  const capabilityIds = new Set(
    v11.detailedDesign.capabilities.map((capability) => capability.id)
  )
  const nextCapabilityId = (): string => {
    const id = makeId('capability', capabilityIds)
    capabilityIds.add(id)
    return id
  }
  const agentName = (agentId: string): string =>
    v11.architecture.agents.find((agent) => agent.id === agentId)?.name ?? agentId

  const capabilities = v11.detailedDesign.capabilities.map((capability) => ({
    id: capability.id,
    name: capability.name,
    description: capability.description,
    agentIds: capability.agentId ? [capability.agentId] : [],
    planIds: [...capability.planIds],
    beliefIds: [...capability.beliefIds],
    eventIds: [...capability.eventIds]
  }))

  const migratedCapabilityByAgent = new Map<string, string>()

  const plans = v11.detailedDesign.plans.map((plan) => {
    let capabilityId = plan.capabilityId

    if (plan.agentId) {
      let capability = capabilityId
        ? capabilities.find((item) => item.id === capabilityId)
        : undefined

      if (!capability) {
        const existing = migratedCapabilityByAgent.get(plan.agentId)
        if (existing) {
          capabilityId = existing
        } else {
          capabilityId = nextCapabilityId()
          capabilities.push({
            id: capabilityId,
            name: `Migrated capability for ${agentName(plan.agentId)}`,
            description: '',
            agentIds: [plan.agentId],
            planIds: [],
            beliefIds: [],
            eventIds: []
          })
          migratedCapabilityByAgent.set(plan.agentId, capabilityId)
        }
        capability = capabilities.find((item) => item.id === capabilityId)
      }

      if (capability && !capability.agentIds.includes(plan.agentId)) {
        capability.agentIds.push(plan.agentId)
      }
    }

    if (capabilityId) {
      const capability = capabilities.find((item) => item.id === capabilityId)
      if (capability && !capability.planIds.includes(plan.id)) {
        capability.planIds.push(plan.id)
      }
    }

    return {
      id: plan.id,
      name: plan.name,
      description: plan.description,
      capabilityId,
      triggerEventId: plan.triggerEventId,
      context: plan.context,
      body: plan.body,
      scenarioIds: plan.scenarioIds,
      subgoalIds: plan.subgoalIds,
      invokedPlanIds: plan.invokedPlanIds,
      dataIds: plan.dataIds
    }
  })

  return {
    success: true,
    project: {
      ...v11,
      schemaVersion: 12,
      detailedDesign: {
        capabilities,
        beliefs: v11.detailedDesign.beliefs,
        events: v11.detailedDesign.events,
        plans
      }
    }
  }
}

/**
 * Converts a v12 project to v13 by adding the plan-message artifact list.
 */
export function migrateV12ToV13(raw: unknown): MigrationResult {
  const parsed = V12ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 13,
      detailedDesign: { ...parsed.data.detailedDesign, planMessages: [] }
    }
  }
}

/**
 * Converts a v13 project to v14 by adding the actions performed by each plan.
 */
export function migrateV13ToV14(raw: unknown): MigrationResult {
  const parsed = V13ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 14,
      detailedDesign: {
        ...parsed.data.detailedDesign,
        plans: parsed.data.detailedDesign.plans.map((plan) => ({
          ...plan,
          actionIds: []
        }))
      }
    }
  }
}

/**
 * Converts a v14 project to v15 by adding the perceptions received by each plan.
 */
export function migrateV14ToV15(raw: unknown): MigrationResult {
  const parsed = V14ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 15,
      detailedDesign: {
        ...parsed.data.detailedDesign,
        plans: parsed.data.detailedDesign.plans.map((plan) => ({
          ...plan,
          perceptionIds: []
        }))
      }
    }
  }
}

/**
 * Converts a v15 project to v16 by adding the persisted acquaintance layout.
 */
export function migrateV15ToV16(raw: unknown): MigrationResult {
  const parsed = V15ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 16,
      layout: { ...parsed.data.layout, acquaintanceDiagram: {} }
    }
  }
}

/**
 * Converts a v16 project to v17 by creating actor artifacts from the free-text
 * actor lists and replacing those lists with actor references.
 */
export function migrateV16ToV17(raw: unknown): MigrationResult {
  const parsed = V16ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  const specification = parsed.data.specification
  const normalize = (value: string): string => value.trim().toLowerCase()
  const roleById = new Map(specification.roles.map((role) => [role.id, role]))
  const roleByName = new Map(
    specification.roles.map((role) => [normalize(role.name), role])
  )

  const keyFor = (value: string): string | null => {
    const trimmed = value.trim()
    if (!trimmed) return null
    const role = roleById.get(trimmed) ?? roleByName.get(normalize(trimmed))
    return role ? `role:${role.id}` : `text:${normalize(trimmed)}`
  }

  const keyOrder: string[] = []
  const rawByKey = new Map<string, string>()
  for (const scenario of specification.scenarios) {
    for (const actor of scenario.actors) {
      const key = keyFor(actor)
      if (!key || rawByKey.has(key)) continue
      rawByKey.set(key, actor.trim())
      keyOrder.push(key)
    }
  }

  const actors = keyOrder.map((key, index) => {
    const roleId = key.startsWith('role:') ? key.slice(5) : null
    const role = roleId ? roleById.get(roleId) : undefined
    return {
      id: `AR-${String(index + 1).padStart(3, '0')}`,
      name: role?.name ?? rawByKey.get(key) ?? key,
      description: '',
      kind: 'person' as const
    }
  })

  const actorIdByKey = new Map(
    keyOrder.map((key, index) => [key, actors[index]?.id ?? ''])
  )

  const scenarios = specification.scenarios.map((scenario) => {
    const { actors: legacyActors, ...rest } = scenario
    const actorIds = [
      ...new Set(
        legacyActors
          .map((actor) => {
            const key = keyFor(actor)
            return key ? actorIdByKey.get(key) : undefined
          })
          .filter((id): id is string => Boolean(id))
      )
    ]
    return { ...rest, actorIds }
  })

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 17,
      specification: {
        goals: specification.goals,
        scenarios,
        roles: specification.roles,
        perceptions: specification.perceptions,
        actions: specification.actions,
        actors,
        data: specification.data
      }
    }
  }
}

/**
 * Converts a v17 project to v18 by adding the optional generating actor to
 * each perception.
 */
export function migrateV17ToV18(raw: unknown): MigrationResult {
  const parsed = V17ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 18,
      specification: {
        ...parsed.data.specification,
        perceptions: parsed.data.specification.perceptions.map((perception) => ({
          ...perception,
          actorId: null
        }))
      }
    }
  }
}

/**
 * Converts a v18 project to v19 by assigning a receiving actor to every
 * action. Actors are reused by name or created from the external system.
 */
export function migrateV18ToV19(raw: unknown): MigrationResult {
  const parsed = V18ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  const specification = parsed.data.specification
  const normalize = (value: string): string => value.trim().toLowerCase()
  const actors = [...specification.actors]
  const actorByName = new Map(actors.map((actor) => [normalize(actor.name), actor]))
  const actorIds = new Set(actors.map((actor) => actor.id))

  const actions = specification.actions.map((action) => {
    const system = action.externalSystem.trim()
    const name = system || 'Unassigned actor'
    let actor = actorByName.get(normalize(name))

    if (!actor) {
      const id = makeId('actor', actorIds)
      actorIds.add(id)
      actor = {
        id,
        name,
        description: system ? `External system ${system}` : '',
        kind: system ? ('externalSystem' as const) : ('other' as const)
      }
      actors.push(actor)
      actorByName.set(normalize(name), actor)
    }

    return { ...action, actorId: actor.id }
  })

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: 19,
      specification: { ...specification, actors, actions }
    }
  }
}

/**
 * Converts a v19 project to v20 by adding the ordered execution steps to each
 * use case scenario.
 */
export function migrateV19ToV20(raw: unknown): MigrationResult {
  const parsed = V19ProjectSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return {
    success: true,
    project: {
      ...parsed.data,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      specification: {
        ...parsed.data.specification,
        scenarios: parsed.data.specification.scenarios.map((scenario) => ({
          ...scenario,
          executionSteps: []
        }))
      }
    }
  }
}
