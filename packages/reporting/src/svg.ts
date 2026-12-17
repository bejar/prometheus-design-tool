import { escapeXml, truncate, wrapText } from './xml'

export type SvgTone =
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

export interface SvgNode {
  id: string
  x: number
  y: number
  title: string
  subtitle?: string
  badge?: string
  tone?: SvgTone
  fill?: string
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
  /** Per-node size; defaults to the renderer's nodeWidth/nodeHeight. */
  width?: number
  height?: number
}

export interface SvgEdge {
  source: string
  target: string
  color?: string
  dashed?: boolean
  label?: string
}

export interface GraphSvgOptions {
  nodeWidth?: number
  nodeHeight?: number
  padding?: number
  idPrefix?: string
}

const TONE_COLORS: Record<SvgTone, string> = {
  agent: '#6366f1',
  external: '#94a3b8',
  data: '#0ea5e9',
  plan: '#8b5cf6',
  event: '#f59e0b',
  goal: '#6366f1',
  belief: '#10b981',
  role: '#db2777',
  perception: '#0ea5e9',
  action: '#f59e0b',
  dataSource: '#0891b2',
  protocol: '#8b5cf6',
  actor: '#7c3aed'
}

const DEFAULT_EDGE_COLOR = '#94a3b8'
const FONT = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif"
const MONO = "'SFMono-Regular', Menlo, Consolas, 'Liberation Mono', monospace"

interface Rect {
  x: number
  y: number
}

type NodeShape = NonNullable<SvgNode['shape']>

const POLYGON_POINTS: Record<
  'pentagon' | 'banner' | 'star' | 'doubleArrow',
  Array<[number, number]>
> = {
  pentagon: [
    [0.5, 0.0125],
    [0.9875, 0.3875],
    [0.8, 0.9875],
    [0.2, 0.9875],
    [0.0125, 0.3875]
  ],
  banner: [
    [0.0125, 0.0125],
    [0.72, 0.0125],
    [0.9875, 0.5],
    [0.72, 0.9875],
    [0.0125, 0.9875]
  ],
  star: Array.from({ length: 24 }, (_, index) => {
    const radius = index % 2 === 0 ? 0.5 : 0.325
    const angle = (Math.PI * index) / 12
    return [0.5 + Math.cos(angle) * radius, 0.5 + Math.sin(angle) * radius]
  }),
  doubleArrow: [
    [0.0125, 0.5],
    [0.23, 0.025],
    [0.23, 0.2125],
    [0.77, 0.2125],
    [0.77, 0.025],
    [0.9875, 0.5],
    [0.77, 0.975],
    [0.77, 0.7875],
    [0.23, 0.7875],
    [0.23, 0.975]
  ]
}

function cross(ax: number, ay: number, bx: number, by: number): number {
  return ax * by - ay * bx
}

function polygonAnchor(
  center: { x: number; y: number },
  target: { x: number; y: number },
  points: Array<[number, number]>,
  width: number,
  height: number
): { x: number; y: number } {
  const dx = target.x - center.x
  const dy = target.y - center.y
  let best: { x: number; y: number; t: number } | null = null

  for (let index = 0; index < points.length; index += 1) {
    const first = points[index]
    const second = points[(index + 1) % points.length]
    if (!first || !second) continue

    const x1 = first[0] * width
    const y1 = first[1] * height
    const x2 = second[0] * width
    const y2 = second[1] * height

    const sx = x2 - x1
    const sy = y2 - y1
    const denominator = cross(dx, dy, sx, sy)
    if (Math.abs(denominator) < 1e-6) continue

    const qx = x1 - center.x
    const qy = y1 - center.y
    const t = cross(qx, qy, sx, sy) / denominator
    const u = cross(qx, qy, dx, dy) / denominator

    if (t >= 0 && u >= 0 && u <= 1 && (!best || t < best.t)) {
      best = { x: center.x + t * dx, y: center.y + t * dy, t }
    }
  }

  return best ? { x: best.x, y: best.y } : center
}

