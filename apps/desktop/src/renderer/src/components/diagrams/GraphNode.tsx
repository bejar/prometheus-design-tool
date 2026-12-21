import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'

export const GRAPH_NODE_WIDTH = 200
export const GRAPH_NODE_HEIGHT = 80

export type GraphTone =
  | 'agent'
  | 'external'
  | 'data'
  | 'plan'
  | 'event'
  | 'goal'
  | 'belief'
  | 'role'
  | 'perception'
  | 'action'
  | 'dataSource'
  | 'protocol'
  | 'actor'

export interface GraphNodeData extends Record<string, unknown> {
  title: string
  subtitle?: string
  badge?: string
  tone?: GraphTone
  accent?: string
  tooltip?: string
  meta?: string[]
  shape?:
    | 'card'
    | 'circle'
    | 'square'
    | 'pentagon'
    | 'banner'
    | 'star'
    | 'doubleArrow'
    | 'database'
    | 'envelope'
    | 'actor'
    | 'stickman'
    | 'roleRect'
    | 'cube'
    | 'book'
}

export type GraphFlowNode = Node<GraphNodeData, 'graph'>

export type GraphSide = 'top' | 'right' | 'bottom' | 'left'

const SIDES: GraphSide[] = ['top', 'right', 'bottom', 'left']

const POSITIONS: Record<GraphSide, Position> = {
  top: Position.Top,
  right: Position.Right,
  bottom: Position.Bottom,
  left: Position.Left
}

const OPPOSITE: Record<GraphSide, GraphSide> = {
  top: 'bottom',
  right: 'left',
  bottom: 'top',
  left: 'right'
}

export interface GraphNodeSize {
  width: number
  height: number
}

const DEFAULT_NODE_SIZE: GraphNodeSize = {
  width: GRAPH_NODE_WIDTH,
  height: GRAPH_NODE_HEIGHT
}

export function handlesFor(
  source: { x: number; y: number },
  target: { x: number; y: number },
  sourceSize: GraphNodeSize = DEFAULT_NODE_SIZE,
  targetSize: GraphNodeSize = DEFAULT_NODE_SIZE
): { sourceHandle: string; targetHandle: string } {
  const sourceCenter = {
    x: source.x + sourceSize.width / 2,
    y: source.y + sourceSize.height / 2
  }
  const targetCenter = {
    x: target.x + targetSize.width / 2,
    y: target.y + targetSize.height / 2
  }

  const dx = targetCenter.x - sourceCenter.x
  const dy = targetCenter.y - sourceCenter.y
  const side: GraphSide =
    Math.abs(dx) >= Math.abs(dy)
      ? dx >= 0
        ? 'right'
        : 'left'
      : dy >= 0
        ? 'bottom'
        : 'top'

  return {
    sourceHandle: `s-${side}`,
    targetHandle: `t-${OPPOSITE[side]}`
  }
}

const PENTAGON_POINTS = '80,2 158,62 128,158 32,158 2,62'
const BANNER_POINTS = '2,2 115,2 158,80 115,158 2,158'
const STAR_POINTS = Array.from({ length: 24 }, (_, index) => {
  const radius = index % 2 === 0 ? 80 : 52
  const angle = (Math.PI * index) / 12
  return `${(80 + Math.cos(angle) * radius).toFixed(2)},${(
    80 +
    Math.sin(angle) * radius
  ).toFixed(2)}`
}).join(' ')
const DOUBLE_ARROW_POINTS =
  '2,40 46,2 46,17 154,17 154,2 198,40 154,78 154,63 46,63 46,78'

