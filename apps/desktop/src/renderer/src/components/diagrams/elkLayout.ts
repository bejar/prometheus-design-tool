import ELK, { type ElkNode } from 'elkjs/lib/elk.bundled.js'

const elk = new ELK()

export interface ElkLayoutNode {
  id: string
  width: number
  height: number
}

export interface ElkLayoutEdge {
  source: string
  target: string
}

export interface ElkLayoutOptions {
  direction?: 'DOWN' | 'RIGHT'
  nodeSpacing?: string
  layerSpacing?: string
}

/**
 * Runs the ELK layered algorithm over a small graph and returns top-left
 * positions. Returns an empty map when ELK fails, so callers can fall back.
 */
export async function layoutElk(
  nodes: ElkLayoutNode[],
  edges: ElkLayoutEdge[],
  options: ElkLayoutOptions = {}
): Promise<Map<string, { x: number; y: number }>> {
  if (nodes.length === 0) return new Map()

  const ids = new Set(nodes.map((node) => node.id))
  const graph: ElkNode = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': options.direction ?? 'DOWN',
      'elk.layered.spacing.nodeNodeBetweenLayers': options.layerSpacing ?? '70',
      'elk.spacing.nodeNode': options.nodeSpacing ?? '40',
      'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
      'elk.edgeRouting': 'ORTHOGONAL'
    },
    children: nodes.map((node) => ({
      id: node.id,
      width: node.width,
      height: node.height
    })),
    edges: edges
      .filter(
        (edge) =>
          ids.has(edge.source) &&
          ids.has(edge.target) &&
          edge.source !== edge.target
      )
      .map((edge, index) => ({
        id: `edge-${index}-${edge.source}-${edge.target}`,
        sources: [edge.source],
        targets: [edge.target]
      }))
  }

  try {
    const result = await elk.layout(graph)
    const positions = new Map<string, { x: number; y: number }>()
    for (const child of result.children ?? []) {
      if (typeof child.x === 'number' && typeof child.y === 'number') {
        positions.set(child.id, { x: child.x, y: child.y })
      }
    }
    return positions
  } catch {
    return new Map()
  }
}