interface Size {
  width: number
  height: number
}

function anchor(
  from: Rect,
  to: Rect,
  fromSize: Size,
  toSize: Size,
  shape: NodeShape = 'card'
): { x: number; y: number } {
  const fromCenter = {
    x: from.x + fromSize.width / 2,
    y: from.y + fromSize.height / 2
  }
  const toCenter = { x: to.x + toSize.width / 2, y: to.y + toSize.height / 2 }
  const dx = toCenter.x - fromCenter.x
  const dy = toCenter.y - fromCenter.y

  if (shape === 'circle') {
    const length = Math.hypot(dx, dy) || 1
    const radius = Math.min(fromSize.width, fromSize.height) / 2
    return {
      x: fromCenter.x + (dx / length) * radius,
      y: fromCenter.y + (dy / length) * radius
    }
  }

  if (
    shape === 'pentagon' ||
    shape === 'banner' ||
    shape === 'star' ||
    shape === 'doubleArrow'
  ) {
    return polygonAnchor(
      fromCenter,
      toCenter,
      POLYGON_POINTS[shape],
      fromSize.width,
      fromSize.height
    )
  }

  if (Math.abs(dx) >= Math.abs(dy)) {
    return {
      x: dx >= 0 ? from.x + fromSize.width : from.x,
      y: fromCenter.y
    }
  }
  return { x: fromCenter.x, y: dy >= 0 ? from.y + fromSize.height : from.y }
}

interface CenteredTextOptions {
  maxChars: number
  maxLines: number
  badgeOffset: number
  titleOffset: number
  subtitleOffset?: number
  subtitleMaxChars?: number
}

function centeredText(
  node: SvgNode,
  cx: number,
  cy: number,
  options: CenteredTextOptions
): string {
  const lines = wrapText(node.title, options.maxChars)
  const visible = lines.slice(0, options.maxLines)
  if (lines.length > options.maxLines && visible.length > 0) {
    const lastIndex = visible.length - 1
    visible[lastIndex] = truncate(`${visible[lastIndex]}…`, options.maxChars + 1)
  }

  const badge = node.badge
    ? `<text x="${cx}" y="${cy + options.badgeOffset}" text-anchor="middle" font-family="${MONO}" font-size="8.5" fill="#98a2b3">${escapeXml(
        truncate(node.badge, 18)
      )}</text>`
    : ''
  const title = visible
    .map(
      (line, index) =>
        `<text x="${cx}" y="${cy + options.titleOffset + index * 13}" text-anchor="middle" font-family="${FONT}" font-size="11.5" font-weight="600" fill="#1b2233">${escapeXml(
          line
        )}</text>`
    )
    .join('')
  const subtitle =
    options.subtitleOffset !== undefined && node.subtitle
      ? `<text x="${cx}" y="${cy + options.subtitleOffset}" text-anchor="middle" font-family="${FONT}" font-size="8.5" fill="#667085">${escapeXml(
          truncate(node.subtitle, options.subtitleMaxChars ?? 26)
        )}</text>`
      : ''

  return `${badge}${title}${subtitle}`
}

function renderCircleNode(node: SvgNode, width: number, height: number): string {
  const color = TONE_COLORS[node.tone ?? 'agent']
  const cx = width / 2
  const cy = height / 2
  const radius = Math.min(width, height) / 2
  const text = centeredText(node, cx, cy, {
    maxChars: 20,
    maxLines: 3,
    badgeOffset: -46,
    titleOffset: -22,
    subtitleOffset: 50,
    subtitleMaxChars: 26
  })

  return `<g transform="translate(${node.x},${node.y})">
  <circle cx="${cx}" cy="${cy}" r="${radius}" fill="${node.fill ?? '#ffffff'}" stroke="${color}" stroke-width="2" />
  ${text}
</g>`
}

