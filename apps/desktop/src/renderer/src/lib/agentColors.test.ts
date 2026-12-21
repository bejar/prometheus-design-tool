import { describe, expect, it } from 'vitest'
import { agentColor, capabilityAgentColors } from './agentColors'

const agents = [
  { id: 'AG-001', name: 'Librarian' },
  { id: 'AG-002', name: 'Assistant' }
]

describe('agentColor', () => {
  it('is stable for the same agent ID', () => {
    expect(agentColor('AG-001')).toBe(agentColor('AG-001'))
  })

  it('returns a hex colour', () => {
    expect(agentColor('AG-001')).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('capabilityAgentColors', () => {
  it('returns the capability agents in order with colours', () => {
    const colors = capabilityAgentColors(
      'C-1',
      [{ id: 'C-1', agentIds: ['AG-002', 'AG-001'] }],
      agents
    )
    expect(colors.map((item) => item.id)).toEqual(['AG-002', 'AG-001'])
    expect(colors[0]?.color).toBe(agentColor('AG-002'))
  })

  it('skips unknown agents', () => {
    const colors = capabilityAgentColors(
      'C-1',
      [{ id: 'C-1', agentIds: ['AG-001', 'missing'] }],
      agents
    )
    expect(colors.map((item) => item.id)).toEqual(['AG-001'])
  })

  it('returns nothing without a capability', () => {
    expect(capabilityAgentColors(null, [], agents)).toEqual([])
  })
})
