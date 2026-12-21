import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export interface WindowBounds {
  x?: number
  y?: number
  width: number
  height: number
  maximized: boolean
}

export interface SessionState {
  window: WindowBounds | null
  lastDirectory: string | null
}

export interface DisplayArea {
  x: number
  y: number
  width: number
  height: number
}

export interface DefaultBounds {
  width: number
  height: number
  minWidth: number
  minHeight: number
}

const MIN_VISIBLE = 120

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** Keeps saved bounds only when they are usable on the current display setup. */
export function sanitizeWindowBounds(
  saved: WindowBounds | null | undefined,
  displays: DisplayArea[],
  defaults: DefaultBounds
): WindowBounds {
  const fallback: WindowBounds = {
    width: defaults.width,
    height: defaults.height,
    maximized: false
  }
  if (!saved || !isFiniteNumber(saved.width) || !isFiniteNumber(saved.height)) {
    return fallback
  }

  const width = Math.max(defaults.minWidth, Math.round(saved.width))
  const height = Math.max(defaults.minHeight, Math.round(saved.height))
  const maximized = saved.maximized === true

  if (!isFiniteNumber(saved.x) || !isFiniteNumber(saved.y)) {
    return { width, height, maximized }
  }

  const x = Math.round(saved.x)
  const y = Math.round(saved.y)
  const visible = displays.some((display) => {
    const overlapX =
      Math.min(x + width, display.x + display.width) - Math.max(x, display.x)
    const overlapY =
      Math.min(y + height, display.y + display.height) - Math.max(y, display.y)
    return overlapX >= MIN_VISIBLE && overlapY >= MIN_VISIBLE
  })

  return visible ? { x, y, width, height, maximized } : { width, height, maximized }
}

function parseState(raw: string): SessionState {
  const parsed = JSON.parse(raw) as { window?: unknown; lastDirectory?: unknown }
  const window =
    typeof parsed.window === 'object' && parsed.window !== null
      ? (parsed.window as WindowBounds)
      : null
  return {
    window,
    lastDirectory:
      typeof parsed.lastDirectory === 'string' ? parsed.lastDirectory : null
  }
}

/** Tiny JSON-backed store for window geometry and the last used directory. */
export class SessionStateStore {
  private state: SessionState = { window: null, lastDirectory: null }
  private readonly filePath: string

  constructor(userDataDirectory: string) {
    this.filePath = join(userDataDirectory, 'session-state.json')
  }

  load(): SessionState {
    try {
      this.state = parseState(readFileSync(this.filePath, 'utf8'))
    } catch {
      this.state = { window: null, lastDirectory: null }
    }
    return this.state
  }

  get(): SessionState {
    return this.state
  }

  get lastDirectory(): string | null {
    return this.state.lastDirectory
  }

  setWindow(bounds: WindowBounds): void {
    this.state = { ...this.state, window: bounds }
    this.persist()
  }

  rememberDirectory(filePath: string): void {
    this.rememberDirectoryPath(dirname(filePath))
  }

  rememberDirectoryPath(directory: string): void {
    this.state = { ...this.state, lastDirectory: directory }
    this.persist()
  }

  private persist(): void {
    try {
      mkdirSync(dirname(this.filePath), { recursive: true })
      const tempPath = `${this.filePath}.tmp`
      writeFileSync(tempPath, JSON.stringify(this.state, null, 2), 'utf8')
      renameSync(tempPath, this.filePath)
    } catch {
      // Persistence is best-effort; never fail the app because of it.
    }
  }
}
