import {
  ARTIFACT_LABELS,
  PHASE_DESCRIPTIONS,
  PHASE_LABELS,
  collectArtifacts,
  type Project
} from '@prometheus/core'
import { useProjectStore } from '../store/projectStore'
import { ArtifactTable } from './ArtifactTable'
import { AcquaintanceDiagram } from './diagrams/AcquaintanceDiagram'
import { AgentRoleDiagram } from './diagrams/AgentRoleDiagram'
import { DataCouplingDiagram } from './diagrams/DataCouplingDiagram'
import { SystemOverviewDiagram } from './diagrams/SystemOverviewDiagram'

const ARCHITECTURE_KINDS = ['agentType', 'agent', 'protocol', 'dataSource'] as const


export function ArchitectureOverview({ project }: { project: Project }) {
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
          <p className="eyebrow">Phase</p>
          <h1>{PHASE_LABELS.architecture}</h1>
          <p className="page-subtitle">{PHASE_DESCRIPTIONS.architecture}</p>
        </div>
        <span className="phase-count">{artifacts.length} artifacts</span>
      </header>

      <div className="phase-toolbar">
        <div className="tabs" role="tablist" aria-label="Architecture views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'artifacts'}
            className={`tab ${tab === 'artifacts' ? 'is-active' : ''}`}
            onClick={() => setTab('artifacts')}
          >
            Artifacts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'systemOverview'}
            className={`tab ${tab === 'systemOverview' ? 'is-active' : ''}`}
            onClick={() => setTab('systemOverview')}
          >
            System overview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'acquaintance'}
            className={`tab ${tab === 'acquaintance' ? 'is-active' : ''}`}
            onClick={() => setTab('acquaintance')}
          >
            Acquaintance
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'dataCoupling'}
            className={`tab ${tab === 'dataCoupling' ? 'is-active' : ''}`}
            onClick={() => setTab('dataCoupling')}
          >
            Data coupling
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'agentRole'}
            className={`tab ${tab === 'agentRole' ? 'is-active' : ''}`}
            onClick={() => setTab('agentRole')}
          >
            Agent–role grouping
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
                + {ARTIFACT_LABELS[kind].singular}
              </button>
            ))
          ) : tab === 'dataCoupling' ? (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('dataSource')}
            >
              + Data source
            </button>
          ) : tab === 'agentRole' ? (
            <>
              <button
                type="button"
                className="button button-outline button-small"
                onClick={() => createArtifact('agent')}
              >
                + Agent
              </button>
              <button
                type="button"
                className="button button-outline button-small"
                onClick={() => createArtifact('role')}
              >
                + Role
              </button>
            </>
          ) : (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('agent')}
            >
              + Agent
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
