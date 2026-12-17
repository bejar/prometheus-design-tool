export interface TreeLayoutNode {
  id: string
  parentId: string | null
}

export interface TreeLayoutOptions {
  nodeWidth: number
  nodeHeight: number
  horizontalGap: number
  verticalGap: number
}

const DEFAULT_OPTIONS: TreeLayoutOptions = {
  nodeWidth: 200,
  nodeHeight: 90,
  horizontalGap: 40,
  verticalGap: 70
}

/**
 * Simple top-down tree layout. Leaves are placed left to right and each parent
 * is centred over its children. Orphans and cycles are treated as roots, so
 * malformed data can never cause infinite recursion.
 */
export function layoutTree<T extends TreeLayoutNode>(
  nodes: T[],
  options: Partial<TreeLayoutOptions> = {}
): Map<string, { x: number; y: number }> {
  const { nodeWidth, nodeHeight, horizontalGap, verticalGap } = {
    ...DEFAULT_OPTIONS,
    ...options
  }

  const ids = new Set(nodes.map((node) => node.id))
  const children = new Map<string, T[]>()
  const roots: T[] = []

  for (const node of nodes) {
    if (node.parentId && ids.has(node.parentId)) {
      const list = children.get(node.parentId) ?? []
      list.push(node)
      children.set(node.parentId, list)
    } else {
      roots.push(node)
    }
  }

  const positions = new Map<string, { x: number; y: number }>()
  const visited = new Set<string>()
  let nextLeaf = 0

  const place = (node: T, depth: number): number => {
    if (visited.has(node.id)) return nextLeaf
    visited.add(node.id)

    const kids = children.get(node.id) ?? []
    let x: number
    if (kids.length === 0) {
      x = nextLeaf
      nextLeaf += nodeWidth + horizontalGap
    } else {
      const childXs = kids.map((kid) => place(kid, depth + 1))
      x = (Math.min(...childXs) + Math.max(...childXs)) / 2
    }

    positions.set(node.id, { x, y: depth * (nodeHeight + verticalGap) })
    return x
  }

  roots.forEach((root) => place(root, 0))
  for (const node of nodes) {
    if (!visited.has(node.id)) place(node, 0)
  }

  return positions
}
