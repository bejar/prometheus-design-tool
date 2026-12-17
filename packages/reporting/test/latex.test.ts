import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createEmptyProject, parseProject, type Project } from '@prometheus/core'
import { escapeLatex, generateLatexReport } from '../src'

const samplePath = fileURLToPath(
  new URL('../../../samples/example-mas.pdproj', import.meta.url)
)

function sampleProject(): Project {
  const result = parseProject(readFileSync(samplePath, 'utf8'))
  if (!result.success) throw new Error('The sample project should be valid')
  return result.project
}

describe('LaTeX escaping', () => {
  it('escapes every LaTeX special character', () => {
    const escaped = escapeLatex('a & b % c $ d # e _ f { g } h ~ i ^ j \\ k')
    expect(escaped).toContain('\\&')
    expect(escaped).toContain('\\%')
    expect(escaped).toContain('\\$')
    expect(escaped).toContain('\\#')
    expect(escaped).toContain('\\_')
    expect(escaped).toContain('\\{')
    expect(escaped).toContain('\\}')
    expect(escaped).toContain('\\textasciitilde{}')
    expect(escaped).toContain('\\textasciicircum{}')
    expect(escaped).toContain('\\textbackslash{}')
  })
})

describe('LaTeX report generation', () => {
  it('generates a complete pdflatex document with diagram assets', () => {
    const report = generateLatexReport(sampleProject())

    expect(report.tex).toContain('\\documentclass[11pt,a4paper]{article}')
    expect(report.tex).toContain('\\begin{document}')
    expect(report.tex).toContain('\\end{document}')
    expect(report.tex).toContain('\\section{System Specification}')
    expect(report.tex).toContain('\\section{Architectural Design}')
    expect(report.tex).toContain('\\section{Detailed Design}')
    expect(report.tex).toContain('\\section{Traceability Matrix}')
    expect(report.tex).toContain('\\begin{landscape}')
    expect(report.tex).toContain('\\includegraphics')
    expect(report.tex).toContain('diagrams/goal-diagram.png')

    expect(report.diagrams.length).toBeGreaterThanOrEqual(8)
    for (const diagram of report.diagrams) {
      expect(diagram.fileName.endsWith('.png')).toBe(true)
      expect(diagram.svg.startsWith('<svg')).toBe(true)
    }
  })

  it('escapes project metadata in the title page', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      metadata: { ...project.metadata, name: 'A & B <C>' }
    }

    const report = generateLatexReport(modified)
    expect(report.tex).toContain('A \\& B <C>')
  })

  it('generates a valid minimal document for an empty project', () => {
    const report = generateLatexReport(createEmptyProject('Empty MAS'))

    expect(report.tex).toContain('\\begin{document}')
    expect(report.tex).toContain('\\section{System Specification}')
    expect(report.tex).toContain('\\section{Traceability Matrix}')
    expect(report.diagrams).toEqual([])
  })
})
