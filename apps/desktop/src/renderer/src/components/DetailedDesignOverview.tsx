import { useTranslation } from 'react-i18next'
import { collectArtifacts, type Project } from '@prometheus/core'
import { useLabels } from '../hooks/useLabels'
import { useProjectStore } from '../store/projectStore'
import { ArtifactTable } from './ArtifactTable'
import { PlanDiagram } from './diagrams/PlanDiagram'

const DETAILED_KINDS = ['capability', 'belief', 'event', 'plan', 'planMessage'] as const

export function DetailedDesignOverview({ project }: { project: Project }) {
  const { t } = useTranslation()
  const labels = useLabels()
  const tab = useProjectStore((state) => state.detailedDesignTab)
  const setTab = useProjectStore((state) => state.setDetailedDesignTab)
  const createArtifact = useProjectStore((state) => state.createArtifact)
  const artifacts = collectArtifacts(project).filter(
    (artifact) => artifact.phase === 'detailedDesign'
  )

  return (
    <div className="phase-overview">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t('common.phase')}</p>
          <h1>{labels.phase('detailedDesign')}</h1>
          <p className="page-subtitle">{labels.phaseDescription('detailedDesign')}</p>
        </div>
        <span className="phase-count">
          {t('common.artifactsCount', { count: artifacts.length })}
        </span>
      </header>

      <div className="phase-toolbar">
        <div className="tabs" role="tablist" aria-label={t('overview.detailedDesignViews')}>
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
            aria-selected={tab === 'planDiagram'}
            className={`tab ${tab === 'planDiagram' ? 'is-active' : ''}`}
            onClick={() => setTab('planDiagram')}
          >
            {t('tabs.planDiagram')}
          </button>
        </div>

        <div className="phase-actions">
          {tab === 'artifacts' ? (
            DETAILED_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                className="button button-outline button-small"
                onClick={() => createArtifact(kind)}
              >
                + {labels.artifact(kind)}
              </button>
            ))
          ) : (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('plan')}
            >
              + {labels.artifact('plan')}
            </button>
          )}
        </div>
      </div>

      {tab === 'artifacts' ? (
        <ArtifactTable
          artifacts={artifacts}
          emptyMessage="Add capabilities, beliefs, events and plans to detail the agents."
        />
      ) : (
        <PlanDiagram project={project} />
      )}
    </div>
  )
}
