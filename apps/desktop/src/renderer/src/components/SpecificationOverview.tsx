import { useTranslation } from 'react-i18next'
import { collectArtifacts, type Project, type SpecificationKind } from '@prometheus/core'
import { useLabels } from '../hooks/useLabels'
import { useProjectStore } from '../store/projectStore'
import { ArtifactTable } from './ArtifactTable'
import { GoalDiagram } from './GoalDiagram'
import { ScenarioHierarchy } from './ScenarioHierarchy'
import { RoleDiagram } from './diagrams/RoleDiagram'

const SPECIFICATION_KINDS: SpecificationKind[] = [
  'goal',
  'scenario',
  'role',
  'actor',
  'perception',
  'action',
  'data'
]

export function SpecificationOverview({ project }: { project: Project }) {
  const { t } = useTranslation()
  const labels = useLabels()
  const tab = useProjectStore((state) => state.specificationTab)
  const setTab = useProjectStore((state) => state.setSpecificationTab)
  const createArtifact = useProjectStore((state) => state.createArtifact)
  const artifacts = collectArtifacts(project).filter(
    (artifact) => artifact.phase === 'specification'
  )

  return (
    <div className="phase-overview">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t('common.phase')}</p>
          <h1>{labels.phase('specification')}</h1>
          <p className="page-subtitle">{labels.phaseDescription('specification')}</p>
        </div>
        <span className="phase-count">
          {t('common.artifactsCount', { count: artifacts.length })}
        </span>
      </header>

      <div className="phase-toolbar">
        <div className="tabs" role="tablist" aria-label={t('overview.specificationViews')}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'artifacts'}
            className={`tab ${tab === 'artifacts' ? 'is-active' : ''}`}
            onClick={() => setTab('artifacts')}
          >
            {t('tabs.artifacts')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'scenarioHierarchy'}
            className={`tab ${tab === 'scenarioHierarchy' ? 'is-active' : ''}`}
            onClick={() => setTab('scenarioHierarchy')}
          >
            {t('tabs.scenarioHierarchy')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'goalDiagram'}
            className={`tab ${tab === 'goalDiagram' ? 'is-active' : ''}`}
            onClick={() => setTab('goalDiagram')}
          >
            {t('tabs.goalDiagram')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'roleDiagram'}
            className={`tab ${tab === 'roleDiagram' ? 'is-active' : ''}`}
            onClick={() => setTab('roleDiagram')}
          >
            {t('tabs.roleDiagram')}
          </button>
        </div>

        <div className="phase-actions">
          {tab === 'artifacts' ? (
            SPECIFICATION_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                className="button button-outline button-small"
                onClick={() => createArtifact(kind)}
              >
                + {labels.artifact(kind)}
              </button>
            ))
          ) : tab === 'goalDiagram' ? (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('goal')}
            >
              + {labels.artifact('goal')}
            </button>
          ) : tab === 'scenarioHierarchy' ? (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('scenario')}
            >
              + {labels.artifact('scenario')}
            </button>
          ) : (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('role')}
            >
              + {labels.artifact('role')}
            </button>
          )}
        </div>
      </div>

      {tab === 'artifacts' && (
        <ArtifactTable
          artifacts={artifacts}
          emptyMessage="Add a goal, scenario or descriptor to start the specification."
        />
      )}
      {tab === 'scenarioHierarchy' && <ScenarioHierarchy project={project} />}
      {tab === 'goalDiagram' && <GoalDiagram project={project} />}
      {tab === 'roleDiagram' && <RoleDiagram project={project} />}
    </div>
  )
}
