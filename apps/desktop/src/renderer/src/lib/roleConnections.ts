export type ConnectorKind = 'actor' | 'role' | 'goal' | 'perception' | 'action'

export interface ConnectorEndpoint {
  kind: ConnectorKind
  id: string
}

export type RoleConnection =
  | { type: 'roleGoal'; roleId: string; goalId: string }
  | { type: 'rolePerception'; roleId: string; perceptionId: string }
  | { type: 'roleAction'; roleId: string; actionId: string }
  | { type: 'actorPerception'; actorId: string; perceptionId: string }
  | { type: 'actorAction'; actorId: string; actionId: string }

function pairMatches(
  source: ConnectorEndpoint,
  target: ConnectorEndpoint,
  first: ConnectorKind,
  second: ConnectorKind
): boolean {
  return (
    (source.kind === first && target.kind === second) ||
    (source.kind === second && target.kind === first)
  )
}

function pick(
  source: ConnectorEndpoint,
  target: ConnectorEndpoint,
  kind: ConnectorKind
): string | null {
  if (source.kind === kind) return source.id
  if (target.kind === kind) return target.id
  return null
}

/** Maps a dragged connector between two nodes to the association it edits. */
export function resolveRoleConnection(
  source: ConnectorEndpoint,
  target: ConnectorEndpoint
): RoleConnection | null {
  if (source.kind === target.kind) return null

  if (pairMatches(source, target, 'role', 'goal')) {
    const roleId = pick(source, target, 'role')
    const goalId = pick(source, target, 'goal')
    return roleId && goalId ? { type: 'roleGoal', roleId, goalId } : null
  }

  if (pairMatches(source, target, 'role', 'perception')) {
    const roleId = pick(source, target, 'role')
    const perceptionId = pick(source, target, 'perception')
    return roleId && perceptionId
      ? { type: 'rolePerception', roleId, perceptionId }
      : null
  }

  if (pairMatches(source, target, 'role', 'action')) {
    const roleId = pick(source, target, 'role')
    const actionId = pick(source, target, 'action')
    return roleId && actionId ? { type: 'roleAction', roleId, actionId } : null
  }

  if (pairMatches(source, target, 'actor', 'perception')) {
    const actorId = pick(source, target, 'actor')
    const perceptionId = pick(source, target, 'perception')
    return actorId && perceptionId
      ? { type: 'actorPerception', actorId, perceptionId }
      : null
  }

  if (pairMatches(source, target, 'actor', 'action')) {
    const actorId = pick(source, target, 'actor')
    const actionId = pick(source, target, 'action')
    return actorId && actionId ? { type: 'actorAction', actorId, actionId } : null
  }

  return null
}
