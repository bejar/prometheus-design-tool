import { layoutElk, layoutSpacing, type LayoutMode } from './elkLayout'

export const AGENT_ROLE_NODE_WIDTH = 200
export const AGENT_ROLE_NODE_HEIGHT = 80
export const AGENT_ROLE_AGENT_HEIGHT = 120

export type AgentRoleNodeKind = 'role' | 'agent'

export function agentRoleDimensions(kind: AgentRoleNodeKind): {
  width: number
  height: number
} {
  return {
    width: AGENT_ROLE_NODE_WIDTH,
    height: kind === 'agent' ? AGENT_ROLE_AGENT_HEIGHT : AGENT_ROLE_NODE_HEIGHT
  }
}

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
  const columns = new Map<number, number>()

  for (const node of nodes) {
    const column = node.kind === 'role' ? 0 : 1
    const y = columns.get(column) ?? 0
    positions.set(node.id, { x: column * 340, y })
    columns.set(column, y + agentRoleDimensions(node.kind).height + 40)
  }

  return positions
}

export async function layoutAgentRoleGraph(
  nodes: AgentRoleLayoutNode[],
  edges: AgentRoleLayoutEdge[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  if (nodes.length === 0) return new Map()

  const positions = await layoutElk(
    nodes.map((node) => ({
      id: node.id,
      ...agentRoleDimensions(node.kind)
    })),
    edges,
    { direction: 'RIGHT', ...layoutSpacing(mode) }
  )

  return positions.size === nodes.length ? positions : fallbackLayout(nodes)
}
