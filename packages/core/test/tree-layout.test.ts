import { describe, expect, it } from 'vitest'
import { layoutTree } from '../src'

const options = {
  nodeWidth: 200,
  nodeHeight: 100,
  horizontalGap: 40,
  verticalGap: 60
}

describe('layoutTree', () => {
  it('places sibling roots side by side', () => {
    const positions = layoutTree(
      [
        { id: 'a', parentId: null },
        { id: 'b', parentId: null }
      ],
      options
    )

    expect(positions.get('a')).toEqual({ x: 0, y: 0 })
    expect(positions.get('b')).toEqual({ x: 240, y: 0 })
  })

  it('centres a parent over its children', () => {
    const positions = layoutTree(
      [
        { id: 'p', parentId: null },
        { id: 'c1', parentId: 'p' },
        { id: 'c2', parentId: 'p' }
      ],
      options
    )

    expect(positions.get('c1')?.x).toBe(0)
    expect(positions.get('c2')?.x).toBe(240)
    expect(positions.get('p')?.x).toBe(120)
    expect(positions.get('p')?.y).toBe(0)
    expect(positions.get('c1')?.y).toBe(160)
  })

  it('treats a missing parent as a root', () => {
    const positions = layoutTree([{ id: 'child', parentId: 'missing' }], options)
    expect(positions.get('child')).toEqual({ x: 0, y: 0 })
  })

  it('does not recurse forever on cycles', () => {
    const positions = layoutTree(
      [
        { id: 'a', parentId: 'b' },
        { id: 'b', parentId: 'a' }
      ],
      options
    )

    expect(positions.size).toBe(2)
  })
})
