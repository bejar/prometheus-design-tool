import type { AgentDescriptor, Capability, Plan, Project } from './schema'

export function capabilityForPlan(
  project: Project,
  plan: Plan
): Capability | undefined {
  if (!plan.capabilityId) return undefined
  return project.detailedDesign.capabilities.find(
    (capability) => capability.id === plan.capabilityId
  )
}

export function agentsForPlan(project: Project, plan: Plan): AgentDescriptor[] {
  const capability = capabilityForPlan(project, plan)
  if (!capability) return []
  return capability.agentIds
    .map((id) => project.architecture.agents.find((agent) => agent.id === id))
    .filter((agent): agent is AgentDescriptor => agent !== undefined)
}

export function capabilitiesForAgent(
  project: Project,
  agentId: string
): Capability[] {
  return project.detailedDesign.capabilities.filter((capability) =>
    capability.agentIds.includes(agentId)
  )
}
