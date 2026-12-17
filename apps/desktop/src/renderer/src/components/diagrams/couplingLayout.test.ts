import { describe, expect, it } from 'vitest'
import { layoutCouplingGraph } from './couplingLayout'

function expectFinitePositions(
  positions: Map<string, { x: number; y: number }>
): void {
  for (const position of positions.values()) {
    expect(Number.isFinite(position.x)).toBe(true)
    expect(Number.isFinite(position.y)).toBe(true)
  }
}

describe('layoutCouplingGraph', () => {
  it('lays out roles, data sources and data', async () => {
    const positions = await layoutCouplingGraph(
      [
        { id: 'R-001', kind: 'role' },
        { id: 'DS-001', kind: 'dataSource' },
        { id: 'D-001', kind: 'data' }
      ],
      [
        { source: 'R-001', target: 'DS-001' },
        { source: 'DS-001', target: 'D-001' }
      ]
    )

    expect(positions.size).toBe(3)
    expectFinitePositions(positions)
    expect(positions.get('R-001')?.x).toBeLessThan(positions.get('DS-001')?.x ?? 0)
    expect(positions.get('DS-001')?.x).toBeLessThan(positions.get('D-001')?.x ?? 0)
  })

  it('handles isolated nodes', async () => {
    const positions = await layoutCouplingGraph(
      [
        { id: 'R-001', kind: 'role' },
        { id: 'DS-001', kind: 'dataSource' }
      ],
      []
    )

    expect(positions.size).toBe(2)
    expectFinitePositions(positions)
  })

  it('returns an empty map for an empty graph', async () => {
    expect((await layoutCouplingGraph([], [])).size).toBe(0)
  })
})
