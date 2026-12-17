export function LegacyInterfaceNotice({
  legacyPercepts,
  legacyActions,
  onClear
}: {
  legacyPercepts: string[]
  legacyActions: string[]
  onClear: () => void
}) {
  const values = [...legacyPercepts, ...legacyActions]
  if (values.length === 0) return null

  return (
    <div className="legacy-notice">
      <div>
        <strong>Legacy interface text from schema v1</strong>
        <p>
          {values.join(', ')}. Re-link these entries with the perception and action
          pickers below, then clear this text.
        </p>
      </div>
      <button type="button" className="button button-outline button-small" onClick={onClear}>
        Clear legacy text
      </button>
    </div>
  )
}
