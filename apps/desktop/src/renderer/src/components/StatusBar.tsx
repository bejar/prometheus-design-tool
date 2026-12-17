import { useTranslation } from 'react-i18next'
import { CURRENT_SCHEMA_VERSION, summarizeIssues } from '@prometheus/core'
import { useProjectIssues } from '../hooks/useProjectIssues'
import { useProjectStore } from '../store/projectStore'

export function StatusBar() {
  const { t } = useTranslation()
  const project = useProjectStore((state) => state.project)
  const filePath = useProjectStore((state) => state.filePath)
  const dirty = useProjectStore((state) => state.dirty)
  const issues = useProjectIssues()
  const summary = summarizeIssues(issues)

  const fileLabel =
    filePath ?? t(project ? 'status.unsavedProject' : 'status.noProject')
  const saveLabel = !project
    ? t('status.ready')
    : dirty
      ? t('status.unsavedChanges')
      : t('status.saved')
  const problemLabel =
    issues.length === 0
      ? t('status.noProblems')
      : t('problems.summary', {
          errors: summary.errors,
          warnings: summary.warnings,
          infos: summary.infos
        })

  return (
    <footer className="statusbar">
      <span className="status-file" title={filePath ?? undefined}>
        {fileLabel}
      </span>
      <span className="status-save">{saveLabel}</span>
      <span className="status-spacer" />
      <span>{problemLabel}</span>
      <span>
        {t('status.schema', {
          version: project?.schemaVersion ?? CURRENT_SCHEMA_VERSION
        })}
      </span>
    </footer>
  )
}
