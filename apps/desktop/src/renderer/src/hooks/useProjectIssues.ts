import { useMemo } from 'react'
import { validateDesign, type ProjectIssue } from '@prometheus/core'
import { useProjectStore } from '../store/projectStore'

/**
 * Merges file/schema issues kept by the store with the live design
 * validation of the current project.
 */
export function useProjectIssues(): ProjectIssue[] {
  const project = useProjectStore((state) => state.project)
  const storedIssues = useProjectStore((state) => state.issues)

  return useMemo(() => {
    const designIssues = project ? validateDesign(project) : []
    const all = [...storedIssues, ...designIssues]
    const seen = new Set<string>()

    return all.filter((issue) => {
      const key = `${issue.severity}|${issue.path}|${issue.message}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [project, storedIssues])
}
