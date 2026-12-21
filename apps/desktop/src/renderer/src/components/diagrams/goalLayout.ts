import { layoutTree, type TreeLayoutNode } from '@prometheus/core'
import { layoutElk, layoutSpacing, type LayoutMode } from './elkLayout'

export const GOAL_NODE_WIDTH = 160
export const GOAL_NODE_HEIGHT = 160

function fallbackLayout(nodes: TreeLayoutNode[]): Map<string, { x: number; y: number }> {
  return layoutTree(nodes, {
    nodeWidth: GOAL_NODE_WIDTH,
    nodeHeight: GOAL_NODE_HEIGHT,
    horizontalGap: 50,
    verticalGap: 60
  })
}

/**
 * Computes a crossing-minimized layered layout with ELK. Falls back to the
 * simple tidy-tree layout if ELK fails or returns an incomplete result.
 */
export async function layoutGoalGraph(
  nodes: TreeLayoutNode[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  if (nodes.length === 0) return new Map()

  const ids = new Set(nodes.map((node) => node.id))
  const edges = nodes
    .filter((node) => node.parentId !== null && ids.has(node.parentId))
    .map((node) => ({ source: node.parentId as string, target: node.id }))

  const positions = await layoutElk(
    nodes.map((node) => ({
      id: node.id,
      width: GOAL_NODE_WIDTH,
      height: GOAL_NODE_HEIGHT
    })),
    edges,
    { direction: 'DOWN', algorithm: 'mrtree', ...layoutSpacing(mode) }
  )

  return positions.size === nodes.length ? positions : fallbackLayout(nodes)
}
