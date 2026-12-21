import { describe, expect, it } from 'vitest'
import { layoutGoalGraph } from './goalLayout'

function expectFinitePositions(positions: Map<string, { x: number; y: number }>): void {
  for (const position of positions.values()) {
    expect(Number.isFinite(position.x)).toBe(true)
    expect(Number.isFinite(position.y)).toBe(true)
  }
}

describe('layoutGoalGraph', () => {
  it('positions every node in a hierarchy', async () => {
    const positions = await layoutGoalGraph([
      { id: 'root', parentId: null },
      { id: 'child-a', parentId: 'root' },
      { id: 'child-b', parentId: 'root' },
      { id: 'grandchild', parentId: 'child-a' }
    ])

    expect(positions.size).toBe(4)
    expectFinitePositions(positions)
    expect(positions.get('root')?.y).toBeLessThan(positions.get('child-a')?.y ?? 0)
  })

  it('handles multiple roots and orphan parents', async () => {    const positions = await layoutGoalGraph([
      { id: 'a', parentId: null },
      { id: 'b', parentId: null },
      { id: 'orphan', parentId: 'missing' }
    ])

    expect(positions.size).toBe(3)
    expectFinitePositions(positions)
  })

  it('terminates on cycles', async () => {
    const positions = await layoutGoalGraph([
      { id: 'a', parentId: 'b' },
      { id: 'b', parentId: 'a' }
    ])

    expect(positions.size).toBe(2)
    expectFinitePositions(positions)
  })

  it('returns an empty map for an empty graph', async () => {
    expect((await layoutGoalGraph([])).size).toBe(0)
  })

  it('positions every node in each layout mode', async () => {
    const nodes = [
      { id: 'root', parentId: null },
      { id: 'child-a', parentId: 'root' },
      { id: 'child-b', parentId: 'root' },
      { id: 'grandchild', parentId: 'child-a' }
    ]
    for (const mode of ['hierarchical', 'compact', 'spread'] as const) {
      const positions = await layoutGoalGraph(nodes, mode)
      expect(positions.size).toBe(4)
      expectFinitePositions(positions)
      expect(positions.get('root')?.y).toBeLessThan(positions.get('child-a')?.y ?? 0)
    }
  })
})
