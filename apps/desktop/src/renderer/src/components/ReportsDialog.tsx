import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  localeFrom,
  type Locale
} from '@prometheus/i18n'
import {
  REPORT_KINDS,
  diagramExports,
  generateLatexReport,
  generateReport,
  type DiagramExport,
  type ReportKind
} from '@prometheus/reporting'
import { bytesToBase64, svgToPng } from '../lib/svgToPng'
import { errorMessage } from '../lib/errorMessage'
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
  const { t, i18n } = useTranslation()
  const project = useProjectStore((state) => state.project)
  const [kind, setKind] = useState<ReportKind>('full')
  const [reportLocale, setReportLocale] = useState<Locale>(() =>
    localeFrom(i18n.language)
  )
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice>(null)

  const report = useMemo(
    () => (project ? generateReport(project, kind, reportLocale) : null),
    [project, kind, reportLocale]
  )
  const diagrams = useMemo(() => (project ? diagramExports(project, reportLocale) : []), [project, reportLocale])

  if (!project || !report) return null

  const exportPdf = async (): Promise<void> => {
    setBusy('pdf')
    setNotice(null)
    try {
      const result = await window.prometheus.exportPdf({
        suggestedName: report.fileName,
        html: report.html,
        headerText: `${project.metadata.name} · ${report.title}`,
        title: t('dialogs.exportPdfTitle'),
        filterName: t('dialogs.pdfFilter'),
        pageLabel: t('reports.pageLabel'),
        pageOfLabel: t('reports.pageOf')
      })
      if (!result.canceled) {
        setNotice({ tone: 'ok', text: t('notices.pdfSaved', { path: result.filePath }) })
      }
    } catch (error) {
      setNotice({
        tone: 'error',
        text: errorMessage(error, t('notices.pdfExportFailed'))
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
        filterName: t('dialogs.svgFilter'),
        title: t('dialogs.exportDiagramTitle')
      })
      if (!result.canceled) {
        setNotice({ tone: 'ok', text: t('notices.svgSaved', { path: result.filePath }) })
      }
    } catch (error) {
      setNotice({
        tone: 'error',
        text: errorMessage(error, t('notices.diagramExportFailed'))
      })
    } finally {
      setBusy(null)
    }
  }

  const exportLatex = async (): Promise<void> => {
    setBusy('latex')
    setNotice(null)
    try {
      const latexReport = generateLatexReport(project, reportLocale)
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
        assets,
        title: t('dialogs.exportLatexTitle')
      })
      if (!result.canceled) {
        setNotice({ tone: 'ok', text: t('notices.latexSaved', { path: result.folderPath }) })
      }
    } catch (error) {
      setNotice({
        tone: 'error',
        text: errorMessage(error, t('notices.latexExportFailed'))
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
            <p className="eyebrow">{t('reports.eyebrow')}</p>
            <h2 id="reports-title">{t('reports.title')}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            ×
          </button>
        </header>

        <div className="modal-body">
          <section className="modal-section">
            <h3>{t('reports.pdfReport')}</h3>
            <label className="field">
              <span>{t('reports.report')}</span>
              <select
                value={kind}
                onChange={(event) => setKind(event.target.value as ReportKind)}
              >
                {REPORT_KINDS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {t(`reportKinds.${item.value}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t('reports.language')}</span>
              <select
                value={reportLocale}
                onChange={(event) =>
                  setReportLocale(localeFrom(event.target.value))
                }
              >
                {SUPPORTED_LOCALES.map((locale) => (
                  <option key={locale} value={locale}>
                    {LOCALE_LABELS[locale]}
                  </option>
                ))}
              </select>
            </label>
            <p className="hint">
              {t('reports.sections', { sections: report.sections.join(' · ') })}
            </p>
            <p className="hint">{t('reports.pdfHint')}</p>
            <button
              type="button"
              className="button button-primary"
              onClick={() => void exportPdf()}
              disabled={busy !== null}
            >
              {busy === 'pdf' ? t('reports.generatingPdf') : t('reports.exportPdf')}
            </button>
          </section>

          <section className="modal-section">
            <h3>{t('reports.latexBundle')}</h3>
            <p className="hint">{t('reports.latexHint')}</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => void exportLatex()}
              disabled={busy !== null}
            >
              {busy === 'latex' ? t('reports.preparingLatex') : t('reports.exportLatex')}
            </button>
          </section>

          <section className="modal-section">
            <h3>{t('reports.diagramExport')}</h3>
            {diagrams.length === 0 ? (
              <p className="hint">{t('reports.noDiagrams')}</p>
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
                      {busy === diagram.id
                        ? t('reports.saving')
                        : t('reports.saveSvg')}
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