function renderSquareNode(node: SvgNode, width: number, height: number): string {
  const color = TONE_COLORS[node.tone ?? 'agent']
  const cx = width / 2
  const cy = height / 2
  const text = centeredText(node, cx, cy, {
    maxChars: 20,
    maxLines: 3,
    badgeOffset: -46,
    titleOffset: -22,
    subtitleOffset: 50,
    subtitleMaxChars: 26
  })

  return `<g transform="translate(${node.x},${node.y})">
  <rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="12" fill="#ffffff" stroke="${color}" stroke-width="2" />
  ${text}
</g>`
}

function renderPolygonNode(
  node: SvgNode,
  width: number,
  height: number,
  shape: 'pentagon' | 'banner' | 'star' | 'doubleArrow'
): string {
  const color = TONE_COLORS[node.tone ?? 'agent']
  const cx = width / 2
  const cy = height / 2
  const points = POLYGON_POINTS[shape]
    .map(([x, y]) => `${x * width},${y * height}`)
    .join(' ')

  const fill =
    shape === 'star'
      ? '#fbcfe8'
      : shape === 'banner'
        ? '#c9f0b8'
        : shape === 'doubleArrow'
          ? '#d8b4fe'
          : '#ffffff'
  const stroke =
    shape === 'star'
      ? '#be185d'
      : shape === 'banner' || shape === 'doubleArrow'
        ? '#1f2937'
        : color

  const text =
    shape === 'pentagon'
      ? centeredText(node, cx, cy, {
          maxChars: 18,
          maxLines: 2,
          badgeOffset: -40,
          titleOffset: -12,
          subtitleOffset: 36,
          subtitleMaxChars: 20
        })
      : shape === 'star'
        ? centeredText(node, cx, cy, {
            maxChars: 16,
            maxLines: 2,
            badgeOffset: -34,
            titleOffset: -8,
            subtitleOffset: 36,
            subtitleMaxChars: 18
          })
        : shape === 'banner'
          ? centeredText(node, width * 0.42, cy, {
              maxChars: 17,
              maxLines: 2,
              badgeOffset: -34,
              titleOffset: -8,
              subtitleOffset: 36,
              subtitleMaxChars: 18
            })
          : centeredText(node, cx, cy, {
              maxChars: 20,
              maxLines: 2,
              badgeOffset: -20,
              titleOffset: -4,
              subtitleOffset: 24,
              subtitleMaxChars: 22
            })

  return `<g transform="translate(${node.x},${node.y})">
  <polygon points="${points}" fill="${fill}" stroke="${stroke}" stroke-width="2" />
  ${text}
</g>`
}

function renderDatabaseNode(
  node: SvgNode,
  width: number,
  height: number
): string {
  const cx = width / 2
  const rx = width * 0.4
  const ry = Math.min(16, height * 0.1)
  const top = height * 0.15
  const bottom = height * 0.85
  const text = centeredText(node, cx, height / 2, {
    maxChars: 18,
    maxLines: 2,
    badgeOffset: -34,
    titleOffset: -6,
    subtitleOffset: 32,
    subtitleMaxChars: 18
  })

  return `<g transform="translate(${node.x},${node.y})">
  <path d="M ${cx - rx} ${top} V ${bottom} A ${rx} ${ry} 0 0 0 ${cx + rx} ${bottom} V ${top}" fill="#cffafe" stroke="#0e7490" stroke-width="2" />
  <ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="#cffafe" stroke="#0e7490" stroke-width="2" />
  ${text}
</g>`
}

function renderEnvelopeNode(
  node: SvgNode,
  width: number,
  height: number
): string {
  const text = centeredText(node, width / 2, height / 2, {
    maxChars: 24,
    maxLines: 2,
    badgeOffset: 8,
    titleOffset: 22,
    subtitleOffset: 48,
    subtitleMaxChars: 28
  })

  return `<g transform="translate(${node.x},${node.y})" data-shape="envelope">
  <rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="6" fill="#ffffff" stroke="#b45309" stroke-width="2" />
  <path d="M 2 ${height * 0.07} L ${width / 2} ${height * 0.49} L ${
    width - 2
  } ${height * 0.07}" fill="none" stroke="#b45309" stroke-width="2" />
  ${text}
</g>`
}

