import { summarizeIssues } from '@prometheus/core'
import { useProjectIssues } from '../hooks/useProjectIssues'
import { useProjectStore } from '../store/projectStore'

export function ProblemsPanel() {
  const issues = useProjectIssues()
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const summary = summarizeIssues(issues)

  return (
    <section className="problems-panel" aria-label="Problems">
      <header className="problems-header">
        <h2>Problems</h2>
        <span className={`problems-count ${issues.length > 0 ? 'has-issues' : ''}`}>
          {issues.length}
        </span>
        {issues.length > 0 && (
          <span className="problems-summary">
            {summary.errors} errors · {summary.warnings} warnings · {summary.infos} info
          </span>
        )}
      </header>

      {issues.length === 0 ? (
        <p className="problems-empty">No problems detected.</p>
      ) : (
        <ul className="problems-list">
          {issues.map((issue, index) => (
            <li key={`${issue.path}-${index}`} className={`problem problem-${issue.severity}`}>
              <span className="problem-severity">{issue.severity}</span>
              <code className="problem-path">{issue.path || '(project)'}</code>
              <span className="problem-message">{issue.message}</span>
              {issue.artifactId && (
                <button
                  type="button"
                  className="problem-link"
                  onClick={() => openArtifact(issue.artifactId as string)}
                >
                  Open
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
