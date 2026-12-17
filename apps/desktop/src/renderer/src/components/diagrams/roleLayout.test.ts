import { describe, expect, it } from 'vitest'
import { layoutRoleGraph } from './roleLayout'

function expectFinitePositions(
  positions: Map<string, { x: number; y: number }>
): void {
  for (const position of positions.values()) {
    expect(Number.isFinite(position.x)).toBe(true)
    expect(Number.isFinite(position.y)).toBe(true)
  }
}

describe('layoutRoleGraph', () => {
  it('positions roles and their associated artifacts', async () => {
    const positions = await layoutRoleGraph(
      [
        { id: 'R-001', kind: 'role' },
        { id: 'PER-001', kind: 'perception' },
        { id: 'ACT-001', kind: 'action' },
        { id: 'G-001', kind: 'goal' }
      ],
      [
        { source: 'PER-001', target: 'R-001' },
        { source: 'R-001', target: 'ACT-001' },
        { source: 'R-001', target: 'G-001' }
      ]
    )

    expect(positions.size).toBe(4)
    expectFinitePositions(positions)
    expect(positions.get('PER-001')?.x).toBeLessThan(positions.get('R-001')?.x ?? 0)
  })

  it('handles multiple roles and isolated nodes', async () => {
    const positions = await layoutRoleGraph(
      [
        { id: 'R-001', kind: 'role' },
        { id: 'R-002', kind: 'role' },
        { id: 'G-001', kind: 'goal' }
      ],
      [{ source: 'R-002', target: 'G-001' }]
    )

    expect(positions.size).toBe(3)
    expectFinitePositions(positions)
  })

  it('terminates on cycles', async () => {
    const positions = await layoutRoleGraph(
      [
        { id: 'R-001', kind: 'role' },
        { id: 'R-002', kind: 'role' }
      ],
      [
        { source: 'R-001', target: 'R-002' },
        { source: 'R-002', target: 'R-001' }
      ]
    )

    expect(positions.size).toBe(2)
    expectFinitePositions(positions)
  })

  it('returns an empty map for an empty graph', async () => {
    expect((await layoutRoleGraph([], [])).size).toBe(0)
  })
})
