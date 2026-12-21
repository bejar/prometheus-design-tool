import type { Goal } from '@prometheus/core'

/** A goal and all of its descendants, used to block parent cycles. */
export function goalDescendants(goals: Goal[], goalId: string): Set<string> {
  const blocked = new Set<string>([goalId])
  let changed = true
  while (changed) {
    changed = false
    for (const goal of goals) {
      if (goal.parentId && blocked.has(goal.parentId) && !blocked.has(goal.id)) {
        blocked.add(goal.id)
        changed = true
      }
    }
  }
  return blocked
}

/** True when setting `parentId` on `goalId` would not create a hierarchy cycle. */
export function canSetGoalParent(
  goals: Goal[],
  goalId: string,
  parentId: string
): boolean {
  if (goalId === parentId) return false
  return !goalDescendants(goals, goalId).has(parentId)
}
