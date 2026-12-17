export interface SelectableNode {
  id: string
  position: { x: number; y: number }
  selected?: boolean
}

export function selectedPositions(
  nodes: SelectableNode[]
): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {}
  for (const node of nodes) {
    if (node.selected) positions[node.id] = node.position
  }
  return positions
}

export interface SelectionModifiers {
  shiftKey: boolean
  metaKey: boolean
  ctrlKey: boolean
}

export function isSelectionGesture(event: SelectionModifiers): boolean {
  return event.shiftKey || event.metaKey || event.ctrlKey
}
