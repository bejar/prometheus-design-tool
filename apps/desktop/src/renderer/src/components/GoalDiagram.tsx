import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Edge,
  type Connection,
  type Node,
  type NodeProps
} from '@xyflow/react'
import type { Goal, Project, TreeLayoutNode } from '@prometheus/core'
import { useProjectStore } from '../store/projectStore'
import { isSelectionGesture, selectedPositions } from './diagrams/multiSelect'
import { canSetGoalParent } from '../lib/goalGraph'
import { edgesOnlyDelete, useEdgeSelection } from '../hooks/useEdgeSelection'
import {
  ArtifactContextMenu,
  type ArtifactContextMenuTarget
} from './diagrams/ArtifactContextMenu'
import { GoalCanvasContextMenu } from './diagrams/GoalCanvasContextMenu'
import { LayoutModeSelect, useLayoutMode } from './diagrams/LayoutModeSelect'
import type { LayoutMode } from './diagrams/elkLayout'

async function computeGoalLayout(
  nodes: TreeLayoutNode[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  const { layoutGoalGraph } = await import('./diagrams/goalLayout')
  return layoutGoalGraph(nodes, mode)
}

interface GoalNodeData extends Record<string, unknown> {
  goal: Goal
  childCount: number
  scenarioCount: number
}

type GoalFlowNode = Node<GoalNodeData, 'goal'>

function GoalNode({ data, selected }: NodeProps<GoalFlowNode>) {
  const goal = data.goal
  return (
    <div
      className={`goal-node goal-node-circle goal-node-${goal.type} ${
        selected ? 'is-selected' : ''
      }`}
      title={`${goal.id} · ${goal.name}`}
    >
      <Handle type="target" position={Position.Top} />
      <div className="goal-node-top">
        <span className="artifact-id">{goal.id}</span>
        <span className="goal-type">{goal.type}</span>
      </div>
      <strong className="goal-node-name">{goal.name}</strong>
      <div className="goal-node-meta">
        <span>{data.childCount} subgoals</span>
        <span>{data.scenarioCount} scenarios</span>
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  )
}

const nodeTypes = { goal: GoalNode }

function GoalDiagramContent({ project }: { project: Project }) {
  const { t } = useTranslation()
  const { screenToFlowPosition, fitView } = useReactFlow()
  const selectArtifact = useProjectStore((state) => state.selectArtifact)
  const updateArtifact = useProjectStore((state) => state.updateArtifact)
  const setDiagramPositions = useProjectStore((state) => state.setDiagramPositions)
  const replaceDiagramLayout = useProjectStore((state) => state.replaceDiagramLayout)

  const goals = project.specification.goals
  const savedLayout = project.layout.goalDiagram
  const layoutSignature = goals
    .map((goal) => `${goal.id}:${goal.parentId ?? ''}`)
    .join('|')

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [layoutReady, setLayoutReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [nodes, setNodes, onNodesChange] = useNodesState<GoalFlowNode>([])
  const [contextMenu, setContextMenu] = useState<ArtifactContextMenuTarget | null>(null)
  const [connectHintAt, setConnectHintAt] = useState<number | null>(null)
  const [layoutMode, setLayoutMode] = useLayoutMode('goalDiagram')
  const [canvasMenu, setCanvasMenu] = useState<{
    x: number
    y: number
    flowX: number
    flowY: number
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    if (nodes.length === 0) setLayoutReady(false)

    const fromFile = project.layout.goalDiagram
    const missing = goals.some((goal) => !fromFile[goal.id])

    if (!missing) {
      const next: Record<string, { x: number; y: number }> = {}
      for (const goal of goals) {
        const saved = fromFile[goal.id]
        if (saved) next[goal.id] = saved
      }
      setPositions(next)
      setLayoutReady(true)
      return
    }

    setBusy(true)
    void computeGoalLayout(goals)
      .then((computed) => {
        if (cancelled) return
        const next: Record<string, { x: number; y: number }> = {}
        for (const goal of goals) {
          next[goal.id] =
            fromFile[goal.id] ?? computed.get(goal.id) ?? { x: 0, y: 0 }
        }
        setPositions(next)
        setLayoutReady(true)
      })
      .finally(() => {
        if (!cancelled) setBusy(false)
      })

    return () => {
      cancelled = true
    }
    // Layout only when the goal structure changes; drags update nodes directly.
  }, [layoutSignature])

  const { childCounts, scenarioCounts } = useMemo(() => {
    const childCounts = new Map<string, number>()
    for (const goal of goals) {
      if (goal.parentId) {
        childCounts.set(goal.parentId, (childCounts.get(goal.parentId) ?? 0) + 1)
      }
    }

    const scenarioCounts = new Map<string, number>()
    for (const scenario of project.specification.scenarios) {
      for (const goalId of [scenario.goalId, ...scenario.relatedGoalIds]) {
        if (!goalId) continue
        scenarioCounts.set(goalId, (scenarioCounts.get(goalId) ?? 0) + 1)
      }
    }

    return { childCounts, scenarioCounts }
  }, [goals, project.specification.scenarios])

  useEffect(() => {
    if (!layoutReady) return
    setNodes((current) => {
      const byId = new Map(current.map((node) => [node.id, node]))
      return goals.map((goal) => {
        const existing = byId.get(goal.id)
        return {
          id: goal.id,
          type: 'goal' as const,
          position:
            existing?.position ??
            positions[goal.id] ??
            savedLayout[goal.id] ?? { x: 0, y: 0 },
          measured: existing?.measured,
          data: {
            goal,
            childCount: childCounts.get(goal.id) ?? 0,
            scenarioCount: scenarioCounts.get(goal.id) ?? 0
          }
        }
      })
    })
  }, [goals, layoutReady, positions, savedLayout, childCounts, setNodes])

  useEffect(() => {
    if (connectHintAt === null) return
    const timer = setTimeout(() => setConnectHintAt(null), 3000)
    return () => clearTimeout(timer)
  }, [connectHintAt])

  const edges = useMemo<Edge[]>(() => {
    const goalIds = new Set(goals.map((goal) => goal.id))
    return goals
      .filter((goal) => goal.parentId && goalIds.has(goal.parentId))
      .map((goal) => ({
        id: `${goal.parentId}->${goal.id}`,
        source: goal.parentId as string,
        target: goal.id,
        type: 'straight',
        markerEnd: { type: MarkerType.ArrowClosed, color: '#a5b4fc' },
        style: { stroke: '#a5b4fc', strokeWidth: 1.5 }
      }))
  }, [goals])

  const { edges: displayEdges, onEdgesChange } = useEdgeSelection(edges)

  const onNodeDragStop = useCallback(
    (_event: unknown, node: GoalFlowNode) => {
      const positions = selectedPositions(nodes)
      if (Object.keys(positions).length === 0) {
        positions[node.id] = node.position
      }
      setDiagramPositions('goalDiagram', positions)
    },
    [nodes, setDiagramPositions]
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      const { source, target } = connection
      if (!source || !target || source === target) return
      if (!canSetGoalParent(goals, target, source)) {
        setConnectHintAt(Date.now())
        return
      }
      updateArtifact('goal', target, { parentId: source })
    },
    [goals, updateArtifact]
  )

  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      for (const edge of deleted) {
        const target = project.specification.goals.find(
          (goal) => goal.id === edge.target
        )
        if (target && target.parentId === edge.source) {
          updateArtifact('goal', target.id, { parentId: null })
        }
      }
    },
    [project.specification.goals, updateArtifact]
  )

  const autoArrange = async (): Promise<void> => {
    setBusy(true)
    try {
      const computed = await computeGoalLayout(goals, layoutMode)
      const next: Record<string, { x: number; y: number }> = {}
      for (const goal of goals) {
        next[goal.id] = computed.get(goal.id) ?? { x: 0, y: 0 }
      }
      setPositions(next)
      replaceDiagramLayout('goalDiagram', next)
      setNodes((current) =>
        current.map((node) => ({
          ...node,
          position: next[node.id] ?? node.position
        }))
      )
      window.requestAnimationFrame(() => {
        void fitView({ padding: 0.2 })
      })
    } finally {
      setBusy(false)
    }
  }

  if (goals.length === 0) {
    return (
      <div className="card empty-card">
        <h2>{t('diagrams.goal.emptyTitle')}</h2>
        <p>{t('diagrams.goal.emptyHint')}</p>
      </div>
    )
  }

  return (
    <div className="diagram-block">
      <div className="diagram-controls">
        <button
          type="button"
          className="button button-outline button-small"
          onClick={() => void autoArrange()}
          disabled={busy}
        >
          {busy ? t('common.arranging') : t('common.autoArrange')}
        </button>
        <LayoutModeSelect value={layoutMode} onChange={setLayoutMode} />
        <span className="hint">
          Drag nodes to adjust. Positions are saved in the project; Auto-arrange
          recomputes them.
        </span>
        <span className="selection-hint">
          {t('common.selectionHint')}
        </span>
        {connectHintAt !== null && (
          <span className="hint">{t('diagrams.goal.invalidParent')}</span>
        )}
      </div>

      <div className="goal-diagram">
        {nodes.length === 0 ? (
          <div className="diagram-loading">{t('diagrams.computingLayout')}</div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={displayEdges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onNodeDragStop={onNodeDragStop}
            onConnect={onConnect}
            onEdgesChange={onEdgesChange}
            onEdgesDelete={onEdgesDelete}
            deleteKeyCode={['Backspace', 'Delete']}
            onBeforeDelete={edgesOnlyDelete}
            onNodeContextMenu={(event, node) => {
              event.preventDefault()
              setCanvasMenu(null)
              setContextMenu({
                kind: 'goal',
                artifactId: node.id,
                name: node.data.goal.name,
                x: event.clientX,
                y: event.clientY
              })
            }}
            onPaneContextMenu={(event) => {
              event.preventDefault()
              setContextMenu(null)
              const flow = screenToFlowPosition({
                x: event.clientX,
                y: event.clientY
              })
              setCanvasMenu({
                x: event.clientX,
                y: event.clientY,
                flowX: flow.x - 80,
                flowY: flow.y - 80
              })
            }}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            nodesConnectable
            elementsSelectable
            multiSelectionKeyCode={['Shift', 'Control', 'Meta']}
            onNodeClick={(event, node) => {
              if (isSelectionGesture(event)) return
              selectArtifact(node.id)
            }}
          >
            <Background gap={18} color="#e2e8f0" />
            <Controls showInteractive={false} />
            <MiniMap
              pannable
              zoomable
              nodeColor="#c7d2fe"
              maskColor="rgba(246,247,251,0.7)"
            />
          </ReactFlow>
        )}
      </div>
      {contextMenu && (
        <ArtifactContextMenu
          target={contextMenu}
          onClose={() => setContextMenu(null)}
          deletable
        />
      )}
      {canvasMenu && (
        <GoalCanvasContextMenu
          position={canvasMenu}
          onClose={() => setCanvasMenu(null)}
        />
      )}
    </div>
  )
}

export function GoalDiagram({ project }: { project: Project }) {
  return (
    <ReactFlowProvider>
      <GoalDiagramContent project={project} />
    </ReactFlowProvider>
  )
}
