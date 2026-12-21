import { layoutElk, layoutSpacing, type LayoutMode } from './elkLayout'

export const PLAN_NODE_WIDTH = 200
export const PLAN_NODE_HEIGHT = 80
export const PLAN_ACTION_SIZE = 160
export const PLAN_EVENT_HEIGHT = 110
export const PLAN_GOAL_SIZE = 160
export const PLAN_DATA_SIZE = 120
export const PLAN_BELIEF_WIDTH = 160
export const PLAN_BELIEF_HEIGHT = 120

export type PlanLayoutNodeKind =
  | 'event'
  | 'plan'
  | 'goal'
  | 'belief'
  | 'data'
  | 'action'
  | 'perception'

export interface PlanLayoutNode {
  id: string
  kind: PlanLayoutNodeKind
}

export interface PlanLayoutEdge {
  source: string
  target: string
}

export function planDimensions(kind: PlanLayoutNodeKind): {
  width: number
  height: number
} {
  if (kind === 'action' || kind === 'perception') {
    return { width: PLAN_ACTION_SIZE, height: PLAN_ACTION_SIZE }
  }
  if (kind === 'event') {
    return { width: PLAN_NODE_WIDTH, height: PLAN_EVENT_HEIGHT }
  }
  if (kind === 'goal') {
    return { width: PLAN_GOAL_SIZE, height: PLAN_GOAL_SIZE }
  }
  if (kind === 'data') {
    return { width: PLAN_DATA_SIZE, height: PLAN_DATA_SIZE }
  }
  if (kind === 'belief') {
    return { width: PLAN_BELIEF_WIDTH, height: PLAN_BELIEF_HEIGHT }
  }
  return { width: PLAN_NODE_WIDTH, height: PLAN_NODE_HEIGHT }
}

function fallbackLayout(
  nodes: PlanLayoutNode[]
): Map<string, { x: number; y: number }> {
  const columns = new Map<number, PlanLayoutNode[]>()
  for (const node of nodes) {
    const column =
      node.kind === 'event' || node.kind === 'perception'
        ? 0
        : node.kind === 'plan'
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
      y += planDimensions(node.kind).height + 40
    }
  }
  return positions
}

export async function layoutPlanGraph(
  nodes: PlanLayoutNode[],
  edges: PlanLayoutEdge[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  if (nodes.length === 0) return new Map()

  const positions = await layoutElk(
    nodes.map((node) => ({
      id: node.id,
      ...planDimensions(node.kind)
    })),
    edges,
    mode === 'hierarchical'
      ? { direction: 'RIGHT', layerSpacing: '90', nodeSpacing: '50' }
      : { direction: 'RIGHT', ...layoutSpacing(mode) }
  )

  return positions.size === nodes.length ? positions : fallbackLayout(nodes)
}
