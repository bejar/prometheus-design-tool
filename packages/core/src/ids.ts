export const ID_PATTERN = /^[A-Z]{1,3}-\d{3}$/

export const ID_PREFIXES = {
  goal: 'G',
  scenario: 'UC',
  role: 'R',
  actor: 'AR',
  perception: 'PER',
  action: 'ACT',
  data: 'D',
  agentType: 'AT',
  agent: 'AG',
  dataSource: 'DS',
  protocol: 'P',
  message: 'M',
  capability: 'C',
  belief: 'B',
  event: 'E',
  plan: 'PL',
  planMessage: 'PM'
} as const

export type IdPrefix = keyof typeof ID_PREFIXES

/**
 * Produces the next free identifier for a prefix, e.g. G-003.
 * Existing identifiers may belong to any artifact type; only matching
 * prefixes are considered.
 */
export function makeId(prefix: IdPrefix, existingIds: Iterable<string>): string {
  const shortPrefix = ID_PREFIXES[prefix]
  const matcher = new RegExp(`^${shortPrefix}-(\\d+)$`)
  let highest = 0

  for (const id of existingIds) {
    const match = matcher.exec(id)
    if (!match) continue
    const value = Number.parseInt(match[1] ?? '0', 10)
    if (value > highest) highest = value
  }

  return `${shortPrefix}-${String(highest + 1).padStart(3, '0')}`
}
