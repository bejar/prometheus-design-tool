import { describe, expect, it } from 'vitest'
import { layoutSystemOverviewGraph } from './systemOverviewLayout'

function expectFinitePositions(
  positions: Map<string, { x: number; y: number }>
): void {
  for (const position of positions.values()) {
    expect(Number.isFinite(position.x)).toBe(true)
    expect(Number.isFinite(position.y)).toBe(true)
  }
}

describe('layoutSystemOverviewGraph', () => {
  it('lays out the complete system graph', async () => {
    const positions = await layoutSystemOverviewGraph(
      [
        { id: 'PER-001', kind: 'perception' },
        { id: 'AG-001', kind: 'agent' },
        { id: 'P-001', kind: 'protocol' },
        { id: 'DS-001', kind: 'dataSource' }
      ],
      [
        { source: 'PER-001', target: 'AG-001' },
        { source: 'AG-001', target: 'P-001' },
        { source: 'AG-001', target: 'DS-001' }
      ]
    )

    expect(positions.size).toBe(4)
    expectFinitePositions(positions)
  })

  it('handles isolated nodes', async () => {
    const positions = await layoutSystemOverviewGraph(
      [
        { id: 'AG-001', kind: 'agent' },
        { id: 'ACT-001', kind: 'action' }
      ],
      []
    )

    expect(positions.size).toBe(2)
    expectFinitePositions(positions)
  })

  it('returns an empty map for an empty graph', async () => {
    expect((await layoutSystemOverviewGraph([], [])).size).toBe(0)
  })
})
