import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Background, Controls, MiniMap, ReactFlow, ReactFlowProvider, useNodesState, useReactFlow, type Connection, type Edge } from '@xyflow/react'
import type { Project } from '@prometheus/core'
import { useProjectStore } from '../../store/projectStore'
import { GraphNode, type GraphFlowNode, type GraphTone } from './GraphNode'
import type {
  CouplingLayoutEdge,
  CouplingLayoutNode,
  CouplingNodeKind
} from './couplingLayout'
import { isSelectionGesture, selectedPositions } from './multiSelect'
import {
  ArtifactContextMenu,
  type ArtifactContextMenuTarget,
  type RenamableKind
} from './ArtifactContextMenu'
import { CanvasContextMenu } from './CanvasContextMenu'
import {
  applyConnection,
  connectorKind,
  resolveConnection
} from '../../lib/artifactConnections'
import { artifactNodeOffset } from '../../lib/contextMenu'
import { edgesOnlyDelete, useEdgeSelection } from '../../hooks/useEdgeSelection'
import { edgeEndpointPositions } from '../../lib/edgeSelection'
import { LayoutModeSelect, useLayoutMode } from './LayoutModeSelect'
import type { LayoutMode } from './elkLayout'

const nodeTypes = { graph: GraphNode }

const RENAMABLE_TONES: Partial<Record<GraphTone, RenamableKind>> = {
  role: 'role',
  dataSource: 'dataSource',
  data: 'data'
}

const EDGE_COLORS = {
  roleSource: '#db2777',
  sourceData: '#0ea5e9'
}

function kindOf(tone: GraphTone | undefined): CouplingNodeKind {
  if (tone === 'role') return 'role'
  if (tone === 'dataSource') return 'dataSource'
  return 'data'
}

