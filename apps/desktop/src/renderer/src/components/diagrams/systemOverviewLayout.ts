import { layoutElk, layoutSpacing, type LayoutMode } from './elkLayout'

export const SYSTEM_OVERVIEW_NODE_WIDTH = 200
export const SYSTEM_OVERVIEW_NODE_HEIGHT = 80
export const SYSTEM_OVERVIEW_SHAPED_SIZE = 160
export const SYSTEM_OVERVIEW_AGENT_HEIGHT = 120

export type SystemOverviewNodeKind =
  | 'perception'
  | 'action'
  | 'agent'
  | 'protocol'
  | 'dataSource'

export function systemOverviewDimensions(kind: SystemOverviewNodeKind): {
  width: number
  height: number
} {
  if (kind === 'perception' || kind === 'action' || kind === 'dataSource') {
    return {
      width: SYSTEM_OVERVIEW_SHAPED_SIZE,
      height: SYSTEM_OVERVIEW_SHAPED_SIZE
    }
  }
  if (kind === 'agent') {
    return {
      width: SYSTEM_OVERVIEW_NODE_WIDTH,
      height: SYSTEM_OVERVIEW_AGENT_HEIGHT
    }
  }
  return { width: SYSTEM_OVERVIEW_NODE_WIDTH, height: SYSTEM_OVERVIEW_NODE_HEIGHT }
}

export interface SystemOverviewLayoutNode {
  id: string
  kind: SystemOverviewNodeKind
}

export interface SystemOverviewLayoutEdge {
  source: string
  target: string
}

function fallbackLayout(
  nodes: SystemOverviewLayoutNode[]
): Map<string, { x: number; y: number }> {
  const columns = new Map<number, SystemOverviewLayoutNode[]>()
  for (const node of nodes) {
    const column =
      node.kind === 'perception' || node.kind === 'action'
        ? 0
        : node.kind === 'agent'
          ? 1
          : 2
    const items = columns.get(column) ?? []
    items.push(node)
    columns.set(column, items)
  }

  const positions = new Map<string, { x: number; y: number }>()
  for (const [column, items] of columns) {
    let y = 0
    for (const node of items) {
      positions.set(node.id, { x: column * 340, y })
      y += systemOverviewDimensions(node.kind).height + 40
    }
  }
  return positions
}

export async function layoutSystemOverviewGraph(
  nodes: SystemOverviewLayoutNode[],
  edges: SystemOverviewLayoutEdge[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  if (nodes.length === 0) return new Map()

  const positions = await layoutElk(
    nodes.map((node) => ({
      id: node.id,
      ...systemOverviewDimensions(node.kind)
    })),
    edges,
    { direction: 'RIGHT', ...layoutSpacing(mode) }
  )

  return positions.size === nodes.length ? positions : fallbackLayout(nodes)
}
