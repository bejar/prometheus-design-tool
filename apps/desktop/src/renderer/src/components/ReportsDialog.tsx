import { useMemo, useState } from 'react'
import {
  REPORT_KINDS,
  diagramExports,
  generateLatexReport,
  generateReport,
  type DiagramExport,
  type ReportKind
} from '@prometheus/reporting'
import { bytesToBase64, svgToPng } from '../lib/svgToPng'
import { useProjectStore } from '../store/projectStore'

type Notice = { tone: 'ok' | 'error'; text: string } | null

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'prometheus-report'
  )
}

export function ReportsDialog({ onClose }: { onClose: () => void }) {
  const project = useProjectStore((state) => state.project)
  const [kind, setKind] = useState<ReportKind>('full')
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice>(null)

  const report = useMemo(
    () => (project ? generateReport(project, kind) : null),
    [project, kind]
  )
  const diagrams = useMemo(() => (project ? diagramExports(project) : []), [project])

  if (!project || !report) return null

  const exportPdf = async (): Promise<void> => {
    setBusy('pdf')
    setNotice(null)
    try {
      const result = await window.prometheus.exportPdf({
        suggestedName: report.fileName,
        html: report.html,
        headerText: `${project.metadata.name} · ${report.title}`
      })
      if (!result.canceled) {
        setNotice({ tone: 'ok', text: `PDF saved to ${result.filePath}` })
      }
    } catch (error) {
      setNotice({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Could not export the PDF.'
      })
    } finally {
      setBusy(null)
    }
  }

  const exportDiagram = async (diagram: DiagramExport): Promise<void> => {
    setBusy(diagram.id)
    setNotice(null)
    try {
      const result = await window.prometheus.exportText({
        suggestedName: diagram.fileName,
        content: diagram.svg,
        extension: 'svg',
        filterName: 'SVG image'
      })
      if (!result.canceled) {
        setNotice({ tone: 'ok', text: `SVG saved to ${result.filePath}` })
      }
    } catch (error) {
      setNotice({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Could not export the diagram.'
      })
    } finally {
      setBusy(null)
    }
  }

  const exportLatex = async (): Promise<void> => {
    setBusy('latex')
    setNotice(null)
    try {
      const latexReport = generateLatexReport(project)
      const assets = []
      for (const diagram of latexReport.diagrams) {
        const png = await svgToPng(diagram.svg, 2)
        assets.push({
          relativePath: `diagrams/${diagram.fileName}`,
          base64Png: bytesToBase64(png)
        })
      }

      const result = await window.prometheus.exportLatex({
        bundleFolderName: `${slug(project.metadata.name)}-latex`,
        texFileName: 'report.tex',
        texContent: latexReport.tex,
        assets
      })
      if (!result.canceled) {
        setNotice({ tone: 'ok', text: `LaTeX bundle saved to ${result.folderPath}` })
      }
    } catch (error) {
      setNotice({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Could not export the LaTeX bundle.'
      })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="reports-title">
        <header className="modal-header">
          <div>
            <p className="eyebrow">Documentation</p>
            <h2 id="reports-title">Reports &amp; diagram export</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close reports dialog"
          >
            ×
          </button>
        </header>

        <div className="modal-body">
          <section className="modal-section">
            <h3>PDF report</h3>
            <label className="field">
              <span>Report</span>
              <select
                value={kind}
                onChange={(event) => setKind(event.target.value as ReportKind)}
              >
                {REPORT_KINDS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="hint">Sections: {report.sections.join(' · ')}</p>
            <p className="hint">
              The document is generated in English and printed to PDF by Electron.
            </p>
            <button
              type="button"
              className="button button-primary"
              onClick={() => void exportPdf()}
              disabled={busy !== null}
            >
              {busy === 'pdf' ? 'Generating PDF…' : 'Export PDF'}
            </button>
          </section>

          <section className="modal-section">
            <h3>LaTeX bundle</h3>
            <p className="hint">
              Exports the full design report as <code>report.tex</code> with every diagram
              converted to a 2× PNG under <code>diagrams/</code>.
            </p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => void exportLatex()}
              disabled={busy !== null}
            >
              {busy === 'latex' ? 'Preparing LaTeX…' : 'Export full report as LaTeX'}
            </button>
          </section>

          <section className="modal-section">
            <h3>Diagram export</h3>
            {diagrams.length === 0 ? (
              <p className="hint">No diagrams are available for this project yet.</p>
            ) : (
              <ul className="export-list">
                {diagrams.map((diagram) => (
                  <li key={diagram.id}>
                    <div>
                      <strong>{diagram.label}</strong>
                      <span className="export-file">{diagram.fileName}</span>
                    </div>
                    <button
                      type="button"
                      className="button button-outline button-small"
                      onClick={() => void exportDiagram(diagram)}
                      disabled={busy !== null}
                    >
                      {busy === diagram.id ? 'Saving…' : 'Save SVG'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {notice && <p className={`notice notice-${notice.tone}`}>{notice.text}</p>}
        </div>
      </div>
    </div>
  )
}
