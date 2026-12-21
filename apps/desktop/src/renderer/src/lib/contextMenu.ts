import type { ConnectableKind } from './artifactConnections'

export interface MenuPosition {
  x: number
  y: number
}

/** Half-size offset so a created node is centred on the cursor. */
export function artifactNodeOffset(kind: ConnectableKind): MenuPosition {
  if (kind === 'agent') return { x: 100, y: 60 }
  if (kind === 'role' || kind === 'protocol') return { x: 100, y: 40 }
  return { x: 80, y: 80 }
}

/** Keeps a fixed-position menu fully inside the viewport. */
export function clampMenuPosition(
  x: number,
  y: number,
  menuWidth: number,
  menuHeight: number,
  viewport: { width: number; height: number },
  margin = 8
): MenuPosition {
  return {
    x: Math.max(margin, Math.min(x, viewport.width - menuWidth - margin)),
    y: Math.max(margin, Math.min(y, viewport.height - menuHeight - margin))
  }
}