async function computeCouplingLayout(
  nodes: CouplingLayoutNode[],
  edges: CouplingLayoutEdge[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  const { layoutCouplingGraph } = await import('./couplingLayout')
  return layoutCouplingGraph(nodes, edges, mode)
}

function DataCouplingDiagramContent({ project }: { project: Project }) {
  const { t } = useTranslation()
  const { screenToFlowPosition } = useReactFlow()
  const [roleFilter, setRoleFilter] = useState('all')
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const setDiagramPositions = useProjectStore((state) => state.setDiagramPositions)
  const replaceDiagramLayout = useProjectStore((state) => state.replaceDiagramLayout)
  const createNamedArtifact = useProjectStore((state) => state.createNamedArtifact)
  const updateArtifact = useProjectStore((state) => state.updateArtifact)

  const roles = project.specification.roles
  const savedLayout = project.layout.dataCouplingDiagram

  const graph = useMemo(() => {
    const shownRoles =
      roleFilter === 'all' ? roles : roles.filter((role) => role.id === roleFilter)
    const positioned = new Set(Object.keys(savedLayout))
    const sourceIds = new Set(shownRoles.flatMap((role) => role.dataSourceIds))
    const sources = project.architecture.dataSources.filter(
      (source) => sourceIds.has(source.id) || positioned.has(source.id)
    )
    const dataIds = new Set(sources.flatMap((source) => source.dataIds))
    const data = project.specification.data.filter(
      (descriptor) => dataIds.has(descriptor.id) || positioned.has(descriptor.id)
    )

    const nodes: GraphFlowNode[] = [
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
          meta: [`${role.dataSourceIds.length} data sources`]
        }
      })),
      ...sources.map((source) => ({
        id: source.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: source.name,
          subtitle: `${source.kind} · ${source.technology || 'no technology'}`,
          badge: source.id,
          tone: 'dataSource' as const,
          shape: 'database' as const,
          meta: [`${source.dataIds.length} data`]
        }
      })),
      ...data.map((descriptor) => ({
        id: descriptor.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: descriptor.name,
          subtitle: `${descriptor.kind} data`,
          badge: descriptor.id,
          tone: 'data' as const,
          shape: 'cube' as const
        }
      }))
    ]

    const edges: Edge[] = []
    const seen = new Set<string>()
    const addEdge = (source: string, target: string, color: string): void => {
      const key = `${source}->${target}`
      if (seen.has(key)) return
      seen.add(key)
      edges.push({
        id: key,
        source,
        target,
        sourceHandle: 's-right',
        targetHandle: 't-left',
        type: 'straight',
        style: { stroke: color, strokeWidth: 1.6 }
      })
    }

    for (const role of shownRoles) {
      for (const sourceId of role.dataSourceIds) {
        if (sourceIds.has(sourceId)) addEdge(role.id, sourceId, EDGE_COLORS.roleSource)
      }
    }
    for (const source of sources) {
      for (const dataId of source.dataIds) {
        if (dataIds.has(dataId)) addEdge(source.id, dataId, EDGE_COLORS.sourceData)
      }
    }

    return {
      nodes,
      edges,
      layoutNodes: nodes.map((node) => ({
        id: node.id,
        kind: kindOf(node.data.tone)
      })),
      layoutEdges: edges.map((edge) => ({ source: edge.source, target: edge.target }))
    }
  }, [project, roleFilter, roles, savedLayout])

  const { edges: displayEdges, onEdgesChange } = useEdgeSelection(graph.edges)

  const layoutSignature = `${roleFilter}|${graph.layoutNodes
    .map((node) => node.id)
    .join(',')}|${graph.layoutEdges.map((edge) => `${edge.source}>${edge.target}`).join(',')}`

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [layoutReady, setLayoutReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [nodes, setNodes, onNodesChange] = useNodesState<GraphFlowNode>([])
  const [layoutMode, setLayoutMode] = useLayoutMode('dataCouplingDiagram')
  const [contextMenu, setContextMenu] = useState<ArtifactContextMenuTarget | null>(null)
  const [canvasMenu, setCanvasMenu] = useState<{
    x: number
    y: number
    flowX: number
    flowY: number
  } | null>(null)
  const [connectHintAt, setConnectHintAt] = useState<number | null>(null)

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
    void computeCouplingLayout(graph.layoutNodes, graph.layoutEdges)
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

  const onNodeDragStop = useCallback(
    (_event: unknown, node: GraphFlowNode) => {
      const positions = selectedPositions(nodes)
      if (Object.keys(positions).length === 0) {
        positions[node.id] = node.position
      }
      setDiagramPositions('dataCouplingDiagram', positions)
    },
    [nodes, setDiagramPositions]
  )

  useEffect(() => {
    if (connectHintAt === null) return
    const timer = setTimeout(() => setConnectHintAt(null), 3000)
    return () => clearTimeout(timer)
  }, [connectHintAt])

  const resolveEdge = useCallback(
    (sourceId: string, targetId: string) => {
      const source = nodes.find((node) => node.id === sourceId)
      const target = nodes.find((node) => node.id === targetId)
      const current = useProjectStore.getState().project
      if (!source || !target || !current) return null
      const sourceKind = connectorKind(source.data.tone)
      const targetKind = connectorKind(target.data.tone)
      if (!sourceKind || !targetKind) return null
      return {
        project: current,
        resolved: resolveConnection(
          'dataCouplingDiagram',
          { kind: sourceKind, id: source.id },
          { kind: targetKind, id: target.id }
        )
      }
    },
    [nodes]
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return
      const result = resolveEdge(connection.source, connection.target)
      if (!result?.resolved) {
        setConnectHintAt(Date.now())
        return
      }
      applyConnection(result.resolved, 'add', result.project, updateArtifact)
    },
    [resolveEdge, updateArtifact]
  )

  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      setDiagramPositions(
        'dataCouplingDiagram',
        edgeEndpointPositions(deleted, nodes)
      )
      for (const edge of deleted) {
        const result = resolveEdge(edge.source, edge.target)
        if (result?.resolved) {
          applyConnection(result.resolved, 'remove', result.project, updateArtifact)
        }
      }
    },
    [nodes, resolveEdge, setDiagramPositions, updateArtifact]
  )

  const autoArrange = async (): Promise<void> => {
    setBusy(true)
    try {
      const computed = await computeCouplingLayout(
        graph.layoutNodes,
        graph.layoutEdges,
        layoutMode
      )
      const next: Record<string, { x: number; y: number }> = {}
      for (const node of graph.layoutNodes) {
        next[node.id] = computed.get(node.id) ?? { x: 0, y: 0 }
      }
      setPositions(next)
      replaceDiagramLayout('dataCouplingDiagram', { ...savedLayout, ...next })
      setNodes((current) =>
        current.map((node) => ({
          ...node,
          position: next[node.id] ?? node.position
        }))
      )
    } finally {
      setBusy(false)
    }
  }

  if (roles.length === 0 || project.architecture.dataSources.length === 0) {
    return (
      <div className="card empty-card">
        <h2>{t('diagrams.dataCoupling.emptyTitle')}</h2>
        <p>{t('diagrams.dataCoupling.emptyHint')}</p>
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
            <i className="legend-line" style={{ background: EDGE_COLORS.roleSource }} />{' '}
            role–source
          </span>
          <span>
            <i className="legend-line" style={{ background: EDGE_COLORS.sourceData }} />{' '}
            source–data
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
            onEdgesDelete={onEdgesDelete}
            onEdgesChange={onEdgesChange}
            deleteKeyCode={['Backspace', 'Delete']}
            onBeforeDelete={edgesOnlyDelete}
            onNodeContextMenu={(event, node) => {
              event.preventDefault()
              setCanvasMenu(null)
              const kind = node.data.tone
                ? RENAMABLE_TONES[node.data.tone]
                : undefined
              if (!kind) return
              setContextMenu({
                kind,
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
            nodesConnectable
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
          kinds={['role', 'dataSource', 'data']}
          onClose={() => setCanvasMenu(null)}
          onCreate={(kind, name) => {
            const offset = artifactNodeOffset(kind)
            createNamedArtifact(kind, name, 'dataCouplingDiagram', {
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

export function DataCouplingDiagram({ project }: { project: Project }) {
  return (
    <ReactFlowProvider>
      <DataCouplingDiagramContent project={project} />
    </ReactFlowProvider>
  )
}
