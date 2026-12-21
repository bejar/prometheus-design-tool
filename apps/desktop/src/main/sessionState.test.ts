import { describe, expect, it } from 'vitest'
import { sanitizeWindowBounds, type DisplayArea } from './sessionState'

const defaults = { width: 1280, height: 820, minWidth: 1024, minHeight: 680 }
const displays: DisplayArea[] = [{ x: 0, y: 0, width: 1920, height: 1080 }]

describe('sanitizeWindowBounds', () => {
  it('returns the defaults when nothing was saved', () => {
    expect(sanitizeWindowBounds(null, displays, defaults)).toEqual({
      width: 1280,
      height: 820,
      maximized: false
    })
  })

  it('keeps bounds that are visible on a display', () => {
    const saved = { x: 100, y: 80, width: 1400, height: 900, maximized: false }
    expect(sanitizeWindowBounds(saved, displays, defaults)).toEqual(saved)
  })

  it('keeps a window positioned on a display to the left', () => {
    const saved = { x: -1500, y: 100, width: 1200, height: 800, maximized: false }
    const multi: DisplayArea[] = [
      { x: -1920, y: 0, width: 1920, height: 1080 },
      ...displays
    ]
    expect(sanitizeWindowBounds(saved, multi, defaults)).toEqual(saved)
  })

  it('drops an off-screen position but keeps the size', () => {
    const saved = { x: 5000, y: 5000, width: 1400, height: 900, maximized: false }
    expect(sanitizeWindowBounds(saved, displays, defaults)).toEqual({
      width: 1400,
      height: 900,
      maximized: false
    })
  })

  it('clamps sizes below the minimum', () => {
    const saved = { x: 10, y: 10, width: 300, height: 200, maximized: false }
    expect(sanitizeWindowBounds(saved, displays, defaults)).toEqual({
      x: 10,
      y: 10,
      width: 1024,
      height: 680,
      maximized: false
    })
  })

  it('preserves the maximized flag', () => {
    const saved = { x: 0, y: 0, width: 1200, height: 800, maximized: true }
    expect(sanitizeWindowBounds(saved, displays, defaults)).toEqual(saved)
  })

  it('centers when only a size was saved', () => {
    const saved = { width: 1200, height: 800, maximized: false }
    expect(sanitizeWindowBounds(saved, displays, defaults)).toEqual({
      width: 1200,
      height: 800,
      maximized: false
    })
  })
})