export function GraphNode({ data, selected }: NodeProps<GraphFlowNode>) {
  const tone = data.tone ?? 'agent'
  const shape = data.shape ?? 'card'

  const handleStyle = (side: GraphSide): { left?: string } | undefined => {
    if (shape !== 'pentagon') return undefined
    if (side === 'left') return { left: '5%' }
    if (side === 'right') return { left: '95%' }
    return undefined
  }

  const outline =
    shape === 'doubleArrow'
      ? { width: 200, height: 80, points: DOUBLE_ARROW_POINTS }
      : shape === 'pentagon'
        ? { width: 160, height: 160, points: PENTAGON_POINTS }
        : shape === 'banner'
          ? { width: 160, height: 160, points: BANNER_POINTS }
          : shape === 'star'
            ? { width: 160, height: 160, points: STAR_POINTS }
            : null

  return (
    <div
      className={`graph-node graph-node-${tone} ${
        shape !== 'card' ? `graph-node-${shape}` : ''
      } ${selected ? 'is-selected' : ''}`}
      title={data.tooltip ?? `${data.title}${data.subtitle ? ` · ${data.subtitle}` : ''}`}
      style={
        data.accent
          ? { borderLeftColor: data.accent, background: `${data.accent}1a` }
          : undefined
      }
    >
      {shape === 'database' ? (
        <svg
          className="graph-node-outline"
          viewBox="0 0 160 160"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M 16 24 V 136 A 64 16 0 0 0 144 136 V 24" />
          <ellipse cx="80" cy="24" rx="64" ry="16" />
        </svg>
      ) : shape === 'envelope' ? (
        <svg
          className="graph-node-outline"
          viewBox="0 0 200 110"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="196" height="106" rx="6" />
          <path d="M 2 8 L 100 54 L 198 8" />
        </svg>
      ) : shape === 'actor' ? (
        <svg
          className="graph-node-outline"
          viewBox="0 0 200 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="196" height="116" rx="10" />
          <circle cx="100" cy="30" r="10" />
          <path d="M 100 40 V 64 M 82 52 H 118 M 100 64 L 84 82 M 100 64 L 116 82" />
        </svg>
      ) : shape === 'stickman' ? (
        <svg
          className="graph-node-outline"
          viewBox="0 0 160 160"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <circle cx="80" cy="30" r="12" />
          <path d="M 80 42 V 74 M 58 56 H 102 M 80 74 L 60 102 M 80 74 L 100 102" />
        </svg>
      ) : shape === 'cube' ? (
        <svg
          className="graph-node-outline"
          viewBox="0 0 120 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon className="cube-top" points="60,6 114,33 60,60 6,33" />
          <polygon className="cube-left" points="6,33 60,60 60,114 6,87" />
          <polygon className="cube-right" points="114,33 60,60 60,114 114,87" />
        </svg>
      ) : shape === 'book' ? (
        <svg
          className="graph-node-outline"
          viewBox="0 0 160 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path className="book-left" d="M 8 22 Q 44 10 80 30 L 80 108 Q 44 88 8 100 Z" />
          <path className="book-right" d="M 152 22 Q 116 10 80 30 L 80 108 Q 116 88 152 100 Z" />
          <path className="book-spine" d="M 80 30 L 80 108" />
        </svg>
      ) : (
        outline && (
          <svg
            className="graph-node-outline"
            viewBox={`0 0 ${outline.width} ${outline.height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polygon points={outline.points} />
          </svg>
        )
      )}
      {SIDES.map((side) => (
        <Handle
          key={`target-${side}`}
          id={`t-${side}`}
          type="target"
          position={POSITIONS[side]}
          className="diagram-handle"
          isConnectableStart={false}
          style={handleStyle(side)}
        />
      ))}
      {SIDES.map((side) => (
        <Handle
          key={`source-${side}`}
          id={`s-${side}`}
          type="source"
          position={POSITIONS[side]}
          className="diagram-handle"
          isConnectableEnd={false}
          style={handleStyle(side)}
        />
      ))}

      <div className="graph-node-top">
        <span className="graph-node-title">{data.title}</span>
        {data.badge && (
          <span
            className="graph-node-badge"
            style={data.accent ? { color: data.accent } : undefined}
          >
            {data.badge}
          </span>
        )}
      </div>
      {data.subtitle && <span className="graph-node-subtitle">{data.subtitle}</span>}
      {data.meta && data.meta.length > 0 && (
        <div className="graph-node-meta">
          {data.meta.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      )}
    </div>
  )
}
