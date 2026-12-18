import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { collectArtifacts, summarizeIssues } from '@prometheus/core'
import { useProjectIssues } from '../hooks/useProjectIssues'
import { useProjectStore } from '../store/projectStore'
import { problemLabel } from '../lib/problemLabel'

export function ProblemsPanel() {
  const { t } = useTranslation()
  const issues = useProjectIssues()
  const project = useProjectStore((state) => state.project)
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const summary = summarizeIssues(issues)
  const artifacts = useMemo(
    () => (project ? collectArtifacts(project) : []),
    [project]
  )

  return (
    <section className="problems-panel" aria-label={t('problems.title')}>
      <header className="problems-header">
        <h2>{t('problems.title')}</h2>
        <span className={`problems-count ${issues.length > 0 ? 'has-issues' : ''}`}>
          {issues.length}
        </span>
        {issues.length > 0 && (
          <span className="problems-summary">
            {t('problems.summary', {
              errors: summary.errors,
              warnings: summary.warnings,
              infos: summary.infos
            })}
          </span>
        )}
      </header>

      {issues.length === 0 ? (
        <p className="problems-empty">{t('problems.none')}</p>
      ) : (
        <ul className="problems-list">
          {issues.map((issue, index) => (
            <li key={`${issue.path}-${index}`} className={`problem problem-${issue.severity}`}>
              <span className="problem-severity">
                {t(`problems.severity.${issue.severity}`)}
              </span>
              <code className="problem-path" title={issue.path}>
                {problemLabel(issue, artifacts, t('problems.project'))}
              </code>
              <span className="problem-message">
                {issue.messageKey
                  ? t(issue.messageKey, issue.params ?? {})
                  : issue.message}
              </span>
              {issue.artifactId && (
                <button
                  type="button"
                  className="problem-link"
                  onClick={() => openArtifact(issue.artifactId as string)}
                >
                  {t('problems.open')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
