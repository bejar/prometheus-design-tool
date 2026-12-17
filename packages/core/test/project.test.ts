import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  collectArtifacts,
  createEmptyProject,
  parseProject,
  serializeProject
} from '../src'

const samplePath = fileURLToPath(
  new URL('../../../samples/example-mas.pdproj', import.meta.url)
)

describe('project file format', () => {
  it('parses the example project', () => {
    const result = parseProject(readFileSync(samplePath, 'utf8'))
    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.project.metadata.name).toBe('Smart Library MAS')
    expect(collectArtifacts(result.project).length).toBeGreaterThan(20)
  })

  it('round-trips a project without losing information', () => {
    const original = createEmptyProject('Round trip')
    const result = parseProject(serializeProject(original))
    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.project).toEqual(original)
  })

  it('rejects malformed JSON', () => {
    const result = parseProject('{ not json')
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.issues[0]?.message).toMatch(/not valid JSON/i)
  })

  it('rejects an unsupported schema version', () => {
    const result = parseProject(
      JSON.stringify({ ...createEmptyProject('Old'), schemaVersion: 99 })
    )
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.issues[0]?.message).toMatch(/schema version 99/)
  })

  it('reports the path of invalid artifacts', () => {
    const project = createEmptyProject('Broken')
    const raw = JSON.parse(serializeProject(project)) as {
      specification: { goals: unknown[] }
    }
    raw.specification.goals.push({ id: 'not-an-id', name: '' })

    const result = parseProject(JSON.stringify(raw))
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.issues.some((issue) => issue.path.startsWith('specification.goals.0'))).toBe(
      true
    )
  })
})
