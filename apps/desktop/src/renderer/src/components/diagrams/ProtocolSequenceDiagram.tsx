import type { AgentDescriptor, Protocol } from '@prometheus/core'
import { protocolSequenceSvg } from '@prometheus/reporting'

export function ProtocolSequenceDiagram({
  protocol,
  agents
}: {
  protocol: Protocol
  agents: AgentDescriptor[]
}) {
  const svg = protocolSequenceSvg(protocol, agents)
  if (!svg) {
    return (
      <p className="hint">
        Add messages or participating agents to draw the protocol sequence.
      </p>
    )
  }

  return (
    <div
      className="sequence-diagram"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
