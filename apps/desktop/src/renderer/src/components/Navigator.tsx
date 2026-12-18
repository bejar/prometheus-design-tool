import { useTranslation } from 'react-i18next'
import {
  PHASES,
  collectArtifacts,
  countArtifacts,
  flattenScenarioForest,
  scenarioForest,
  type ArtifactKind,
  type ArtifactRef
} from '@prometheus/core'
import { useProjectStore } from '../store/projectStore'

function groupByKind(artifacts: ArtifactRef[]): Array<[ArtifactKind, ArtifactRef[]]> {
  const groups = new Map<ArtifactKind, ArtifactRef[]>()
  for (const artifact of artifacts) {
    const group = groups.get(artifact.kind)
    if (group) group.push(artifact)
    else groups.set(artifact.kind, [artifact])
  }
  return [...groups.entries()]
}

export function Navigator() {
  const { t } = useTranslation()
  const project = useProjectStore((state) => state.project)
  const view = useProjectStore((state) => state.view)
  const selectedArtifactId = useProjectStore((state) => state.selectedArtifactId)
  const setView = useProjectStore((state) => state.setView)
  const selectArtifact = useProjectStore((state) => state.selectArtifact)

  if (!project) {
    return (
      <aside className="navigator">
        <p className="navigator-empty">{t('navigator.openOrCreate')}</p>
      </aside>
    )
  }

  const artifacts = collectArtifacts(project)
  const counts = countArtifacts(project)
  const scenarioItems = flattenScenarioForest(scenarioForest(project))

  return (
    <aside className="navigator" aria-label={t('navigator.title')}>
      <button
        type="button"
        className={`nav-overview ${view === 'project' ? 'is-active' : ''}`}
        onClick={() => setView('project')}
      >
        <span className="nav-overview-icon" aria-hidden="true">
          ▦
        </span>
        {t('navigator.projectOverview')}
      </button>

      {PHASES.map((phase) => {
        const phaseArtifacts = artifacts.filter((artifact) => artifact.phase === phase)
        return (
          <section key={phase} className="nav-section">
            <button
              type="button"
              className={`nav-phase ${view === phase ? 'is-active' : ''}`}
              onClick={() => setView(phase)}
            >
              <span>{t(`phases.${phase}.label`)}</span>
              <span className="count-badge">{counts[phase]}</span>
            </button>

            {view === phase && (
              <div className="nav-artifacts">
                {phaseArtifacts.length === 0 && (
                  <p className="navigator-empty">{t('navigator.noArtifacts')}</p>
                )}
                {groupByKind(phaseArtifacts).map(([kind, items]) => (
                  <div key={kind} className="nav-group">
                    <h3>
                      {t(`artifacts.${kind}.many`)}
                      <span>{items.length}</span>
                    </h3>
                    <ul>
                      {kind === 'scenario'
                        ? scenarioItems.map(({ scenario, depth }) => (
                            <li key={scenario.id}>
                              <button
                                type="button"
                                className={`nav-artifact ${
                                  selectedArtifactId === scenario.id ? 'is-active' : ''
                                }`}
                                style={{ paddingLeft: `${8 + depth * 14}px` }}
                                onClick={() => selectArtifact(scenario.id)}
                              >
                                <span className="artifact-id">{scenario.id}</span>
                                <span className="artifact-name">{scenario.name}</span>
                              </button>
                            </li>
                          ))
                        : items.map((item) => (
                            <li key={item.id}>
                              <button
                                type="button"
                                className={`nav-artifact ${
                                  selectedArtifactId === item.id ? 'is-active' : ''
                                }`}
                                onClick={() => selectArtifact(item.id)}
                              >
                                <span className="artifact-id">{item.id}</span>
                                <span className="artifact-name">{item.name}</span>
                              </button>
                            </li>
                          ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        )
      })}
    </aside>
  )
}
