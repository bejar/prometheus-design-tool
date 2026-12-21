import { describe, expect, it } from 'vitest'
import type { Goal } from '@prometheus/core'
import { canSetGoalParent, goalDescendants } from './goalGraph'

function goal(id: string, parentId: string | null = null): Goal {
  return {
    id,
    name: id,
    description: '',
    parentId,
    type: 'achieve',
    priority: 'medium'
  }
}

// G-1 -> G-2 -> G-3 -> G-4
const goals = [goal('G-1'), goal('G-2', 'G-1'), goal('G-3', 'G-2'), goal('G-4', 'G-3')]

describe('goalDescendants', () => {
  it('includes the goal itself and every descendant', () => {
    expect([...goalDescendants(goals, 'G-2')].sort()).toEqual(['G-2', 'G-3', 'G-4'])
  })

  it('returns only the goal for a leaf', () => {
    expect([...goalDescendants(goals, 'G-4')]).toEqual(['G-4'])
  })
})

describe('canSetGoalParent', () => {
  it('rejects making a goal its own parent', () => {
    expect(canSetGoalParent(goals, 'G-2', 'G-2')).toBe(false)
  })

  it('rejects a direct child becoming the parent', () => {
    expect(canSetGoalParent(goals, 'G-2', 'G-3')).toBe(false)
  })

  it('rejects a deep descendant becoming the parent', () => {
    expect(canSetGoalParent(goals, 'G-1', 'G-4')).toBe(false)
  })

  it('allows a valid re-parent', () => {
    expect(canSetGoalParent(goals, 'G-4', 'G-1')).toBe(true)
  })

  it('allows moving a goal under an unrelated goal', () => {
    expect(canSetGoalParent([goal('A'), goal('B')], 'B', 'A')).toBe(true)
  })
})
