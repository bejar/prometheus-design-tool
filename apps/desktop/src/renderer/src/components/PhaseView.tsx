import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import {
  PHASES,
  collectArtifacts,
  countArtifacts,
  findArtifact,
  type ArtifactKind,
  type ArtifactRef,
  type Phase,
  type Project
} from '@prometheus/core'
import { useLabels } from '../hooks/useLabels'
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

const ENUM_GROUPS = [
  'goalType',
  'priority',
  'actorKind',
  'dataKind',
  'dataSourceKind',
  'eventKind'
] as const

function enumLabel(value: string, t: TFunction): string | null {
  for (const group of ENUM_GROUPS) {
    const label = t(`enums.${group}.${value}`, { defaultValue: '' })
    if (label) return label
  }
  return null
}

function propertyLabel(kind: ArtifactKind, key: string, t: TFunction): string {
  const exact = t(`properties.${kind}.${key}`, { defaultValue: '' })
  if (exact) return exact
  const direct = t(`fields.${key}`, { defaultValue: '' })
  if (direct) return direct
  const base = key.replace(/Ids$/, '').replace(/Id$/, '')
  if (base !== key) {
    const singular = t(`fields.${base}`, { defaultValue: '' })
    if (singular) return singular
  }
  return humanize(key)
}

function renderValue(value: unknown, t: TFunction): ReactNode {
  if (value === null || value === undefined) return <span className="value-muted">—</span>
  if (typeof value === 'boolean') return value ? t('common.yes') : t('common.no')
  if (typeof value === 'number') return String(value)

  if (typeof value === 'string') {
    if (value.length === 0) return <span className="value-muted">—</span>
    if (value.includes('\n')) return <pre className="value-code">{value}</pre>
    return enumLabel(value, t) ?? value
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="value-muted">{t('common.none')}</span>
    const allPrimitive = value.every(
      (item) =>
        typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean'
    )
    if (allPrimitive) return value.join(', ')
  }

  return <pre className="value-code">{JSON.stringify(value, null, 2)}</pre>
}

function EmptyState() {
  const { t } = useTranslation()
  const newProject = useProjectStore((state) => state.newProject)
  const loadExample = useProjectStore((state) => state.loadExample)
  const openProject = useProjectStore((state) => state.openProject)

  return (
    <div className="empty-state">
      <span className="empty-mark" aria-hidden="true">
        P
      </span>
      <p className="eyebrow">{t('empty.eyebrow')}</p>
      <h1>{t('empty.title')}</h1>
      <p className="empty-copy">{t('empty.copy')}</p>
      <div className="empty-actions">
        <button type="button" className="button button-primary" onClick={newProject}>
          {t('empty.new')}
        </button>
        <button type="button" className="button button-outline" onClick={loadExample}>
          {t('empty.example')}
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={() => void openProject()}
        >
          {t('empty.open')}
        </button>
      </div>
      <p className="empty-hint">{t('project.exampleHint')}</p>
    </div>
  )
}

