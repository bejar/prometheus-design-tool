import { useTranslation } from 'react-i18next'
import { collectArtifacts, type Project } from '@prometheus/core'
import { useLabels } from '../hooks/useLabels'
import { useProjectStore } from '../store/projectStore'
import { ArtifactTable } from './ArtifactTable'
import { AcquaintanceDiagram } from './diagrams/AcquaintanceDiagram'
import { AgentRoleDiagram } from './diagrams/AgentRoleDiagram'
import { DataCouplingDiagram } from './diagrams/DataCouplingDiagram'
import { SystemOverviewDiagram } from './diagrams/SystemOverviewDiagram'

const ARCHITECTURE_KINDS = ['agentType', 'agent', 'protocol', 'dataSource'] as const


export function ArchitectureOverview({ project }: { project: Project }) {
  const { t } = useTranslation()
  const labels = useLabels()
  const tab = useProjectStore((state) => state.architectureTab)
  const setTab = useProjectStore((state) => state.setArchitectureTab)
  const createArtifact = useProjectStore((state) => state.createArtifact)
  const artifacts = collectArtifacts(project).filter(
    (artifact) => artifact.phase === 'architecture'
  )

  return (
    <div className="phase-overview">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t('common.phase')}</p>
          <h1>{labels.phase('architecture')}</h1>
          <p className="page-subtitle">{labels.phaseDescription('architecture')}</p>
        </div>
        <span className="phase-count">
          {t('common.artifactsCount', { count: artifacts.length })}
        </span>
      </header>

      <div className="phase-toolbar">
        <div className="tabs" role="tablist" aria-label={t('overview.architectureViews')}>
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
            aria-selected={tab === 'dataCoupling'}
            className={`tab ${tab === 'dataCoupling' ? 'is-active' : ''}`}
            onClick={() => setTab('dataCoupling')}
          >
            {t('tabs.dataCoupling')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'agentRole'}
            className={`tab ${tab === 'agentRole' ? 'is-active' : ''}`}
            onClick={() => setTab('agentRole')}
          >
            {t('tabs.agentRole')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'acquaintance'}
            className={`tab ${tab === 'acquaintance' ? 'is-active' : ''}`}
            onClick={() => setTab('acquaintance')}
          >
            {t('tabs.acquaintance')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'systemOverview'}
            className={`tab ${tab === 'systemOverview' ? 'is-active' : ''}`}
            onClick={() => setTab('systemOverview')}
          >
            {t('tabs.systemOverview')}
          </button>
        </div>

        <div className="phase-actions">
          {tab === 'artifacts' ? (
            ARCHITECTURE_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                className="button button-outline button-small"
                onClick={() => createArtifact(kind)}
              >
                + {labels.artifact(kind)}
              </button>
            ))
          ) : tab === 'dataCoupling' ? (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('dataSource')}
            >
              + {labels.artifact('dataSource')}
            </button>
          ) : tab === 'agentRole' ? (
            <>
              <button
                type="button"
                className="button button-outline button-small"
                onClick={() => createArtifact('agent')}
              >
                + {labels.artifact('agent')}
              </button>
              <button
                type="button"
                className="button button-outline button-small"
                onClick={() => createArtifact('role')}
              >
                + {labels.artifact('role')}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('agent')}
            >
              + {labels.artifact('agent')}
            </button>
          )}
        </div>
      </div>

      {tab === 'artifacts' && (
        <ArtifactTable
          artifacts={artifacts}
          emptyMessage="Add agent types, agents and protocols to shape the architecture."
        />
      )}
      {tab === 'systemOverview' && <SystemOverviewDiagram project={project} />}
      {tab === 'acquaintance' && <AcquaintanceDiagram project={project} />}
      {tab === 'dataCoupling' && <DataCouplingDiagram project={project} />}
      {tab === 'agentRole' && <AgentRoleDiagram project={project} />}
    </div>
  )
}
