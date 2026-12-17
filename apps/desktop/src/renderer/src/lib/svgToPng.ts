/**
 * Rasterises an SVG string to PNG using the Chromium canvas available in the
 * Electron renderer. The SVG is drawn on a white background at the requested
 * scale.
 */
export async function svgToPng(svg: string, scale = 2): Promise<Uint8Array> {
  const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const root = parsed.documentElement
  const viewBox = root
    .getAttribute('viewBox')
    ?.split(/[\s,]+/)
    .map((value) => Number.parseFloat(value))

  const width =
    Number.parseFloat(root.getAttribute('width') ?? '') || viewBox?.[2] || 800
  const height =
    Number.parseFloat(root.getAttribute('height') ?? '') || viewBox?.[3] || 600

  const image = new Image()
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('Could not rasterise the SVG diagram.'))
    image.src = url
  })

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width * scale))
  canvas.height = Math.max(1, Math.ceil(height * scale))

  const context = canvas.getContext('2d')
  if (!context) throw new Error('The canvas 2D context is not available.')

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png')
  })
  if (!blob) throw new Error('Could not encode the PNG diagram.')

  return new Uint8Array(await blob.arrayBuffer())
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize))
  }
  return btoa(binary)
}
