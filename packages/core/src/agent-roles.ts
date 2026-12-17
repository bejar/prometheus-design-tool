import type { AgentDescriptor, Project, Role } from './schema'

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

export function rolesForAgent(project: Project, agent: AgentDescriptor): Role[] {
  const byId = new Map(project.specification.roles.map((role) => [role.id, role]))
  return agent.roleIds
    .map((id) => byId.get(id))
    .filter((role): role is Role => role !== undefined)
}

export function agentsForRole(project: Project, roleId: string): AgentDescriptor[] {
  return project.architecture.agents.filter((agent) => agent.roleIds.includes(roleId))
}

export function inheritedPerceptionIds(
  project: Project,
  agent: AgentDescriptor
): string[] {
  return unique(rolesForAgent(project, agent).flatMap((role) => role.perceptionIds))
}

export function inheritedActionIds(project: Project, agent: AgentDescriptor): string[] {
  return unique(rolesForAgent(project, agent).flatMap((role) => role.actionIds))
}

export function effectivePerceptionIds(
  project: Project,
  agent: AgentDescriptor
): string[] {
  return unique([...agent.perceptionIds, ...inheritedPerceptionIds(project, agent)])
}

export function effectiveActionIds(project: Project, agent: AgentDescriptor): string[] {
  return unique([...agent.actionIds, ...inheritedActionIds(project, agent)])
}
