import { describe, expect, it } from 'vitest'
import { layoutPlanGraph } from './planLayout'

function expectFinitePositions(
  positions: Map<string, { x: number; y: number }>
): void {
  for (const position of positions.values()) {
    expect(Number.isFinite(position.x)).toBe(true)
    expect(Number.isFinite(position.y)).toBe(true)
  }
}

describe('layoutPlanGraph', () => {
  it('lays out events, plans and related nodes', async () => {
    const positions = await layoutPlanGraph(
      [
        { id: 'E-001', kind: 'event' },
        { id: 'PL-001', kind: 'plan' },
        { id: 'G-001', kind: 'goal' },
        { id: 'B-001', kind: 'belief' },
        { id: 'D-001', kind: 'data' },
        { id: 'ACT-001', kind: 'action' }
      ],
      [
        { source: 'E-001', target: 'PL-001' },
        { source: 'PL-001', target: 'G-001' },
        { source: 'PL-001', target: 'B-001' },
        { source: 'PL-001', target: 'D-001' },
        { source: 'PL-001', target: 'ACT-001' }
      ]
    )

    expect(positions.size).toBe(6)
    expectFinitePositions(positions)
  })

  it('handles isolated nodes', async () => {
    const positions = await layoutPlanGraph(
      [
        { id: 'PL-001', kind: 'plan' },
        { id: 'E-001', kind: 'event' }
      ],
      []
    )

    expect(positions.size).toBe(2)
    expectFinitePositions(positions)
  })

  it('returns an empty map for an empty graph', async () => {
    expect((await layoutPlanGraph([], [])).size).toBe(0)
  })
})
