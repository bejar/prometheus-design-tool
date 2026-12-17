import { useState } from 'react'
import { useProjectStore } from '../store/projectStore'
import { ReportsDialog } from './ReportsDialog'

export function Toolbar() {
  const [reportsOpen, setReportsOpen] = useState(false)
  const project = useProjectStore((state) => state.project)
  const busy = useProjectStore((state) => state.busy)
  const newProject = useProjectStore((state) => state.newProject)
  const openProject = useProjectStore((state) => state.openProject)
  const saveProject = useProjectStore((state) => state.saveProject)

  return (
    <>
      <header className="toolbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            P
          </span>
          <div className="brand-text">
            <strong>Prometheus</strong>
            <span>Design Tool</span>
          </div>
        </div>

        <nav className="toolbar-actions" aria-label="Project actions">
          <button type="button" className="button button-ghost" onClick={newProject}>
            New
          </button>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => void openProject()}
            disabled={busy}
          >
            Open…
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={() => void saveProject(false)}
            disabled={!project || busy}
          >
            Save
          </button>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => void saveProject(true)}
            disabled={!project || busy}
          >
            Save As…
          </button>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => setReportsOpen(true)}
            disabled={!project || busy}
          >
            Reports
          </button>
        </nav>
      </header>

      {reportsOpen && <ReportsDialog onClose={() => setReportsOpen(false)} />}
    </>
  )
}
