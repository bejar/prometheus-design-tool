import {
  ARTIFACT_LABELS,
  PHASE_DESCRIPTIONS,
  PHASE_LABELS,
  collectArtifacts,
  type Project
} from '@prometheus/core'
import { useProjectStore } from '../store/projectStore'
import { ArtifactTable } from './ArtifactTable'
import { PlanDiagram } from './diagrams/PlanDiagram'

const DETAILED_KINDS = ['capability', 'belief', 'event', 'plan', 'planMessage'] as const

export function DetailedDesignOverview({ project }: { project: Project }) {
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
          <p className="eyebrow">Phase</p>
          <h1>{PHASE_LABELS.detailedDesign}</h1>
          <p className="page-subtitle">{PHASE_DESCRIPTIONS.detailedDesign}</p>
        </div>
        <span className="phase-count">{artifacts.length} artifacts</span>
      </header>

      <div className="phase-toolbar">
        <div className="tabs" role="tablist" aria-label="Detailed design views">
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
            aria-selected={tab === 'planDiagram'}
            className={`tab ${tab === 'planDiagram' ? 'is-active' : ''}`}
            onClick={() => setTab('planDiagram')}
          >
            Plan diagram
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
                + {ARTIFACT_LABELS[kind].singular}
              </button>
            ))
          ) : (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('plan')}
            >
              + Plan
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