function ProjectOverview({ project }: { project: Project }) {
  const { t, i18n } = useTranslation()
  const labels = useLabels()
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
          <p className="eyebrow">{t('project.overview')}</p>
          <h1>{project.metadata.name}</h1>
          <p className="page-subtitle">
            {project.metadata.description || t('project.noDescription')}
          </p>
        </div>
        <span className={`save-pill ${dirty ? 'is-dirty' : ''}`}>
          {dirty ? t('project.unsaved') : t('project.saved')}
        </span>
      </header>

      <div className="overview-grid">
        <section className="card">
          <h2>{t('project.details')}</h2>
          <label className="field">
            <span>{t('project.name')}</span>
            <input
              value={project.metadata.name}
              onChange={(event) => updateMetadata({ name: event.target.value })}
            />
          </label>
          <label className="field">
            <span>{t('project.description')}</span>
            <textarea
              rows={4}
              value={project.metadata.description}
              onChange={(event) => updateMetadata({ description: event.target.value })}
            />
          </label>
          <label className="field">
            <span>{t('project.course')}</span>
            <input
              value={project.metadata.course}
              onChange={(event) => updateMetadata({ course: event.target.value })}
            />
          </label>
          <div className="metadata-row">
            <span>{t('project.authors')}</span>
            <strong>
              {project.metadata.authors.join(', ') || t('common.none')}
            </strong>
          </div>
          <div className="metadata-row">
            <span>{t('project.version')}</span>
            <strong>{project.metadata.version}</strong>
          </div>
          <div className="metadata-row">
            <span>{t('project.lastUpdated')}</span>
            <strong>
              {new Date(project.metadata.updatedAt).toLocaleString(i18n.language)}
            </strong>
          </div>
        </section>

        <section className="card">
          <h2>{t('project.phaseSummary')}</h2>
          <ul className="summary-list">
            {PHASES.map((phase) => (
              <li key={phase}>
                <span>{labels.phase(phase)}</span>
                <strong>{counts[phase]}</strong>
              </li>
            ))}
          </ul>
          <p className="card-note">{t('project.navigatorHint')}</p>
        </section>

        <section className="card">
          <h2>{t('project.file')}</h2>
          <p className="file-path" title={filePath ?? undefined}>
            {filePath ?? t('project.notSaved')}
          </p>
          <div className="card-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={() => void saveProject(false)}
            >
              {t('project.save')}
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => void saveProject(true)}
            >
              {t('project.saveAs')}
            </button>
            <button type="button" className="button button-outline" onClick={loadExample}>
              {t('project.loadExample')}
            </button>
          </div>
          <p className="card-note">{t('project.fileHint')}</p>
        </section>
      </div>

      <section className="guidance-card">
        <h2>{t('project.suggestedFlow')}</h2>
        <ol>
          <li>{t('project.flow1')}</li>
          <li>{t('project.flow2')}</li>
          <li>{t('project.flow3')}</li>
          <li>{t('project.flow4')}</li>
        </ol>
      </section>
    </div>
  )
}

function PhaseOverview({ project, phase }: { project: Project; phase: Phase }) {
  const { t } = useTranslation()
  const labels = useLabels()
  const artifacts = collectArtifacts(project).filter((artifact) => artifact.phase === phase)

  return (
    <div className="phase-overview">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t('common.phase')}</p>
          <h1>{labels.phase(phase)}</h1>
          <p className="page-subtitle">{labels.phaseDescription(phase)}</p>
        </div>
        <span className="phase-count">
          {t('common.artifactsCount', { count: artifacts.length })}
        </span>
      </header>

      <ArtifactTable
        artifacts={artifacts}
        emptyMessage="Editors for this phase arrive in a later milestone. Open the example project to inspect the model."
      />
    </div>
  )
}

function ArtifactDetail({ artifact, onBack }: { artifact: ArtifactRef; onBack: () => void }) {
  const { t } = useTranslation()
  const labels = useLabels()
  const data = artifact.data as Record<string, unknown>
  const entries = Object.entries(data).filter(
    ([key]) => !['id', 'name', 'description'].includes(key)
  )

  return (
    <article className="artifact-detail">
      <button type="button" className="back-button" onClick={onBack}>
        ← {labels.phase(artifact.phase)}
      </button>

      <header className="detail-header">
        <div>
          <p className="eyebrow">{labels.artifact(artifact.kind)}</p>
          <h1>{artifact.name}</h1>
        </div>
        <span className="artifact-id artifact-id-large">{artifact.id}</span>
      </header>

      <p className="detail-description">
        {artifact.description || t('detail.noDescription')}
      </p>

      <dl className="property-grid">
        {entries.map(([key, value]) => (
          <div key={key} className="property">
            <dt>{propertyLabel(artifact.kind, key, t)}</dt>
            <dd>{renderValue(value, t)}</dd>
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
