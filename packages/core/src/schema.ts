import { z } from 'zod'
import { ID_PATTERN } from './ids'
import { CURRENT_SCHEMA_VERSION } from './version'

export const idSchema = z
  .string()
  .regex(ID_PATTERN, 'Identifiers must look like G-001, AT-002 or PL-010')

const idList = () => z.array(idSchema).default([])

const artifact = {
  id: idSchema,
  name: z.string().min(1, 'Name is required'),
  description: z.string().default('')
}

/* ------------------------------------------------------------------ */
/* Specification                                                       */
/* ------------------------------------------------------------------ */

export const GoalSchema = z.object({
  ...artifact,
  parentId: idSchema.nullable().default(null),
  type: z.enum(['achieve', 'maintain', 'query', 'softgoal']).default('achieve'),
  priority: z.enum(['low', 'medium', 'high']).default('medium')
})

export const ScenarioStepSchema = z.object({
  description: z.string().min(1)
})

export const AlternatePathSchema = z.object({
  name: z.string().min(1),
  steps: z.array(ScenarioStepSchema).default([])
})

export const ScenarioExecutionStepSchema = z.object({
  kind: z.enum(['goal', 'action', 'perception']),
  artifactId: idSchema
})

export const UseCaseScenarioSchema = z.object({
  ...artifact,
  parentId: idSchema.nullable().default(null),
  goalId: idSchema.nullable().default(null),
  relatedGoalIds: idList(),
  actorIds: idList(),
  perceptionIds: idList(),
  actionIds: idList(),
  inputDataIds: idList(),
  outputDataIds: idList(),
  agentTypeIds: idList(),
  agentIds: idList(),
  /** Free text carried over from schema v1; re-link it manually and clear it. */
  legacyPercepts: z.array(z.string()).default([]),
  /** Free text carried over from schema v1; re-link it manually and clear it. */
  legacyActions: z.array(z.string()).default([]),
  normalPath: z.array(ScenarioStepSchema).default([]),
  alternatePaths: z.array(AlternatePathSchema).default([]),
  executionSteps: z.array(ScenarioExecutionStepSchema).default([])
})

export const RoleSchema = z.object({
  ...artifact,
  responsibilities: z.array(z.string()).default([]),
  goalIds: idList(),
  perceptionIds: idList(),
  actionIds: idList(),
  dataSourceIds: idList(),
  scenarioIds: idList()
})

export const PerceptionDescriptorSchema = z.object({
  ...artifact,
  externalSystem: z.string().default(''),
  actorId: idSchema.nullable().default(null),
  dataIds: idList()
})

export const ActionDescriptorSchema = z.object({
  ...artifact,
  externalSystem: z.string().default(''),
  actorId: idSchema.nullable().default(null),
  dataIds: idList()
})

export const ActorDescriptorSchema = z.object({
  ...artifact,
  kind: z
    .enum(['person', 'organization', 'externalSystem', 'other'])
    .default('person')
})

export const DataSourceDescriptorSchema = z.object({
  ...artifact,
  kind: z
    .enum(['database', 'repository', 'file', 'service', 'cache', 'messageBroker', 'other'])
    .default('database'),
  technology: z.string().default(''),
  dataIds: idList()
})

export const DataFieldSchema = z.object({
  name: z.string().min(1),
  type: z.string().default('string'),
  description: z.string().default('')
})

export const DataDescriptorSchema = z.object({
  ...artifact,
  kind: z.enum(['entity', 'value', 'message', 'collection']).default('entity'),
  fields: z.array(DataFieldSchema).default([])
})

export const SpecificationSchema = z.object({
  goals: z.array(GoalSchema).default([]),
  scenarios: z.array(UseCaseScenarioSchema).default([]),
  roles: z.array(RoleSchema).default([]),
  perceptions: z.array(PerceptionDescriptorSchema).default([]),
  actions: z.array(ActionDescriptorSchema).default([]),
  actors: z.array(ActorDescriptorSchema).default([]),
  data: z.array(DataDescriptorSchema).default([])
})

/* ------------------------------------------------------------------ */
/* Architectural design                                                */
/* ------------------------------------------------------------------ */

export const AgentTypeSchema = z.object({
  ...artifact
})

export const AgentDescriptorSchema = z.object({
  ...artifact,
  agentTypeId: idSchema.nullable().default(null),
  roleIds: idList(),
  perceptionIds: idList(),
  actionIds: idList(),
  /** Free text carried over from schema v1; re-link it manually and clear it. */
  legacyPercepts: z.array(z.string()).default([]),
  /** Free text carried over from schema v1; re-link it manually and clear it. */
  legacyActions: z.array(z.string()).default([])
})

export const MessageDescriptorSchema = z.object({
  ...artifact,
  senderAgentId: idSchema.nullable().default(null),
  receiverAgentId: idSchema.nullable().default(null),
  content: z.string().default(''),
  dataIds: idList(),
  order: z.number().int().nonnegative().default(0)
})

export const ProtocolSchema = z.object({
  ...artifact,
  roleNames: z.array(z.string()).default([]),
  agentIds: idList(),
  messages: z.array(MessageDescriptorSchema).default([])
})

export const ArchitectureSchema = z.object({
  agentTypes: z.array(AgentTypeSchema).default([]),
  agents: z.array(AgentDescriptorSchema).default([]),
  protocols: z.array(ProtocolSchema).default([]),
  dataSources: z.array(DataSourceDescriptorSchema).default([])
})

