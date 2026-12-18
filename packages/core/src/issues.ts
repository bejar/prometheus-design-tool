export type IssueSeverity = 'error' | 'warning' | 'info'

export interface IssueLocation {
  /** Artifact the issue belongs to, used for navigation. */
  artifactId?: string
  /** Stable identifier of the rule that produced the issue. */
  ruleId?: string
}

export interface ProjectIssue extends IssueLocation {
  severity: IssueSeverity
  /** Dotted path to the offending value, e.g. specification.goals.0.id */
  path: string
  message: string
  /** Optional translation key for the UI. */
  messageKey?: string
  /** Parameters for messageKey interpolation. */
  params?: Record<string, string | number>
}

export function makeIssue(
  message: string,
  path = '',
  severity: IssueSeverity = 'error',
  location: IssueLocation = {}
): ProjectIssue {
  return { severity, path, message, ...location }
}

/** Schema/parse issue with a translatable frame around the raw validator detail. */
export function schemaIssue(message: string, path = ''): ProjectIssue {
  return {
    ...makeIssue(message, path),
    messageKey: 'errors.invalidField',
    params: { path: path || '(root)', detail: message }
  }
}

export interface ValidationSummary {
  errors: number
  warnings: number
  infos: number
  total: number
}

export function summarizeIssues(issues: ProjectIssue[]): ValidationSummary {
  const summary: ValidationSummary = { errors: 0, warnings: 0, infos: 0, total: issues.length }
  for (const issue of issues) {
    if (issue.severity === 'error') summary.errors += 1
    else if (issue.severity === 'warning') summary.warnings += 1
    else summary.infos += 1
  }
  return summary
}
