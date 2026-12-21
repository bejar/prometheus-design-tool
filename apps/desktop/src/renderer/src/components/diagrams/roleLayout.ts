import { layoutElk, layoutSpacing, type LayoutMode } from './elkLayout'

export const ROLE_NODE_WIDTH = 160
export const ROLE_NODE_HEIGHT = 160
export const ROLE_ARTIFACT_WIDTH = 200
export const ROLE_ARTIFACT_HEIGHT = 80

export function roleDimensions(kind: RoleLayoutNodeKind): {
  width: number
  height: number
} {
  if (kind === 'role') {
    return { width: ROLE_ARTIFACT_WIDTH, height: ROLE_ARTIFACT_HEIGHT }
  }
  return { width: ROLE_NODE_WIDTH, height: ROLE_NODE_HEIGHT }
}

export type RoleLayoutNodeKind =
  | 'actor'
  | 'role'
  | 'perception'
  | 'action'
  | 'goal'

export interface RoleLayoutNode {
  id: string
  kind: RoleLayoutNodeKind
}

export interface RoleLayoutEdge {
  source: string
  target: string
}

function fallbackLayout(
  nodes: RoleLayoutNode[]
): Map<string, { x: number; y: number }> {
  const columns = new Map<number, RoleLayoutNode[]>()
  for (const node of nodes) {
    const column =
      node.kind === 'actor'
        ? 0
        : node.kind === 'perception' || node.kind === 'action'
          ? 1
          : node.kind === 'role'
            ? 2
            : 3
    const items = columns.get(column) ?? []
    items.push(node)
    columns.set(column, items)
  }

  const positions = new Map<string, { x: number; y: number }>()
  for (const [column, items] of columns) {
    let y = 0
    for (const node of items) {
      positions.set(node.id, { x: column * 340, y })
      y += roleDimensions(node.kind).height + 40
    }
  }
  return positions
}

/**
 * Lays out the role association graph left-to-right with ELK, falling back to
 * fixed columns when ELK cannot produce a complete result.
 */
export async function layoutRoleGraph(
  nodes: RoleLayoutNode[],
  edges: RoleLayoutEdge[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  if (nodes.length === 0) return new Map()

  const positions = await layoutElk(
    nodes.map((node) => ({
      id: node.id,
      ...roleDimensions(node.kind)
    })),
    edges,
    { direction: 'RIGHT', ...layoutSpacing(mode) }
  )

  return positions.size === nodes.length ? positions : fallbackLayout(nodes)
}
