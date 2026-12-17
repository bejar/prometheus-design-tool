import { describe, expect, it } from 'vitest'
import { layoutCircle } from '../src'

const options = { nodeWidth: 200, nodeHeight: 120 }

describe('layoutCircle', () => {
  it('returns no positions for an empty list', () => {
    expect(layoutCircle([], options).size).toBe(0)
  })

  it('places a single node at the top', () => {
    const positions = layoutCircle(['a'], options)
    expect(positions.get('a')).toEqual({ x: 230, y: 0 })
  })

  it('places nodes evenly and deterministically', () => {
    const positions = layoutCircle(['a', 'b', 'c', 'd'], options)
    expect(positions.size).toBe(4)
    expect(positions.get('a')).toEqual({ x: 230, y: 0 })
    expect(positions.get('c')).toEqual({ x: 230, y: 460 })

    for (const position of positions.values()) {
      expect(Number.isFinite(position.x)).toBe(true)
      expect(Number.isFinite(position.y)).toBe(true)
    }
  })
})
