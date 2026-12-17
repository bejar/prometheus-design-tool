import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createEmptyProject, parseProject, type Project } from '@prometheus/core'
import {
  REPORT_KINDS,
  acquaintanceDiagramSvg,
  acquaintancePositions,
  agentRoleDiagramSvg,
  agentRolePositions,
  dataCouplingDiagramSvg,
  dataCouplingPositions,
  diagramExports,
  generateReport,
  goalDiagramPositions,
  goalDiagramSvg,
  planDiagramPositions,
  planDiagramSvg,
  protocolSequenceSvg,
  roleDiagramPositions,
  roleDiagramSvg,
  systemOverviewPositions,
  systemOverviewSvg
} from '../src'

const samplePath = fileURLToPath(
  new URL('../../../samples/example-mas.pdproj', import.meta.url)
)

function sampleProject(): Project {
  const result = parseProject(readFileSync(samplePath, 'utf8'))
  if (!result.success) throw new Error('The sample project should be valid')
  return result.project
}

describe('diagram generation', () => {
  it('renders every diagram type for the sample project', () => {
    const project = sampleProject()

    expect(goalDiagramSvg(project)).toContain('G-001')
    expect(goalDiagramSvg(project)).toContain('G-004')
    expect(goalDiagramSvg(project)).toContain('<circle')
    expect(goalDiagramSvg(project)).toContain('fill="#fef3c7"')

    const overview = systemOverviewSvg(project)
    expect(overview).toContain('AG-001')
    expect(overview).toContain('data-shape="actor"')
    expect(overview).toContain('PER-001')
    expect(overview).toContain('ACT-001')
    expect(overview).toContain('P-001')
    expect(overview).toContain('DS-001')
    expect(overview).toContain('Loan desk')
    expect(overview).toContain('fill="#fbcfe8"')
    expect(overview).toContain('fill="#c9f0b8"')
    expect(overview).toContain('fill="#d8b4fe"')
    expect(overview).toContain('fill="#cffafe"')
    expect(overview).toContain('<ellipse')

    const acquaintance = acquaintanceDiagramSvg(project)
    expect(acquaintance).toContain('AG-001')
    expect(acquaintance).toContain('data-shape="actor"')
    expect(acquaintance).toContain('P-001')

    const planDiagram = planDiagramSvg(project)
    expect(planDiagram).toContain('PL-001')
    expect(planDiagram).toContain('E-001')
    expect(planDiagram).toContain('PM-001')
    expect(planDiagram).toContain('ACT-001')
    expect(planDiagram).toContain('fill="#c9f0b8"')
    expect(planDiagram).toContain('PER-001')
    expect(planDiagram).toContain('fill="#fbcfe8"')
    expect(planDiagram).toContain('data-shape="envelope"')

    const roleDiagram = roleDiagramSvg(project)
    expect(roleDiagram).toContain('<circle')
    expect(roleDiagram).toContain('<polygon')
    expect(roleDiagram).toContain('fill="#fbcfe8"')
    expect(roleDiagram).toContain('fill="#c9f0b8"')
    expect(roleDiagram).toContain('fill="#a5f3fc"')
    expect(roleDiagram).toContain('fill="#fef3c7"')
    expect(roleDiagram).not.toContain('80,2 158,80 80,158 2,80')
    expect(roleDiagram).toContain('R-001')
    expect(roleDiagram).toContain('AR-001')
    expect(roleDiagram).toContain('data-shape="stickman"')
    expect(roleDiagram).toContain('G-001')
    expect(roleDiagram).toContain('PER-001')
    expect(roleDiagram).toContain('ACT-001')

    const coupling = dataCouplingDiagramSvg(project)
    expect(coupling).toContain('R-001')
    expect(coupling).toContain('DS-001')
    expect(coupling).toContain('D-001')
    expect(coupling).toContain('fill="#cffafe"')
    expect(coupling).toContain('fill="#a5f3fc"')

    const agentRole = agentRoleDiagramSvg(project)
    expect(agentRole).toContain('R-001')
    expect(agentRole).toContain('AG-001')
    expect(agentRole).toContain('data-shape="actor"')
    expect(agentRole).toContain('fill="#a5f3fc"')

    const protocol = project.architecture.protocols[0]
    expect(protocol).toBeDefined()
    expect(protocolSequenceSvg(protocol!, project.architecture.agents)).toContain('M-001')
  })

  it('exposes all available diagrams for export', () => {
    const exports = diagramExports(sampleProject())
    expect(exports.length).toBeGreaterThanOrEqual(6)
    for (const diagram of exports) {
      expect(diagram.svg.startsWith('<svg')).toBe(true)
      expect(diagram.fileName.endsWith('.svg')).toBe(true)
    }
  })

  it('uses saved goal positions and ignores unknown ones', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      layout: {
        ...project.layout,
        goalDiagram: {
          ...project.layout.goalDiagram,
          'G-001': { x: 999, y: 111 },
          'G-999': { x: 1, y: 2 }
        }
      }
    }

    const positions = goalDiagramPositions(modified)
    expect(positions.get('G-001')).toEqual({ x: 999, y: 111 })
    expect(positions.has('G-999')).toBe(false)
    expect(positions.size).toBe(project.specification.goals.length)
  })

  it('uses saved plan positions and ignores unknown ones', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      layout: {
        ...project.layout,
        planDiagram: {
          'PL-001': { x: 321, y: 123 },
          'X-999': { x: 1, y: 2 }
        }
      }
    }

    const positions = planDiagramPositions(modified)
    expect(positions.get('PL-001')).toEqual({ x: 321, y: 123 })
    expect(positions.has('X-999')).toBe(false)
  })

  it('uses saved system-overview positions and ignores unknown ones', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      layout: {
        ...project.layout,
        systemOverviewDiagram: {
          'AG-001': { x: 444, y: 222 },
          'X-999': { x: 1, y: 2 }
        }
      }
    }

    const positions = systemOverviewPositions(modified)
    expect(positions.get('AG-001')).toEqual({ x: 444, y: 222 })
    expect(positions.has('X-999')).toBe(false)
  })

  it('uses saved acquaintance positions and ignores unknown ones', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      layout: {
        ...project.layout,
        acquaintanceDiagram: {
          'AG-001': { x: 111, y: 222 },
          'X-999': { x: 1, y: 2 }
        }
      }
    }

    const positions = acquaintancePositions(modified)
    expect(positions.get('AG-001')).toEqual({ x: 111, y: 222 })
    expect(positions.has('X-999')).toBe(false)
  })

  it('uses saved agent-role positions and ignores unknown ones', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      layout: {
        ...project.layout,
        agentRoleDiagram: {
          'R-001': { x: 555, y: 333 },
          'X-999': { x: 1, y: 2 }
        }
      }
    }

    const positions = agentRolePositions(modified)
    expect(positions.get('R-001')).toEqual({ x: 555, y: 333 })
    expect(positions.has('X-999')).toBe(false)
  })

  it('uses saved data-coupling positions and ignores unknown ones', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      layout: {
        ...project.layout,
        dataCouplingDiagram: {
          'DS-001': { x: 777, y: 222 },
          'X-999': { x: 1, y: 2 }
        }
      }
    }

    const positions = dataCouplingPositions(modified)
    expect(positions.get('DS-001')).toEqual({ x: 777, y: 222 })
    expect(positions.has('X-999')).toBe(false)
  })

  it('uses saved role positions and ignores unknown ones', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      layout: {
        ...project.layout,
        roleDiagram: {
          'R-001': { x: 999, y: 111 },
          'X-999': { x: 1, y: 2 }
        }
      }
    }

    const positions = roleDiagramPositions(modified)
    expect(positions.get('R-001')).toEqual({ x: 999, y: 111 })
    expect(positions.has('X-999')).toBe(false)
  })

  it('escapes user text inside SVG output', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      specification: {
        ...project.specification,
        goals: project.specification.goals.map((goal, index) =>
          index === 0 ? { ...goal, name: '<Borrow & return>' } : goal
        )
      }
    }

    const svg = goalDiagramSvg(modified)
    expect(svg).toContain('&lt;Borrow')
    expect(svg).not.toContain('<Borrow & return>')
  })

  it('returns no diagram for an empty project', () => {
    const project = createEmptyProject('Empty MAS')
    expect(goalDiagramSvg(project)).toBe('')
    expect(roleDiagramSvg(project)).toBe('')
    expect(dataCouplingDiagramSvg(project)).toBe('')
    expect(agentRoleDiagramSvg(project)).toBe('')
    expect(systemOverviewSvg(project)).toBe('')
    expect(acquaintanceDiagramSvg(project)).toBe('')
    expect(planDiagramSvg(project)).toBe('')
  })
})

