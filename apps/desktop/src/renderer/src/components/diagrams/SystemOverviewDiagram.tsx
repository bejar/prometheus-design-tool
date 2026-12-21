import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Background, Controls, MiniMap, ReactFlow, useNodesState, type Edge } from '@xyflow/react'
import {
  effectiveActionIds,
  effectivePerceptionIds,
  type Project
} from '@prometheus/core'
import { useProjectStore } from '../../store/projectStore'
import {
  GraphNode,
  handlesFor,
  type GraphFlowNode,
  type GraphTone
} from './GraphNode'
import type {
  SystemOverviewLayoutEdge,
  SystemOverviewLayoutNode,
  SystemOverviewNodeKind
} from './systemOverviewLayout'
import { isSelectionGesture, selectedPositions } from './multiSelect'
import { LayoutModeSelect, useLayoutMode } from './LayoutModeSelect'
import type { LayoutMode } from './elkLayout'

const nodeTypes = { graph: GraphNode }

const EDGE_COLORS = {
  perception: '#0ea5e9',
  action: '#f59e0b',
  protocol: '#8b5cf6',
  dataSource: '#0891b2'
}

interface CategoryToggles {
  perceptions: boolean
  actions: boolean
  protocols: boolean
  dataSources: boolean
}

const DEFAULT_TOGGLES: CategoryToggles = {
  perceptions: true,
  actions: true,
  protocols: true,
  dataSources: true
}

function layoutKind(tone: GraphTone | undefined): SystemOverviewNodeKind {
  if (
    tone === 'perception' ||
    tone === 'action' ||
    tone === 'agent' ||
    tone === 'protocol' ||
    tone === 'dataSource'
  ) {
    return tone
  }
  return 'agent'
}

function dimensionsFor(kind: SystemOverviewNodeKind): {
  width: number
  height: number
} {
  if (kind === 'perception' || kind === 'action' || kind === 'dataSource') {
    return { width: 160, height: 160 }
  }
  if (kind === 'agent') return { width: 200, height: 120 }
  return { width: 200, height: 80 }
}

async function computeLayout(
  nodes: SystemOverviewLayoutNode[],
  edges: SystemOverviewLayoutEdge[],
  mode: LayoutMode = 'hierarchical'
): Promise<Map<string, { x: number; y: number }>> {
  const { layoutSystemOverviewGraph } = await import('./systemOverviewLayout')
  return layoutSystemOverviewGraph(nodes, edges, mode)
}

