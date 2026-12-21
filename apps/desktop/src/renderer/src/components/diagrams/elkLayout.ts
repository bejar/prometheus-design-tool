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

export type LayoutMode = 'hierarchical' | 'compact' | 'spread'

export function layoutSpacing(mode: LayoutMode): {
  nodeSpacing: string
  layerSpacing: string
} {
  if (mode === 'compact') return { nodeSpacing: '24', layerSpacing: '50' }
  if (mode === 'spread') return { nodeSpacing: '60', layerSpacing: '110' }
  return { nodeSpacing: '40', layerSpacing: '70' }
}

export interface ElkLayoutOptions {
  direction?: 'DOWN' | 'RIGHT'
  nodeSpacing?: string
  layerSpacing?: string
  algorithm?: 'layered' | 'mrtree'
  /** Extra ELK options, applied last so they can override the defaults. */
  layoutOptions?: Record<string, string>
}

function buildLayoutOptions(options: ElkLayoutOptions): Record<string, string> {
  const algorithm = options.algorithm ?? 'layered'
  const nodeSpacing = options.nodeSpacing ?? '40'
  const result: Record<string, string> = {
    'elk.algorithm': algorithm,
    'elk.direction': options.direction ?? 'DOWN',
    'elk.spacing.nodeNode': nodeSpacing
  }

  if (algorithm === 'mrtree') {
    Object.assign(result, {
      'elk.mrtree.spacing.nodeNode': nodeSpacing,
      'elk.mrtree.searchOrder': 'DFS'
    })
  } else {
    Object.assign(result, {
      'elk.layered.spacing.nodeNodeBetweenLayers': options.layerSpacing ?? '70',
      'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
      'elk.layered.crossingMinimization.greedySwitch.type': 'TWO_SIDED',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
      'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
      'elk.layered.cycleBreaking.strategy': 'GREEDY',
      'elk.spacing.edgeNode': '20',
      'elk.spacing.edgeEdge': '15',
      'elk.layered.spacing.edgeNodeBetweenLayers': '30',
      'elk.layered.spacing.edgeEdgeBetweenLayers': '20',
      'elk.edgeRouting': 'ORTHOGONAL'
    })
  }

  return { ...result, ...options.layoutOptions }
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
    layoutOptions: buildLayoutOptions(options),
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
