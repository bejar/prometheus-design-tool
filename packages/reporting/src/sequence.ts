import type { AgentDescriptor, Protocol } from '@prometheus/core'
import { translate, type Locale } from '@prometheus/i18n'
import { escapeXml, truncate } from './xml'

const COLUMN_WIDTH = 220
const LEFT_PADDING = 40
const HEADER_HEIGHT = 76
const ROW_HEIGHT = 64
const BOTTOM_PADDING = 40

const FONT = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif"
const MONO = "'SFMono-Regular', Menlo, Consolas, 'Liberation Mono', monospace"

export function protocolSequenceSvg(
  protocol: Protocol,
  agents: AgentDescriptor[],
  locale: Locale = 'en'
): string {
  const participants: string[] = []
  const addParticipant = (agentId: string | null): void => {
    const key = agentId ?? 'unassigned'
    if (!participants.includes(key)) participants.push(key)
  }

  protocol.agentIds.forEach((agentId) => addParticipant(agentId))
  for (const message of protocol.messages) {
    addParticipant(message.senderAgentId)
    addParticipant(message.receiverAgentId)
  }

  if (participants.length === 0) return ''

  const nameOf = (key: string): string => {
    if (key === 'unassigned') return translate(locale, 'diagrams.unassigned')
    return agents.find((agent) => agent.id === key)?.name ?? key
  }

  const xOf = (key: string): number => {
    const index = participants.indexOf(key)
    return LEFT_PADDING + index * COLUMN_WIDTH + COLUMN_WIDTH / 2
  }

  const messages = [...protocol.messages].sort((a, b) => a.order - b.order)
  const width = Math.max(520, LEFT_PADDING * 2 + participants.length * COLUMN_WIDTH)
  const height = HEADER_HEIGHT + messages.length * ROW_HEIGHT + BOTTOM_PADDING
  const markerId = `seq-arrow-${protocol.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`

  const lifelines = participants
    .map((participant) => {
      const x = xOf(participant)
      const boxWidth = COLUMN_WIDTH - 28
      return `<g>
  <rect x="${x - boxWidth / 2}" y="14" width="${boxWidth}" height="44" rx="8" fill="#eef2ff" stroke="#c7d2fe" />
  <text x="${x}" y="33" text-anchor="middle" font-family="${FONT}" font-size="11.5" font-weight="700" fill="#3730a3">${escapeXml(
        truncate(nameOf(participant), 22)
      )}</text>
  <text x="${x}" y="47" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="#6366f1">${escapeXml(
        participant === 'unassigned' ? translate(locale, 'diagrams.noAgent') : participant
      )}</text>
  <line x1="${x}" y1="58" x2="${x}" y2="${height - 20}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="4 4" />
</g>`
    })
    .join('\n')

  const messageMarkup = messages
    .map((message, index) => {
      const senderKey = message.senderAgentId ?? 'unassigned'
      const receiverKey = message.receiverAgentId ?? 'unassigned'
      const senderX = xOf(senderKey)
      const receiverX = xOf(receiverKey)
      const y = HEADER_HEIGHT + index * ROW_HEIGHT
      const middle = (senderX + receiverX) / 2
      const isSelf = senderX === receiverX

      const line = isSelf
        ? `<path d="M ${senderX} ${y} C ${senderX + 46} ${y - 16}, ${senderX + 46} ${
            y + 16
          }, ${senderX} ${y + 10}" stroke="#475467" stroke-width="1.3" fill="none" marker-end="url(#${markerId})" />`
        : `<line x1="${senderX}" y1="${y}" x2="${receiverX}" y2="${y}" stroke="#475467" stroke-width="1.3" marker-end="url(#${markerId})" />`

      const content = message.content
        ? `<text x="${isSelf ? senderX + 54 : middle}" y="${y + 15}" text-anchor="${
            isSelf ? 'start' : 'middle'
          }" font-family="${FONT}" font-size="9.5" fill="#667085">${escapeXml(
            truncate(message.content, 48)
          )}</text>`
        : ''

      const data =
        message.dataIds.length > 0
          ? `<text x="${isSelf ? senderX + 54 : middle}" y="${y + 29}" text-anchor="${
              isSelf ? 'start' : 'middle'
            }" font-family="${MONO}" font-size="9" fill="#0369a1">${escapeXml(
              message.dataIds.join(', ')
            )}</text>`
          : ''

      return `<g>
  <text x="${middle}" y="${y - 14}" text-anchor="middle" font-family="${FONT}" font-size="10.5" font-weight="600" fill="#344054">${escapeXml(
        `${message.order}. ${truncate(`${message.id} ${message.name}`, 34)}`
      )}</text>
  ${line}
  ${content}
  ${data}
</g>`
    })
    .join('\n')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">
  <title>${escapeXml(`Message sequence for ${protocol.name}`)}</title>
  <defs>
    <marker id="${markerId}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0,0 L8,4 L0,8 z" fill="#475467" />
    </marker>
  </defs>
  ${lifelines}
  ${messageMarkup}
</svg>`
}
