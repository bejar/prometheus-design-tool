import {
  ARTIFACT_LABELS,
  PHASE_DESCRIPTIONS,
  PHASE_LABELS,
  collectArtifacts,
  type Project,
  type SpecificationKind
} from '@prometheus/core'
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
          <p className="eyebrow">Phase</p>
          <h1>{PHASE_LABELS.specification}</h1>
          <p className="page-subtitle">{PHASE_DESCRIPTIONS.specification}</p>
        </div>
        <span className="phase-count">{artifacts.length} artifacts</span>
      </header>

      <div className="phase-toolbar">
        <div className="tabs" role="tablist" aria-label="Specification views">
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
            aria-selected={tab === 'scenarioHierarchy'}
            className={`tab ${tab === 'scenarioHierarchy' ? 'is-active' : ''}`}
            onClick={() => setTab('scenarioHierarchy')}
          >
            Scenario hierarchy
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'goalDiagram'}
            className={`tab ${tab === 'goalDiagram' ? 'is-active' : ''}`}
            onClick={() => setTab('goalDiagram')}
          >
            Goal diagram
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'roleDiagram'}
            className={`tab ${tab === 'roleDiagram' ? 'is-active' : ''}`}
            onClick={() => setTab('roleDiagram')}
          >
            Role diagram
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
                + {ARTIFACT_LABELS[kind].singular}
              </button>
            ))
          ) : tab === 'goalDiagram' ? (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('goal')}
            >
              + Goal
            </button>
          ) : tab === 'scenarioHierarchy' ? (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('scenario')}
            >
              + Scenario
            </button>
          ) : (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => createArtifact('role')}
            >
              + Role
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