describe('report generation', () => {
  it('generates every report kind', () => {
    const project = sampleProject()

    for (const kind of REPORT_KINDS) {
      const report = generateReport(project, kind.value)
      expect(report.html).toContain('<!doctype html>')
      expect(report.html).toContain('Smart Library MAS')
      expect(report.fileName.endsWith('.pdf')).toBe(true)
      expect(report.sections.length).toBeGreaterThan(0)
    }

    const full = generateReport(project, 'full')
    expect(full.html).toContain('<svg')
    expect(full.html).toContain('Message sequence for P-001')
    expect(full.html).toContain('Owned by agents')
    expect(full.html).toContain('Plan messages')
    expect(full.html).toContain('Performs actions')
    expect(full.html).toContain('AR-001')
    expect(full.html).toContain('Execution steps')
    expect(full.html).toContain('Receives perceptions')
  })

  it('documents perceptions and actions in the specification report', () => {
    const report = generateReport(sampleProject(), 'specification')
    expect(report.html).toContain('<h3>Perceptions</h3>')
    expect(report.html).toContain('<h3>Actions</h3>')
    expect(report.html).toContain('PER-001')
    expect(report.html).toContain('ACT-001')
    expect(report.html).toContain('Sub-scenario of')
    expect(report.html).toContain('UC-004')
    expect(report.html).toContain('scenario-children')
  })

  it('includes traceability chains in the matrix', () => {
    const report = generateReport(sampleProject(), 'traceability')
    expect(report.html).toContain('Traceability Matrix')
    expect(report.html).toContain('G-001')
    expect(report.html).toContain('AG-001')
    expect(report.html).toContain('System boundary')
    expect(report.html).toContain('Role associations')
    expect(report.html).toContain('Actor associations')
    expect(report.html).toContain('R-001')
    expect(report.html).toContain('AR-001')
    expect(report.html).toContain('PER-001')
    expect(report.html).toContain('ACT-001')
  })

  it('escapes user text in the HTML report', () => {
    const project = sampleProject()
    const modified: Project = {
      ...project,
      metadata: {
        ...project.metadata,
        name: '<script>alert("x")</script>'
      }
    }

    const report = generateReport(modified, 'full')
    expect(report.html).not.toContain('<script>alert')
    expect(report.html).toContain('&lt;script&gt;')
  })

  it('generates a report for an empty project', () => {
    const report = generateReport(createEmptyProject('Empty MAS'), 'full')
    expect(report.html).toContain('Empty MAS')
    expect(report.html).toContain('System Specification')
    expect(report.html).toContain('Architectural Design')
    expect(report.html).toContain('Detailed Design')
  })
})