function renderActorNode(node: SvgNode, width: number, height: number): string {
  const cx = width / 2
  const text = centeredText(node, cx, height / 2, {
    maxChars: 20,
    maxLines: 2,
    badgeOffset: 8,
    titleOffset: 22,
    subtitleOffset: 48,
    subtitleMaxChars: 24
  })

  return `<g transform="translate(${node.x},${node.y})" data-shape="actor">
  <rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="10" fill="#ffffff" stroke="#6366f1" stroke-width="2" />
  <circle cx="${cx}" cy="22" r="8" fill="none" stroke="#6366f1" stroke-width="2" />
  <path d="M ${cx} 30 V 50 M ${cx - 14} 38 H ${cx + 14} M ${cx} 50 L ${
    cx - 12
  } 62 M ${cx} 50 L ${cx + 12} 62" fill="none" stroke="#6366f1" stroke-width="2" stroke-linecap="round" />
  ${text}
</g>`
}

function renderStickmanNode(
  node: SvgNode,
  width: number,
  height: number
): string {
  const cx = width / 2
  const text = centeredText(node, cx, height / 2, {
    maxChars: 16,
    maxLines: 1,
    badgeOffset: 40,
    titleOffset: 54
  })

  return `<g transform="translate(${node.x},${node.y})" data-shape="stickman">
  <circle cx="${cx}" cy="30" r="12" fill="none" stroke="#7c3aed" stroke-width="2.5" />
  <path d="M ${cx} 42 V 74 M ${cx - 22} 56 H ${cx + 22} M ${cx} 74 L ${
    cx - 20
  } 102 M ${cx} 74 L ${cx + 20} 102" fill="none" stroke="#7c3aed" stroke-width="2.5" stroke-linecap="round" />
  ${text}
</g>`
}

function renderRoleRectNode(
  node: SvgNode,
  width: number,
  height: number
): string {
  const text = centeredText(node, width / 2, height / 2, {
    maxChars: 20,
    maxLines: 2,
    badgeOffset: -20,
    titleOffset: -4,
    subtitleOffset: 24,
    subtitleMaxChars: 24
  })

  return `<g transform="translate(${node.x},${node.y})" data-shape="role-rect">
  <rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="10" fill="#a5f3fc" stroke="#0e7490" stroke-width="2" />
  ${text}
</g>`
}

function renderNode(node: SvgNode, width: number, height: number): string {
  if (node.shape === 'circle') return renderCircleNode(node, width, height)
  if (node.shape === 'roleRect') return renderRoleRectNode(node, width, height)
  if (node.shape === 'database') return renderDatabaseNode(node, width, height)
  if (node.shape === 'envelope') return renderEnvelopeNode(node, width, height)
  if (node.shape === 'actor') return renderActorNode(node, width, height)
  if (node.shape === 'stickman') return renderStickmanNode(node, width, height)
  if (node.shape === 'square') return renderSquareNode(node, width, height)
  if (
    node.shape === 'pentagon' ||
    node.shape === 'banner' ||
    node.shape === 'star' ||
    node.shape === 'doubleArrow'
  ) {
    return renderPolygonNode(node, width, height, node.shape)
  }

  const color = TONE_COLORS[node.tone ?? 'agent']
  const lines = wrapText(node.title, 26)
  const visible = lines.slice(0, 2)
  if (lines.length > 2 && visible.length === 2) {
    visible[1] = truncate(`${visible[1]}…`, 27)
  }

  const badge = node.badge
    ? `<text x="14" y="15" font-family="${MONO}" font-size="8.5" fill="#98a2b3">${escapeXml(
        truncate(node.badge, 18)
      )}</text>`
    : ''
  const subtitle = node.subtitle
    ? `<text x="14" y="${height - 11}" font-family="${FONT}" font-size="8.5" fill="#667085">${escapeXml(
        truncate(node.subtitle, 34)
      )}</text>`
    : ''
  const title = visible
    .map(
      (line, index) =>
        `<text x="14" y="${30 + index * 13}" font-family="${FONT}" font-size="11.5" font-weight="600" fill="#1b2233">${escapeXml(
          line
        )}</text>`
    )
    .join('')

  return `<g transform="translate(${node.x},${node.y})">
  <rect x="0" y="0" width="${width}" height="${height}" rx="9" fill="#ffffff" stroke="#dfe3ec" />
  <rect x="0" y="0" width="4" height="${height}" rx="2" fill="${color}" />
  ${badge}
  ${title}
  ${subtitle}
</g>`
}

