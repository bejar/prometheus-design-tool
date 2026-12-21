import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge
} from '@xyflow/react'
import type { Project } from '@prometheus/core'
import { useProjectStore } from '../../store/projectStore'
import {
  GraphNode,
  handlesFor,
  type GraphFlowNode,
  type GraphTone
} from './GraphNode'
import type { RoleLayoutEdge, RoleLayoutNode, RoleLayoutNodeKind } from './roleLayout'
import { isSelectionGesture, selectedPositions } from './multiSelect'
import {
  ArtifactContextMenu,
  type ArtifactContextMenuTarget
} from './ArtifactContextMenu'
import { CanvasContextMenu } from './CanvasContextMenu'
import { resolveRoleConnection, type RoleConnection } from '../../lib/roleConnections'
import { artifactNodeOffset } from '../../lib/contextMenu'
import { edgesOnlyDelete, useEdgeSelection } from '../../hooks/useEdgeSelection'
import { edgeEndpointPositions } from '../../lib/edgeSelection'
import { LayoutModeSelect, useLayoutMode } from './LayoutModeSelect'
import type { LayoutMode } from './elkLayout'

const nodeTypes = { graph: GraphNode }

const EDGE_COLORS = {
  goal: '#6366f1',
  perception: '#0ea5e9',
  action: '#f59e0b'
}

function kindOf(tone: GraphTone | undefined): RoleLayoutNodeKind {
  if (tone === 'actor') return 'actor'
  if (tone === 'role') return 'role'
  if (tone === 'goal') return 'goal'
  if (tone === 'perception') return 'perception'
  return 'action'
}

function sizeOfTone(tone: GraphTone | undefined): { width: number; height: number } {
  return kindOf(tone) === 'role'
    ? { width: 200, height: 80 }
    : { width: 160, height: 160 }
}

