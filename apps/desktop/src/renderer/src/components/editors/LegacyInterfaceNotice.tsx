import { useTranslation } from 'react-i18next'

export function LegacyInterfaceNotice({
  legacyPercepts,
  legacyActions,
  onClear
}: {
  legacyPercepts: string[]
  legacyActions: string[]
  onClear: () => void
}) {
  const { t } = useTranslation()
  const values = [...legacyPercepts, ...legacyActions]
  if (values.length === 0) return null

  return (
    <div className="legacy-notice">
      <div>
        <strong>{t('migration.legacyInterfaceText')}</strong>
        <p>
          {values.join(', ')}. {t('migration.legacyRelinkHint')}
        </p>
      </div>
      <button type="button" className="button button-outline button-small" onClick={onClear}>
        {t('migration.clearLegacyText')}
      </button>
    </div>
  )
}
