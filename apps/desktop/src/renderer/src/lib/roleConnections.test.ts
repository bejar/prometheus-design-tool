import { describe, expect, it } from 'vitest'
import { resolveRoleConnection } from './roleConnections'

const endpoint = (kind: 'actor' | 'role' | 'goal' | 'perception' | 'action', id: string) =>
  ({ kind, id }) as const

describe('resolveRoleConnection', () => {
  it('resolves role-goal in both directions', () => {
    const expected = { type: 'roleGoal', roleId: 'R-001', goalId: 'G-001' }
    expect(resolveRoleConnection(endpoint('role', 'R-001'), endpoint('goal', 'G-001'))).toEqual(expected)
    expect(resolveRoleConnection(endpoint('goal', 'G-001'), endpoint('role', 'R-001'))).toEqual(expected)
  })

  it('resolves role-perception and role-action', () => {
    expect(
      resolveRoleConnection(endpoint('perception', 'PER-001'), endpoint('role', 'R-001'))
    ).toEqual({ type: 'rolePerception', roleId: 'R-001', perceptionId: 'PER-001' })
    expect(
      resolveRoleConnection(endpoint('role', 'R-001'), endpoint('action', 'ACT-001'))
    ).toEqual({ type: 'roleAction', roleId: 'R-001', actionId: 'ACT-001' })
  })

  it('resolves actor-perception and actor-action', () => {
    expect(
      resolveRoleConnection(endpoint('actor', 'AR-001'), endpoint('perception', 'PER-001'))
    ).toEqual({ type: 'actorPerception', actorId: 'AR-001', perceptionId: 'PER-001' })
    expect(
      resolveRoleConnection(endpoint('action', 'ACT-001'), endpoint('actor', 'AR-001'))
    ).toEqual({ type: 'actorAction', actorId: 'AR-001', actionId: 'ACT-001' })
  })

  it('rejects unsupported pairs', () => {
    expect(resolveRoleConnection(endpoint('role', 'R-001'), endpoint('actor', 'AR-001'))).toBeNull()
    expect(resolveRoleConnection(endpoint('goal', 'G-001'), endpoint('perception', 'PER-001'))).toBeNull()
  })

  it('rejects connections between the same kind', () => {
    expect(resolveRoleConnection(endpoint('role', 'R-001'), endpoint('role', 'R-002'))).toBeNull()
  })
})
