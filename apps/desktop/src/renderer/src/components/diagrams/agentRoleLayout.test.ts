import { describe, expect, it } from 'vitest'
import { layoutAgentRoleGraph } from './agentRoleLayout'

function expectFinitePositions(
  positions: Map<string, { x: number; y: number }>
): void {
  for (const position of positions.values()) {
    expect(Number.isFinite(position.x)).toBe(true)
    expect(Number.isFinite(position.y)).toBe(true)
  }
}

describe('layoutAgentRoleGraph', () => {
  it('lays out roles and agents left to right', async () => {
    const positions = await layoutAgentRoleGraph(
      [
        { id: 'R-001', kind: 'role' },
        { id: 'AG-001', kind: 'agent' }
      ],
      [{ source: 'R-001', target: 'AG-001' }]
    )

    expect(positions.size).toBe(2)
    expectFinitePositions(positions)
    expect(positions.get('R-001')?.x).toBeLessThan(positions.get('AG-001')?.x ?? 0)
  })

  it('handles isolated nodes', async () => {
    const positions = await layoutAgentRoleGraph(
      [
        { id: 'R-001', kind: 'role' },
        { id: 'AG-001', kind: 'agent' }
      ],
      []
    )

    expect(positions.size).toBe(2)
    expectFinitePositions(positions)
  })

  it('returns an empty map for an empty graph', async () => {
    expect((await layoutAgentRoleGraph([], [])).size).toBe(0)
  })
})
