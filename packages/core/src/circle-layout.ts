export interface CircleLayoutOptions {
  nodeWidth: number
  nodeHeight: number
  minRadius?: number
  radiusPerNode?: number
}

/**
 * Places nodes evenly on a circle, starting at the top and returning
 * top-left positions. Node order determines the angle.
 */
export function layoutCircle(
  ids: string[],
  options: CircleLayoutOptions
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()
  const count = ids.length
  if (count === 0) return positions

  const radius = Math.max(
    options.minRadius ?? 230,
    count * (options.radiusPerNode ?? 38)
  )
  const centerX = radius + options.nodeWidth / 2
  const centerY = radius + options.nodeHeight / 2

  ids.forEach((id, index) => {
    const angle = (2 * Math.PI * index) / count - Math.PI / 2
    positions.set(id, {
      x: centerX + radius * Math.cos(angle) - options.nodeWidth / 2,
      y: centerY + radius * Math.sin(angle) - options.nodeHeight / 2
    })
  })

  return positions
}