export function SystemOverviewDiagram({ project }: { project: Project }) {
  const { t } = useTranslation()
  const [toggles, setToggles] = useState<CategoryToggles>(DEFAULT_TOGGLES)
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const setDiagramPositions = useProjectStore((state) => state.setDiagramPositions)
  const replaceDiagramLayout = useProjectStore((state) => state.replaceDiagramLayout)

  const agents = project.architecture.agents
  const savedLayout = project.layout.systemOverviewDiagram

  const graph = useMemo(() => {
    const perceptions = toggles.perceptions ? project.specification.perceptions : []
    const actions = toggles.actions ? project.specification.actions : []
    const protocols = toggles.protocols ? project.architecture.protocols : []
    const dataSources = toggles.dataSources ? project.architecture.dataSources : []
    const roleById = new Map(
      project.specification.roles.map((role) => [role.id, role])
    )

    const agentTypeName = (agentTypeId: string | null): string => {
      if (!agentTypeId) return 'No agent type'
      return (
        project.architecture.agentTypes.find((type) => type.id === agentTypeId)?.name ??
        'Unknown agent type'
      )
    }

    const protocolParticipants = (protocolId: string): string[] => {
      const protocol = project.architecture.protocols.find((item) => item.id === protocolId)
      return protocol ? [...new Set(protocol.agentIds)] : []
    }

    const nodes: GraphFlowNode[] = [
      ...perceptions.map((perception) => ({
        id: perception.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: perception.name,
          subtitle: `Perception · ${perception.externalSystem || 'no external system'}`,
          badge: perception.id,
          tone: 'perception' as const,
          shape: 'star' as const,
          meta: [`${perception.dataIds.length} data`]
        }
      })),
      ...actions.map((action) => ({
        id: action.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: action.name,
          subtitle: `Action · ${action.externalSystem || 'no external system'}`,
          badge: action.id,
          tone: 'action' as const,
          shape: 'banner' as const,
          meta: [`${action.dataIds.length} data`]
        }
      })),
      ...agents.map((agent) => ({
        id: agent.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: agent.name,
          subtitle: agentTypeName(agent.agentTypeId),
          badge: agent.id,
          tone: 'agent' as const,
          shape: 'actor' as const,
          meta: [
            `${agent.roleIds.length} roles`,
            `${
              project.specification.scenarios.filter((scenario) =>
                scenario.agentIds.includes(agent.id)
              ).length
            } scenarios`
          ]
        }
      })),
      ...protocols.map((protocol) => ({
        id: protocol.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: protocol.name,
          subtitle: `${protocol.messages.length} messages`,
          badge: protocol.id,
          tone: 'protocol' as const,
          shape: 'doubleArrow' as const,
          meta: [`${protocolParticipants(protocol.id).length} agents`]
        }
      })),
      ...dataSources.map((dataSource) => ({
        id: dataSource.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: dataSource.name,
          subtitle: `${dataSource.kind} · ${dataSource.technology || 'no technology'}`,
          badge: dataSource.id,
          tone: 'dataSource' as const,
          shape: 'database' as const,
          meta: [`${dataSource.dataIds.length} data`]
        }
      }))
    ]

    const present = new Set(nodes.map((node) => node.id))
    const edgeSpecs: Array<{
      source: string
      target: string
      color: string
      label?: string
    }> = []
    const seen = new Set<string>()
    const addEdge = (
      source: string,
      target: string,
      color: string,
      label?: string
    ): void => {
      if (!present.has(source) || !present.has(target)) return
      const key = `${source}->${target}`
      if (seen.has(key)) return
      seen.add(key)
      edgeSpecs.push({ source, target, color, ...(label ? { label } : {}) })
    }

    for (const agent of agents) {
      for (const perceptionId of effectivePerceptionIds(project, agent)) {
        addEdge(perceptionId, agent.id, EDGE_COLORS.perception)
      }
      for (const actionId of effectiveActionIds(project, agent)) {
        addEdge(actionId, agent.id, EDGE_COLORS.action)
      }

      const rolesBySource = new Map<string, string[]>()
      for (const roleId of agent.roleIds) {
        for (const sourceId of roleById.get(roleId)?.dataSourceIds ?? []) {
          rolesBySource.set(sourceId, [
            ...(rolesBySource.get(sourceId) ?? []),
            roleId
          ])
        }
      }
      for (const [sourceId, roleIds] of rolesBySource) {
        addEdge(agent.id, sourceId, EDGE_COLORS.dataSource, roleIds.join(', '))
      }
    }

    for (const protocol of protocols) {
      for (const agentId of protocolParticipants(protocol.id)) {
        addEdge(agentId, protocol.id, EDGE_COLORS.protocol)
      }
    }

    return {
      nodes,
      edgeSpecs,
      layoutNodes: [
        ...perceptions.map(
          (item): SystemOverviewLayoutNode => ({ id: item.id, kind: 'perception' })
        ),
        ...actions.map(
          (item): SystemOverviewLayoutNode => ({ id: item.id, kind: 'action' })
        ),
        ...agents.map(
          (item): SystemOverviewLayoutNode => ({ id: item.id, kind: 'agent' })
        ),
        ...protocols.map(
          (item): SystemOverviewLayoutNode => ({ id: item.id, kind: 'protocol' })
        ),
        ...dataSources.map(
          (item): SystemOverviewLayoutNode => ({ id: item.id, kind: 'dataSource' })
        )
      ],
      layoutEdges: edgeSpecs.map((edge) => ({
        source: edge.source,
        target: edge.target
      }))
    }
  }, [project, toggles, agents])

  const layoutSignature = `${graph.layoutNodes
    .map((node) => node.id)
    .join(',')}|${graph.layoutEdges.map((edge) => `${edge.source}>${edge.target}`).join(',')}`

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [layoutReady, setLayoutReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [nodes, setNodes, onNodesChange] = useNodesState<GraphFlowNode>([])
  const [layoutMode, setLayoutMode] = useLayoutMode('systemOverviewDiagram')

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
    void computeLayout(graph.layoutNodes, graph.layoutEdges)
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
          dimensionsFor(layoutKind(source.data.tone)),
          dimensionsFor(layoutKind(target.data.tone))
        ),
        type: 'straight',
        ...(spec.label
          ? {
              label: spec.label,
              labelStyle: { fill: '#475467', fontSize: 9 }
            }
          : {}),
        style: { stroke: spec.color, strokeWidth: 1.5 }
      })
    }

    return result
  }, [graph.edgeSpecs, nodes])

  const onNodeDragStop = useCallback(
    (_event: unknown, node: GraphFlowNode) => {
      const positions = selectedPositions(nodes)
      if (Object.keys(positions).length === 0) {
        positions[node.id] = node.position
      }
      setDiagramPositions('systemOverviewDiagram', positions)
    },
    [nodes, setDiagramPositions]
  )

  const autoArrange = async (): Promise<void> => {
    setBusy(true)
    try {
      const computed = await computeLayout(graph.layoutNodes, graph.layoutEdges, layoutMode)
      const next: Record<string, { x: number; y: number }> = {}
      for (const node of graph.layoutNodes) {
        next[node.id] = computed.get(node.id) ?? { x: 0, y: 0 }
      }
      setPositions(next)
      replaceDiagramLayout('systemOverviewDiagram', { ...savedLayout, ...next })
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

  const empty =
    agents.length === 0 &&
    project.specification.perceptions.length === 0 &&
    project.specification.actions.length === 0 &&
    project.architecture.protocols.length === 0 &&
    project.architecture.dataSources.length === 0

  if (empty) {
    return (
      <div className="card empty-card">
        <h2>{t('diagrams.systemOverview.emptyTitle')}</h2>
        <p>{t('diagrams.systemOverview.emptyHint')}</p>
      </div>
    )
  }

  const toggleItems: Array<[keyof CategoryToggles, string]> = [
    ['perceptions', 'artifacts.perception.many'],
    ['actions', 'artifacts.action.many'],
    ['protocols', 'artifacts.protocol.many'],
    ['dataSources', 'artifacts.dataSource.many']
  ]

  return (
    <div className="diagram-block">
      <div className="diagram-controls">
        <div className="diagram-controls-left">
          <button
            type="button"
            className="button button-outline button-small"
            onClick={() => void autoArrange()}
            disabled={busy}
          >
            {busy ? t('common.arranging') : t('common.autoArrange')}
          </button>
          <LayoutModeSelect value={layoutMode} onChange={setLayoutMode} />
          {toggleItems.map(([key, label]) => (
            <label key={key} className="toggle-chip">
              <input
                type="checkbox"
                checked={toggles[key]}
                onChange={(event) =>
                  setToggles((current) => ({
                    ...current,
                    [key]: event.target.checked
                  }))
                }
              />
              {t(label)}
            </label>
          ))}
        </div>

        <div className="diagram-legend">
          <span>
            <i className="legend-line" style={{ background: EDGE_COLORS.perception }} />{' '}
            {t('artifacts.agent.one')}–{t('artifacts.perception.one')}
          </span>
          <span>
            <i className="legend-line" style={{ background: EDGE_COLORS.action }} />{' '}
            {t('artifacts.agent.one')}–{t('artifacts.action.one')}
          </span>
          <span>
            <i className="legend-line" style={{ background: EDGE_COLORS.protocol }} />{' '}
            {t('artifacts.agent.one')}–{t('artifacts.protocol.one')}
          </span>
          <span>
            <i className="legend-line" style={{ background: EDGE_COLORS.dataSource }} />{' '}
            {t('artifacts.agent.one')}–{t('artifacts.dataSource.one')}
          </span>
          <span className="selection-hint">
            {t('common.selectionHint')}
          </span>
        </div>
      </div>

      <div className="diagram-canvas diagram-canvas-tall">
        {nodes.length === 0 ? (
          <div className="diagram-loading">{t('diagrams.computingLayout')}</div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onNodeDragStop={onNodeDragStop}
            fitView
            fitViewOptions={{ padding: 0.2 }}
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
    </div>
  )
}
