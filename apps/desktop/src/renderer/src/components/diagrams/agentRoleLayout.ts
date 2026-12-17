import { layoutElk } from './elkLayout'

export const AGENT_ROLE_NODE_WIDTH = 200
export const AGENT_ROLE_NODE_HEIGHT = 80

export type AgentRoleNodeKind = 'role' | 'agent'

export interface AgentRoleLayoutNode {
  id: string
  kind: AgentRoleNodeKind
}

export interface AgentRoleLayoutEdge {
  source: string
  target: string
}

function fallbackLayout(
  nodes: AgentRoleLayoutNode[]
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()
  let roleRow = 0
  let agentRow = 0

  for (const node of nodes) {
    if (node.kind === 'role') {
      positions.set(node.id, { x: 0, y: roleRow * 110 })
      roleRow += 1
    } else {
      positions.set(node.id, { x: 340, y: agentRow * 110 })
      agentRow += 1
    }
  }

  return positions
}

export async function layoutAgentRoleGraph(
  nodes: AgentRoleLayoutNode[],
  edges: AgentRoleLayoutEdge[]
): Promise<Map<string, { x: number; y: number }>> {
  if (nodes.length === 0) return new Map()

  const positions = await layoutElk(
    nodes.map((node) => ({
      id: node.id,
      width: AGENT_ROLE_NODE_WIDTH,
      height: AGENT_ROLE_NODE_HEIGHT
    })),
    edges,
    { direction: 'RIGHT' }
  )

  return positions.size === nodes.length ? positions : fallbackLayout(nodes)
}