/* ------------------------------------------------------------------ */
/* Detailed design                                                     */
/* ------------------------------------------------------------------ */

export const CapabilitySchema = z.object({
  ...artifact,
  agentIds: idList(),
  planIds: idList(),
  beliefIds: idList(),
  eventIds: idList()
})

export const BeliefSchema = z.object({
  ...artifact,
  ownerAgentId: idSchema.nullable().default(null),
  dataType: z.string().default('string'),
  writtenByPlanIds: idList(),
  readByPlanIds: idList()
})

export const EventSchema = z.object({
  ...artifact,
  kind: z.enum(['percept', 'message', 'internal', 'goal']).default('internal'),
  producerAgentId: idSchema.nullable().default(null),
  consumerPlanIds: idList(),
  payloadDataIds: idList()
})

export const PlanSchema = z.object({
  ...artifact,
  capabilityId: idSchema.nullable().default(null),
  triggerEventId: idSchema.nullable().default(null),
  context: z.string().default(''),
  body: z.string().default(''),
  scenarioIds: idList(),
  actionIds: idList(),
  perceptionIds: idList(),
  subgoalIds: idList(),
  invokedPlanIds: idList(),
  dataIds: idList()
})

export const PlanMessageSchema = z.object({
  ...artifact,
  senderPlanId: idSchema.nullable().default(null),
  receiverPlanId: idSchema.nullable().default(null),
  content: z.string().default(''),
  dataIds: idList(),
  order: z.number().int().nonnegative().default(0)
})

export const DetailedDesignSchema = z.object({
  capabilities: z.array(CapabilitySchema).default([]),
  beliefs: z.array(BeliefSchema).default([]),
  events: z.array(EventSchema).default([]),
  plans: z.array(PlanSchema).default([]),
  planMessages: z.array(PlanMessageSchema).default([])
})

/* ------------------------------------------------------------------ */
/* Project                                                             */
/* ------------------------------------------------------------------ */

export const DiagramPositionSchema = z.object({
  x: z.number().refine(Number.isFinite, 'Position must be a finite number'),
  y: z.number().refine(Number.isFinite, 'Position must be a finite number')
})

export const DiagramLayoutSchema = z.object({
  goalDiagram: z.record(z.string(), DiagramPositionSchema).default({}),
  roleDiagram: z.record(z.string(), DiagramPositionSchema).default({}),
  dataCouplingDiagram: z.record(z.string(), DiagramPositionSchema).default({}),
  agentRoleDiagram: z.record(z.string(), DiagramPositionSchema).default({}),
  systemOverviewDiagram: z.record(z.string(), DiagramPositionSchema).default({}),
  planDiagram: z.record(z.string(), DiagramPositionSchema).default({}),
  acquaintanceDiagram: z.record(z.string(), DiagramPositionSchema).default({})
})

export const ProjectMetadataSchema = z.object({
  name: z.string().min(1, 'Project name is required'),
  description: z.string().default(''),
  authors: z.array(z.string()).default([]),
  course: z.string().default(''),
  version: z.string().default('0.1.0'),
  createdAt: z.string(),
  updatedAt: z.string()
})

export const ProjectSchema = z.object({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  metadata: ProjectMetadataSchema,
  specification: SpecificationSchema,
  architecture: ArchitectureSchema,
  detailedDesign: DetailedDesignSchema,
  layout: DiagramLayoutSchema
})

export type Goal = z.infer<typeof GoalSchema>
export type ScenarioStep = z.infer<typeof ScenarioStepSchema>
export type AlternatePath = z.infer<typeof AlternatePathSchema>
export type ScenarioExecutionStep = z.infer<typeof ScenarioExecutionStepSchema>
export type UseCaseScenario = z.infer<typeof UseCaseScenarioSchema>
export type Role = z.infer<typeof RoleSchema>
export type PerceptionDescriptor = z.infer<typeof PerceptionDescriptorSchema>
export type ActionDescriptor = z.infer<typeof ActionDescriptorSchema>
export type ActorDescriptor = z.infer<typeof ActorDescriptorSchema>
export type DataSourceDescriptor = z.infer<typeof DataSourceDescriptorSchema>
export type DataField = z.infer<typeof DataFieldSchema>
export type DataDescriptor = z.infer<typeof DataDescriptorSchema>
export type Specification = z.infer<typeof SpecificationSchema>
export type AgentType = z.infer<typeof AgentTypeSchema>
export type AgentDescriptor = z.infer<typeof AgentDescriptorSchema>
export type MessageDescriptor = z.infer<typeof MessageDescriptorSchema>
export type Protocol = z.infer<typeof ProtocolSchema>
export type Architecture = z.infer<typeof ArchitectureSchema>
export type Capability = z.infer<typeof CapabilitySchema>
export type Belief = z.infer<typeof BeliefSchema>
export type Event = z.infer<typeof EventSchema>
export type Plan = z.infer<typeof PlanSchema>
export type PlanMessage = z.infer<typeof PlanMessageSchema>
export type DetailedDesign = z.infer<typeof DetailedDesignSchema>
export type DiagramPosition = z.infer<typeof DiagramPositionSchema>
export type DiagramLayout = z.infer<typeof DiagramLayoutSchema>
export type ProjectMetadata = z.infer<typeof ProjectMetadataSchema>
export type Project = z.infer<typeof ProjectSchema>
