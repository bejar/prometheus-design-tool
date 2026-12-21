import type { Edge, EdgeChange } from '@xyflow/react'

export interface PositionedNode {
  id: string
  position: { x: number; y: number }
}

/** Current positions of the endpoints of deleted edges, for layout persistence. */
export function edgeEndpointPositions(
  edges: Edge[],
  nodes: PositionedNode[]
): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {}
  for (const edge of edges) {
    for (const id of [edge.source, edge.target]) {
      const node = nodes.find((item) => item.id === id)
      if (node) positions[id] = node.position
    }
  }
  return positions
}

/** Applies React Flow edge selection changes and ignores everything else. */
export function applyEdgeSelection(
  selected: ReadonlySet<string>,
  changes: Iterable<EdgeChange>
): Set<string> {
  const next = new Set(selected)
  for (const change of changes) {
    if (change.type !== 'select') continue
    if (change.selected) next.add(change.id)
    else next.delete(change.id)
  }
  return next
}