async function computeRoleLayout(
  nodes: RoleLayoutNode[],
  edges: RoleLayoutEdge[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  const { layoutRoleGraph } = await import('./roleLayout')
  return layoutRoleGraph(nodes, edges, mode)
}

function RoleDiagramContent({ project }: { project: Project }) {
  const { t } = useTranslation()
  const { screenToFlowPosition, fitView } = useReactFlow()
  const [roleFilter, setRoleFilter] = useState('all')
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const createNamedArtifact = useProjectStore((state) => state.createNamedArtifact)
  const updateArtifact = useProjectStore((state) => state.updateArtifact)
  const setDiagramPositions = useProjectStore((state) => state.setDiagramPositions)
  const replaceDiagramLayout = useProjectStore((state) => state.replaceDiagramLayout)

  const roles = project.specification.roles
  const savedLayout = project.layout.roleDiagram

  const graph = useMemo(() => {
    const shownRoles =
      roleFilter === 'all' ? roles : roles.filter((role) => role.id === roleFilter)
    const positioned = new Set(Object.keys(savedLayout))

    const goalIds = new Set(shownRoles.flatMap((role) => role.goalIds))
    const perceptionIds = new Set(shownRoles.flatMap((role) => role.perceptionIds))
    const actionIds = new Set(shownRoles.flatMap((role) => role.actionIds))

    const goals = project.specification.goals.filter(
      (goal) => goalIds.has(goal.id) || positioned.has(goal.id)
    )
    const perceptions = project.specification.perceptions.filter(
      (perception) => perceptionIds.has(perception.id) || positioned.has(perception.id)
    )
    const actions = project.specification.actions.filter(
      (action) => actionIds.has(action.id) || positioned.has(action.id)
    )

    const boundary = [
      ...perceptions.map((artifact) => ({ kind: 'perception' as const, artifact })),
      ...actions.map((artifact) => ({ kind: 'action' as const, artifact }))
    ]

    const boundaryActorIds = new Set(
      [...perceptions.map((item) => item.actorId), ...actions.map((item) => item.actorId)].filter(
        (id): id is string => Boolean(id)
      )
    )
    const shownActors =
      roleFilter === 'all'
        ? project.specification.actors
        : project.specification.actors.filter(
            (actor) => boundaryActorIds.has(actor.id) || positioned.has(actor.id)
          )

    const nodes: GraphFlowNode[] = [
      ...shownActors.map((actor) => ({
        id: actor.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: actor.name,
          badge: actor.id,
          tone: 'actor' as const,
          shape: 'stickman' as const
        }
      })),
      ...boundary.map(({ kind, artifact }) => ({
        id: artifact.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: artifact.name,
          subtitle:
            kind === 'perception'
              ? `Perception · ${artifact.externalSystem || 'no external system'}`
              : `Action · ${artifact.externalSystem || 'no external system'}`,
          badge: artifact.id,
          tone: kind,
          shape: kind === 'perception' ? ('star' as const) : ('banner' as const),
          meta: [`${artifact.dataIds.length} data`]
        }
      })),
      ...shownRoles.map((role) => ({
        id: role.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: role.name,
          subtitle: `${role.scenarioIds.length} scenarios`,
          badge: role.id,
          tone: 'role' as const,
          shape: 'roleRect' as const,
          meta: [
            `${role.goalIds.length} goals`,
            `${role.perceptionIds.length + role.actionIds.length} boundary`
          ]
        }
      })),
      ...goals.map((goal) => ({
        id: goal.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: goal.name,
          subtitle: `${goal.type} goal`,
          badge: goal.id,
          tone: 'goal' as const,
          shape: 'circle' as const
        }
      }))
    ]

    const edgeSpecs: Array<{ source: string; target: string; color: string }> = []
    const seen = new Set<string>()
    const addEdge = (source: string, target: string, color: string): void => {
      const key = `${source}->${target}`
      if (seen.has(key)) return
      seen.add(key)
      edgeSpecs.push({ source, target, color })
    }

    for (const role of shownRoles) {
      for (const goalId of role.goalIds) addEdge(role.id, goalId, EDGE_COLORS.goal)
      for (const perceptionId of role.perceptionIds) {
        addEdge(perceptionId, role.id, EDGE_COLORS.perception)
      }
      for (const actionId of role.actionIds) {
        addEdge(actionId, role.id, EDGE_COLORS.action)
      }
    }

    for (const actor of shownActors) {
      for (const perception of perceptions) {
        if (perception.actorId === actor.id) {
          addEdge(actor.id, perception.id, '#ec4899')
        }
      }
      for (const action of actions) {
        if (action.actorId === actor.id) {
          addEdge(actor.id, action.id, '#f59e0b')
        }
      }
    }

    return {
      nodes,
      edgeSpecs,
      layoutNodes: nodes.map((node) => ({
        id: node.id,
        kind: kindOf(node.data.tone)
      })),
      layoutEdges: edgeSpecs.map((edge) => ({
        source: edge.source,
        target: edge.target
      }))
    }
  }, [project, roleFilter, roles, savedLayout])

  const layoutSignature = `${roleFilter}|${graph.layoutNodes
    .map((node) => node.id)
    .join(',')}|${graph.layoutEdges.map((edge) => `${edge.source}>${edge.target}`).join(',')}`

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [layoutReady, setLayoutReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [nodes, setNodes, onNodesChange] = useNodesState<GraphFlowNode>([])
  const [contextMenu, setContextMenu] = useState<ArtifactContextMenuTarget | null>(null)
  const [connectHintAt, setConnectHintAt] = useState<number | null>(null)
  const [layoutMode, setLayoutMode] = useLayoutMode('roleDiagram')
  const [canvasMenu, setCanvasMenu] = useState<{
    x: number
    y: number
    flowX: number
    flowY: number
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    if (nodes.length === 0) setLayoutReady(false)

    const missing = graph.layoutNodes.some((node) => !savedLayout[node.id])
    if (!missing) {
      const next: Record<string, { x: number; y: number }> = {}
      for (const node of graph.layoutNodes) {
        const saved = savedLayout[node.id]
        if (saved) next[node.id] = saved
      }
      setPositions(next)
      setLayoutReady(true)
      return
    }

    setBusy(true)
    void computeRoleLayout(graph.layoutNodes, graph.layoutEdges)
      .then((computed) => {
        if (cancelled) return
        const next: Record<string, { x: number; y: number }> = {}
        for (const node of graph.layoutNodes) {
          next[node.id] = savedLayout[node.id] ?? computed.get(node.id) ?? { x: 0, y: 0 }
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
    // Layout only when the visible graph changes; drags update nodes directly.
  }, [layoutSignature])

  useEffect(() => {
    if (!layoutReady) return
    setNodes((current) => {
      const byId = new Map(current.map((node) => [node.id, node]))
      return graph.nodes.map((node) => {
        const existing = byId.get(node.id)
        return {
          ...node,
          position:
            existing?.position ??
            positions[node.id] ??
            savedLayout[node.id] ?? { x: 0, y: 0 },
          measured: existing?.measured
        }
      })
    })
  }, [graph, layoutReady, positions, savedLayout, setNodes])

  useEffect(() => {
    if (connectHintAt === null) return
    const timer = setTimeout(() => setConnectHintAt(null), 3000)
    return () => clearTimeout(timer)
  }, [connectHintAt])

  const edges = useMemo<Edge[]>(() => {
    const byId = new Map(nodes.map((node) => [node.id, node]))
    const result: Edge[] = []

    for (const spec of graph.edgeSpecs) {
      const source = byId.get(spec.source)
      const target = byId.get(spec.target)
      if (!source || !target) continue
      result.push({
        id: `${spec.source}->${spec.target}`,
        source: spec.source,
        target: spec.target,
        ...handlesFor(
          source.position,
          target.position,
          sizeOfTone(source.data.tone),
          sizeOfTone(target.data.tone)
        ),
        type: 'straight',
        style: { stroke: spec.color, strokeWidth: 1.6 }
      })
    }

    return result
  }, [graph.edgeSpecs, nodes])

  const { edges: displayEdges, onEdgesChange } = useEdgeSelection(edges)

  const onNodeDragStop = useCallback(
    (_event: unknown, node: GraphFlowNode) => {
      const positions = selectedPositions(nodes)
      if (Object.keys(positions).length === 0) {
        positions[node.id] = node.position
      }
      setDiagramPositions('roleDiagram', positions)
    },
    [nodes, setDiagramPositions]
  )

  const applyConnection = useCallback(
    (resolved: RoleConnection, mode: 'add' | 'remove') => {
      const current = useProjectStore.getState().project
      if (!current) return

      if (resolved.type === 'actorPerception') {
        const perception = current.specification.perceptions.find(
          (item) => item.id === resolved.perceptionId
        )
        if (!perception) return
        if (mode === 'add') {
          updateArtifact('perception', perception.id, { actorId: resolved.actorId })
        } else if (perception.actorId === resolved.actorId) {
          updateArtifact('perception', perception.id, { actorId: null })
        }
        return
      }

      if (resolved.type === 'actorAction') {
        const action = current.specification.actions.find(
          (item) => item.id === resolved.actionId
        )
        if (!action) return
        if (mode === 'add') {
          updateArtifact('action', action.id, { actorId: resolved.actorId })
        } else if (action.actorId === resolved.actorId) {
          updateArtifact('action', action.id, { actorId: null })
        }
        return
      }

      const role = current.specification.roles.find((item) => item.id === resolved.roleId)
      if (!role) return

      if (resolved.type === 'roleGoal') {
        const goalIds =
          mode === 'add'
            ? [...new Set([...role.goalIds, resolved.goalId])]
            : role.goalIds.filter((id) => id !== resolved.goalId)
        updateArtifact('role', role.id, { goalIds })
      } else if (resolved.type === 'rolePerception') {
        const perceptionIds =
          mode === 'add'
            ? [...new Set([...role.perceptionIds, resolved.perceptionId])]
            : role.perceptionIds.filter((id) => id !== resolved.perceptionId)
        updateArtifact('role', role.id, { perceptionIds })
      } else {
        const actionIds =
          mode === 'add'
            ? [...new Set([...role.actionIds, resolved.actionId])]
            : role.actionIds.filter((id) => id !== resolved.actionId)
        updateArtifact('role', role.id, { actionIds })
      }
    },
    [updateArtifact]
  )

  const connectionFor = useCallback(
    (sourceId: string, targetId: string): RoleConnection | null => {
      const source = nodes.find((node) => node.id === sourceId)
      const target = nodes.find((node) => node.id === targetId)
      if (!source || !target) return null
      return resolveRoleConnection(
        { kind: kindOf(source.data.tone), id: source.id },
        { kind: kindOf(target.data.tone), id: target.id }
      )
    },
    [nodes]
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return
      const resolved = connectionFor(connection.source, connection.target)
      if (!resolved) {
        setConnectHintAt(Date.now())
        return
      }
      applyConnection(resolved, 'add')
    },
    [applyConnection, connectionFor]
  )

  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      setDiagramPositions('roleDiagram', edgeEndpointPositions(deleted, nodes))
      for (const edge of deleted) {
        const resolved = connectionFor(edge.source, edge.target)
        if (resolved) applyConnection(resolved, 'remove')
      }
    },
    [applyConnection, connectionFor, nodes, setDiagramPositions]
  )

  const autoArrange = async (): Promise<void> => {
    setBusy(true)
    try {
      const computed = await computeRoleLayout(graph.layoutNodes, graph.layoutEdges, layoutMode)
      const next: Record<string, { x: number; y: number }> = {}
      for (const node of graph.layoutNodes) {
        next[node.id] = computed.get(node.id) ?? { x: 0, y: 0 }
      }
      setPositions(next)
      replaceDiagramLayout('roleDiagram', { ...savedLayout, ...next })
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

  if (roles.length === 0) {
    return (
      <div className="card empty-card">
        <h2>{t('diagrams.role.emptyTitle')}</h2>
        <p>{t('diagrams.role.emptyHint')}</p>
      </div>
    )
  }

  return (
    <div className="diagram-block">
      <div className="diagram-controls">
        <div className="diagram-controls-left">
          <label className="inline-field">
            <span>{t('artifacts.role.one')}</span>
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="all">{t('common.allRoles')}</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.id} · {role.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="button button-outline button-small"
            onClick={() => void autoArrange()}
            disabled={busy}
          >
            {busy ? t('common.arranging') : t('common.autoArrange')}
          </button>
          <LayoutModeSelect value={layoutMode} onChange={setLayoutMode} />
        </div>

        <div className="diagram-legend">
          <span>
            <i className="legend-line" style={{ background: EDGE_COLORS.goal }} />{' '}
            {t('artifacts.role.one')}–{t('artifacts.goal.one')}
          </span>
          <span>
            <i className="legend-line" style={{ background: EDGE_COLORS.perception }} />{' '}
            {t('artifacts.role.one')}–{t('artifacts.perception.one')}
          </span>
          <span>
            <i className="legend-line" style={{ background: EDGE_COLORS.action }} />{' '}
            {t('artifacts.role.one')}–{t('artifacts.action.one')}
          </span>
          <span>
            <i className="legend-line" style={{ background: '#ec4899' }} />{' '}
            {t('artifacts.actor.one')}–{t('artifacts.perception.one')}
          </span>
          <span>
            <i className="legend-line" style={{ background: '#f59e0b' }} />{' '}
            {t('artifacts.actor.one')}–{t('artifacts.action.one')}
          </span>
          <span className="selection-hint">
            {t('common.selectionHint')}
          </span>
          {connectHintAt !== null && (
            <span className="hint">{t('diagrams.invalidConnection')}</span>
          )}
        </div>
      </div>

      <div className="diagram-canvas diagram-canvas-tall">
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
                kind: kindOf(node.data.tone),
                artifactId: node.data.badge ?? node.id,
                name: node.data.title,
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
                flowX: flow.x,
                flowY: flow.y
              })
            }}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            connectionRadius={24}
            nodesConnectable={false}
            elementsSelectable
            multiSelectionKeyCode={['Shift', 'Control', 'Meta']}
            onNodeClick={(event, node) => {
              if (isSelectionGesture(event)) return
              openArtifact(node.id)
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
        <CanvasContextMenu
          position={canvasMenu}
          kinds={['role', 'goal', 'perception', 'action', 'actor']}
          onClose={() => setCanvasMenu(null)}
          onCreate={(kind, name) => {
            const offset = artifactNodeOffset(kind)
            createNamedArtifact(kind, name, 'roleDiagram', {
              x: canvasMenu.flowX - offset.x,
              y: canvasMenu.flowY - offset.y
            })
            setRoleFilter('all')
          }}
        />
      )}
    </div>
  )
}

export function RoleDiagram({ project }: { project: Project }) {
  return (
    <ReactFlowProvider>
      <RoleDiagramContent project={project} />
    </ReactFlowProvider>
  )
}
