import { CURRENT_SCHEMA_VERSION, summarizeIssues } from '@prometheus/core'
import { useProjectIssues } from '../hooks/useProjectIssues'
import { useProjectStore } from '../store/projectStore'

export function StatusBar() {
  const project = useProjectStore((state) => state.project)
  const filePath = useProjectStore((state) => state.filePath)
  const dirty = useProjectStore((state) => state.dirty)
  const issues = useProjectIssues()
  const summary = summarizeIssues(issues)

  const fileLabel = filePath ?? (project ? 'Unsaved project' : 'No project open')
  const saveLabel = !project ? 'Ready' : dirty ? 'Unsaved changes' : 'Saved'
  const problemLabel =
    issues.length === 0
      ? 'No problems'
      : `${summary.errors} errors · ${summary.warnings} warnings · ${summary.infos} info`

  return (
    <footer className="statusbar">
      <span className="status-file" title={filePath ?? undefined}>
        {fileLabel}
      </span>
      <span className="status-save">{saveLabel}</span>
      <span className="status-spacer" />
      <span>{problemLabel}</span>
      <span>Schema v{project?.schemaVersion ?? CURRENT_SCHEMA_VERSION}</span>
    </footer>
  )
}
