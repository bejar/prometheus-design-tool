import { describe, expect, it } from 'vitest'
import { artifactNodeOffset, clampMenuPosition } from './contextMenu'

const viewport = { width: 1000, height: 800 }

describe('clampMenuPosition', () => {
  it('keeps a position that fits', () => {
    expect(clampMenuPosition(100, 120, 260, 140, viewport)).toEqual({ x: 100, y: 120 })
  })

  it('clamps against the right and bottom edges', () => {
    expect(clampMenuPosition(980, 780, 260, 140, viewport)).toEqual({
      x: 732,
      y: 652
    })
  })

  it('clamps negative positions to the margin', () => {
    expect(clampMenuPosition(-20, -10, 260, 140, viewport)).toEqual({ x: 8, y: 8 })
  })

  it('falls back to the margin when the viewport is smaller than the menu', () => {
    expect(
      clampMenuPosition(50, 50, 400, 300, { width: 320, height: 240 })
    ).toEqual({ x: 8, y: 8 })
  })
})

describe('artifactNodeOffset', () => {
  it('uses the half-size of each node shape', () => {
    expect(artifactNodeOffset('agent')).toEqual({ x: 100, y: 60 })
    expect(artifactNodeOffset('role')).toEqual({ x: 100, y: 40 })
    expect(artifactNodeOffset('protocol')).toEqual({ x: 100, y: 40 })
    expect(artifactNodeOffset('goal')).toEqual({ x: 80, y: 80 })
  })
})
