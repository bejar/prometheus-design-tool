const PALETTE = [
  '#6366f1',
  '#0ea5e9',
  '#f59e0b',
  '#ec4899',
  '#10b981',
  '#8b5cf6',
  '#ef4444',
  '#14b8a6'
]

/** Stable palette colour for an agent, derived from its ID. */
export function agentColor(agentId: string): string {
  let hash = 0
  for (let index = 0; index < agentId.length; index += 1) {
    hash = (hash * 31 + agentId.charCodeAt(index)) >>> 0
  }
  return PALETTE[hash % PALETTE.length] as string
}

export interface ColoredAgent {
  id: string
  name: string
  color: string
}

/** Agents of a capability with their colours, in capability order. */
export function capabilityAgentColors(
  capabilityId: string | null,
  capabilities: Array<{ id: string; agentIds: string[] }>,
  agents: Array<{ id: string; name: string }>
): ColoredAgent[] {
  if (!capabilityId) return []
  const capability = capabilities.find((item) => item.id === capabilityId)
  if (!capability) return []

  return capability.agentIds.flatMap((agentId) => {
    const agent = agents.find((item) => item.id === agentId)
    return agent
      ? [{ id: agent.id, name: agent.name, color: agentColor(agent.id) }]
      : []
  })
}
