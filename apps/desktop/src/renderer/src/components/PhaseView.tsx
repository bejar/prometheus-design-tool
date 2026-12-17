import type { ReactNode } from 'react'
import {
  ARTIFACT_LABELS,
  PHASES,
  PHASE_DESCRIPTIONS,
  PHASE_LABELS,
  collectArtifacts,
  countArtifacts,
  findArtifact,
  type ArtifactRef,
  type Phase,
  type Project
} from '@prometheus/core'
import { useProjectStore } from '../store/projectStore'
import { ArchitectureOverview } from './ArchitectureOverview'
import { ArtifactTable } from './ArtifactTable'
import { DetailedDesignOverview } from './DetailedDesignOverview'
import { SpecificationOverview } from './SpecificationOverview'
import { ArchitectureEditor } from './editors/ArchitectureEditor'
import { DetailedDesignEditor } from './editors/DetailedDesignEditor'
import { SpecificationEditor } from './editors/SpecificationEditor'

function humanize(key: string): string {
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/Ids$/, ' IDs')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

function renderValue(value: unknown): ReactNode {
  if (value === null || value === undefined) return <span className="value-muted">—</span>
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'number') return String(value)

  if (typeof value === 'string') {
    if (value.length === 0) return <span className="value-muted">—</span>
    if (value.includes('\n')) return <pre className="value-code">{value}</pre>
    return value
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="value-muted">None</span>
    const allPrimitive = value.every(
      (item) =>
        typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean'
    )
    if (allPrimitive) return value.join(', ')
  }

  return <pre className="value-code">{JSON.stringify(value, null, 2)}</pre>
}

function EmptyState() {
  const newProject = useProjectStore((state) => state.newProject)
  const loadExample = useProjectStore((state) => state.loadExample)
  const openProject = useProjectStore((state) => state.openProject)

  return (
    <div className="empty-state">
      <span className="empty-mark" aria-hidden="true">
        P
      </span>
      <p className="eyebrow">Prometheus methodology</p>
      <h1>Design your multi-agent system</h1>
      <p className="empty-copy">
        Capture the specification, architectural design and detailed design of a multi-agent
        system, with the artifacts and diagrams defined by the Prometheus methodology.
      </p>
      <div className="empty-actions">
        <button type="button" className="button button-primary" onClick={newProject}>
          New project
        </button>
        <button type="button" className="button button-outline" onClick={loadExample}>
          Open example
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={() => void openProject()}
        >
          Open project…
        </button>
      </div>
      <p className="empty-hint">
        The example is a small smart-library system covering all three Prometheus phases.
      </p>
    </div>
  )
}

function ProjectOverview({ project }: { project: Project }) {
  const filePath = useProjectStore((state) => state.filePath)
  const dirty = useProjectStore((state) => state.dirty)
  const updateMetadata = useProjectStore((state) => state.updateMetadata)
  const saveProject = useProjectStore((state) => state.saveProject)
  const loadExample = useProjectStore((state) => state.loadExample)
  const counts = countArtifacts(project)

  return (
    <div className="overview">
      <header className="page-header">
        <div>
          <p className="eyebrow">Project overview</p>
          <h1>{project.metadata.name}</h1>
          <p className="page-subtitle">
            {project.metadata.description || 'No project description yet.'}
          </p>
        </div>
        <span className={`save-pill ${dirty ? 'is-dirty' : ''}`}>
          {dirty ? 'Unsaved changes' : 'Saved'}
        </span>
      </header>

      <div className="overview-grid">
        <section className="card">
          <h2>Project details</h2>
          <label className="field">
            <span>Name</span>
            <input
              value={project.metadata.name}
              onChange={(event) => updateMetadata({ name: event.target.value })}
            />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea
              rows={4}
              value={project.metadata.description}
              onChange={(event) => updateMetadata({ description: event.target.value })}
            />
          </label>
          <label className="field">
            <span>Course</span>
            <input
              value={project.metadata.course}
              onChange={(event) => updateMetadata({ course: event.target.value })}
            />
          </label>
          <div className="metadata-row">
            <span>Authors</span>
            <strong>{project.metadata.authors.join(', ') || 'None'}</strong>
          </div>
          <div className="metadata-row">
            <span>Version</span>
            <strong>{project.metadata.version}</strong>
          </div>
          <div className="metadata-row">
            <span>Last updated</span>
            <strong>{new Date(project.metadata.updatedAt).toLocaleString()}</strong>
          </div>
        </section>

        <section className="card">
          <h2>Phase summary</h2>
          <ul className="summary-list">
            {PHASES.map((phase) => (
              <li key={phase}>
                <span>{PHASE_LABELS[phase]}</span>
                <strong>{counts[phase]}</strong>
              </li>
            ))}
          </ul>
          <p className="card-note">
            Use the navigator to open a phase and inspect its artifacts.
          </p>
        </section>

        <section className="card">
          <h2>Project file</h2>
          <p className="file-path" title={filePath ?? undefined}>
            {filePath ?? 'Not saved yet'}
          </p>
          <div className="card-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={() => void saveProject(false)}
            >
              Save
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => void saveProject(true)}
            >
              Save As…
            </button>
            <button type="button" className="button button-outline" onClick={loadExample}>
              Load example
            </button>
          </div>
          <p className="card-note">
            Projects are stored as plain JSON (<code>.pdproj</code>), which makes them easy to
            version, review and grade.
          </p>
        </section>
      </div>

      <section className="guidance-card">
        <h2>Suggested design flow</h2>
        <ol>
          <li>Start with goals and use case scenarios in the system specification.</li>
          <li>Derive functionalities, then group them into agent types and agents.</li>
          <li>Design the protocols that connect the agents.</li>
          <li>Detail beliefs, events, plans and capabilities for each agent.</li>
        </ol>
      </section>
    </div>
  )
}

