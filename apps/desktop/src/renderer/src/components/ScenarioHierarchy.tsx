import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { scenarioForest, type Project, type ScenarioTreeNode } from '@prometheus/core'
import { useProjectStore } from '../store/projectStore'

function ScenarioTreeItem({
  node,
  depth,
  collapsed,
  onToggle,
  onOpen,
  onAddSub
}: {
  node: ScenarioTreeNode
  depth: number
  collapsed: Set<string>
  onToggle: (id: string) => void
  onOpen: (id: string) => void
  onAddSub: (id: string) => void
}) {
  const { scenario, children } = node
  const { t } = useTranslation()
  const isCollapsed = collapsed.has(scenario.id)

  return (
    <li>
      <div className="scenario-tree-row" style={{ paddingLeft: `${depth * 18}px` }}>
        <button
          type="button"
          className="scenario-tree-toggle"
          onClick={() => onToggle(scenario.id)}
          disabled={children.length === 0}
          aria-label={isCollapsed ? t('scenarioHierarchy.expand') : t('scenarioHierarchy.collapse')}
        >
          {children.length === 0 ? '·' : isCollapsed ? '▸' : '▾'}
        </button>

        <button
          type="button"
          className="scenario-tree-main"
          onClick={() => onOpen(scenario.id)}
        >
          <span className="artifact-id">{scenario.id}</span>
          <span className="scenario-tree-name">{scenario.name}</span>
          <span className="scenario-tree-goal">{scenario.goalId ?? t('editors.noGoal')}</span>
          {children.length > 0 && (
            <span className="scenario-tree-count">
              {t('scenarioHierarchy.childCount', { count: children.length })}
            </span>
          )}
        </button>

        <button
          type="button"
          className="button button-outline button-small"
          onClick={() => onAddSub(scenario.id)}
        >
          + {t('scenarioHierarchy.addSubScenario')}
        </button>
      </div>

      {!isCollapsed && children.length > 0 && (
        <ul>
          {children.map((child) => (
            <ScenarioTreeItem
              key={child.scenario.id}
              node={child}
              depth={depth + 1}
              collapsed={collapsed}
              onToggle={onToggle}
              onOpen={onOpen}
              onAddSub={onAddSub}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export function ScenarioHierarchy({ project }: { project: Project }) {
  const { t } = useTranslation()
  const createArtifact = useProjectStore((state) => state.createArtifact)
  const createSubScenario = useProjectStore((state) => state.createSubScenario)
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const forest = scenarioForest(project)

  const toggle = (id: string): void => {
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="scenario-hierarchy">
      <div className="scenario-hierarchy-toolbar">
        <p className="hint">{t('scenarioHierarchy.hint')}</p>
        <button
          type="button"
          className="button button-outline button-small"
          onClick={() => createArtifact('scenario')}
        >
          + {t('scenarioHierarchy.rootScenario')}
        </button>
      </div>

      {forest.length === 0 ? (
        <div className="card empty-card">
          <h2>{t('scenarioHierarchy.emptyTitle')}</h2>
          <p>{t('scenarioHierarchy.emptyHint')}</p>
        </div>
      ) : (
        <ul className="scenario-tree">
          {forest.map((node) => (
            <ScenarioTreeItem
              key={node.scenario.id}
              node={node}
              depth={0}
              collapsed={collapsed}
              onToggle={toggle}
              onOpen={openArtifact}
              onAddSub={createSubScenario}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