export function renderGraphSvg(
  nodes: SvgNode[],
  edges: SvgEdge[],
  options: GraphSvgOptions = {}
): string {
  if (nodes.length === 0) return ''

  const width = options.nodeWidth ?? 200
  const height = options.nodeHeight ?? 80
  const padding = options.padding ?? 32
  const idPrefix = (options.idPrefix ?? 'graph').replace(/[^a-zA-Z0-9_-]/g, '-')

  const sizeOf = (node: SvgNode): Size => ({
    width: node.width ?? width,
    height: node.height ?? height
  })

  const minX = Math.min(...nodes.map((node) => node.x))
  const minY = Math.min(...nodes.map((node) => node.y))
  const maxX = Math.max(...nodes.map((node) => node.x + sizeOf(node).width))
  const maxY = Math.max(...nodes.map((node) => node.y + sizeOf(node).height))

  const offsetX = padding - minX
  const offsetY = padding - minY
  const canvasWidth = maxX - minX + padding * 2
  const canvasHeight = maxY - minY + padding * 2

  const shifted = nodes.map((node) => ({ ...node, x: node.x + offsetX, y: node.y + offsetY }))
  const byId = new Map(shifted.map((node) => [node.id, node]))

  const colors = [
    ...new Set(edges.map((edge) => edge.color ?? DEFAULT_EDGE_COLOR))
  ]
  const colorIndex = new Map(colors.map((color, index) => [color, index]))

  const markers = colors
    .map(
      (color, index) =>
        `<marker id="${idPrefix}-arrow-${index}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 z" fill="${color}" /></marker>`
    )
    .join('')

  const edgeMarkup = edges
    .map((edge) => {
      const source = byId.get(edge.source)
      const target = byId.get(edge.target)
      if (!source || !target) return ''

      const color = edge.color ?? DEFAULT_EDGE_COLOR
      const sourceSize = sizeOf(source)
      const targetSize = sizeOf(target)
      const from = anchor(source, target, sourceSize, targetSize, source.shape)
      const to = anchor(target, source, targetSize, sourceSize, target.shape)
      const marker = `${idPrefix}-arrow-${colorIndex.get(color) ?? 0}`
      const dash = edge.dashed ? ' stroke-dasharray="4 3"' : ''
      const label = edge.label
        ? `<text x="${(from.x + to.x) / 2}" y="${(from.y + to.y) / 2 - 4}" text-anchor="middle" font-family="${FONT}" font-size="8.5" fill="#667085" stroke="#ffffff" stroke-width="3" paint-order="stroke">${escapeXml(
            truncate(edge.label, 28)
          )}</text>`
        : ''

      return `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="${color}" stroke-width="1.4" marker-end="url(#${marker})"${dash} />${label}`
    })
    .join('\n')

  const nodeMarkup = shifted
    .map((node) => {
      const size = sizeOf(node)
      return renderNode(node, size.width, size.height)
    })
    .join('\n')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasWidth} ${canvasHeight}" width="${canvasWidth}" height="${canvasHeight}" role="img">
  <rect width="${canvasWidth}" height="${canvasHeight}" fill="#ffffff" />
  <defs>${markers}</defs>
  ${edgeMarkup}
  ${nodeMarkup}
</svg>`
}