function PhaseOverview({ project, phase }: { project: Project; phase: Phase }) {
  const artifacts = collectArtifacts(project).filter((artifact) => artifact.phase === phase)

  return (
    <div className="phase-overview">
      <header className="page-header">
        <div>
          <p className="eyebrow">Phase</p>
          <h1>{PHASE_LABELS[phase]}</h1>
          <p className="page-subtitle">{PHASE_DESCRIPTIONS[phase]}</p>
        </div>
        <span className="phase-count">{artifacts.length} artifacts</span>
      </header>

      <ArtifactTable
        artifacts={artifacts}
        emptyMessage="Editors for this phase arrive in a later milestone. Open the example project to inspect the model."
      />
    </div>
  )
}

function ArtifactDetail({ artifact, onBack }: { artifact: ArtifactRef; onBack: () => void }) {
  const data = artifact.data as Record<string, unknown>
  const entries = Object.entries(data).filter(
    ([key]) => !['id', 'name', 'description'].includes(key)
  )

  return (
    <article className="artifact-detail">
      <button type="button" className="back-button" onClick={onBack}>
        ← {PHASE_LABELS[artifact.phase]}
      </button>

      <header className="detail-header">
        <div>
          <p className="eyebrow">{ARTIFACT_LABELS[artifact.kind].singular}</p>
          <h1>{artifact.name}</h1>
        </div>
        <span className="artifact-id artifact-id-large">{artifact.id}</span>
      </header>

      <p className="detail-description">
        {artifact.description || 'No description yet.'}
      </p>

      <dl className="property-grid">
        {entries.map(([key, value]) => (
          <div key={key} className="property">
            <dt>{humanize(key)}</dt>
            <dd>{renderValue(value)}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

export function PhaseView() {
  const project = useProjectStore((state) => state.project)
  const view = useProjectStore((state) => state.view)
  const selectedArtifactId = useProjectStore((state) => state.selectedArtifactId)
  const selectArtifact = useProjectStore((state) => state.selectArtifact)

  if (!project) return <EmptyState />

  if (view === 'project') return <ProjectOverview project={project} />

  const artifact = selectedArtifactId
    ? findArtifact(project, selectedArtifactId)
    : undefined

  if (artifact) {
    if (artifact.phase === 'specification') {
      return (
        <SpecificationEditor
          artifact={artifact}
          onBack={() => selectArtifact(null)}
        />
      )
    }
    if (artifact.phase === 'architecture') {
      return (
        <ArchitectureEditor
          artifact={artifact}
          onBack={() => selectArtifact(null)}
        />
      )
    }
    if (artifact.phase === 'detailedDesign') {
      return (
        <DetailedDesignEditor
          artifact={artifact}
          onBack={() => selectArtifact(null)}
        />
      )
    }
    return <ArtifactDetail artifact={artifact} onBack={() => selectArtifact(null)} />
  }

  if (view === 'specification') return <SpecificationOverview project={project} />
  if (view === 'architecture') return <ArchitectureOverview project={project} />
  if (view === 'detailedDesign') return <DetailedDesignOverview project={project} />

  return <PhaseOverview project={project} phase={view} />
}
