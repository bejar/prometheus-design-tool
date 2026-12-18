import type { AgentDescriptor, Protocol } from '@prometheus/core'
import { useTranslation } from 'react-i18next'
import { protocolSequenceSvg } from '@prometheus/reporting'

export function ProtocolSequenceDiagram({
  protocol,
  agents
}: {
  protocol: Protocol
  agents: AgentDescriptor[]
}) {
  const { t } = useTranslation()
  const svg = protocolSequenceSvg(protocol, agents)
  if (!svg) {
    return (
      <p className="hint">
        {t('diagrams.protocolSequenceHint')}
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
