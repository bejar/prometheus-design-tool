import { layoutElk, layoutSpacing, type LayoutMode } from './elkLayout'

export const COUPLING_NODE_WIDTH = 200
export const COUPLING_NODE_HEIGHT = 80
export const COUPLING_SHAPED_SIZE = 160
export const COUPLING_DATA_SIZE = 120

export type CouplingNodeKind = 'role' | 'dataSource' | 'data'

export function couplingDimensions(kind: CouplingNodeKind): {
  width: number
  height: number
} {
  if (kind === 'dataSource') {
    return { width: COUPLING_SHAPED_SIZE, height: COUPLING_SHAPED_SIZE }
  }
  if (kind === 'data') {
    return { width: COUPLING_DATA_SIZE, height: COUPLING_DATA_SIZE }
  }
  return { width: COUPLING_NODE_WIDTH, height: COUPLING_NODE_HEIGHT }
}

export interface CouplingLayoutNode {
  id: string
  kind: CouplingNodeKind
}

export interface CouplingLayoutEdge {
  source: string
  target: string
}

function fallbackLayout(
  nodes: CouplingLayoutNode[]
): Map<string, { x: number; y: number }> {
  const columns = new Map<number, CouplingLayoutNode[]>()
  for (const node of nodes) {
    const column = node.kind === 'role' ? 0 : node.kind === 'dataSource' ? 1 : 2
    const items = columns.get(column) ?? []
    items.push(node)
    columns.set(column, items)
  }

  const positions = new Map<string, { x: number; y: number }>()
  for (const [column, items] of columns) {
    let y = 0
    for (const node of items) {
      positions.set(node.id, { x: column * 340, y })
      y += couplingDimensions(node.kind).height + 40
    }
  }
  return positions
}

export async function layoutCouplingGraph(
  nodes: CouplingLayoutNode[],
  edges: CouplingLayoutEdge[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  if (nodes.length === 0) return new Map()

  const positions = await layoutElk(
    nodes.map((node) => ({
      id: node.id,
      ...couplingDimensions(node.kind)
    })),
    edges,
    { direction: 'RIGHT', ...layoutSpacing(mode) }
  )

  return positions.size === nodes.length ? positions : fallbackLayout(nodes)
}
