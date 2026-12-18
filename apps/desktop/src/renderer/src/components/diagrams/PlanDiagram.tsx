import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  useNodesState,
  type Edge
} from '@xyflow/react'
import type { AgentDescriptor, Project } from '@prometheus/core'
import { useProjectStore } from '../../store/projectStore'
import { GraphNode, handlesFor, type GraphFlowNode } from './GraphNode'
import type { PlanLayoutEdge, PlanLayoutNode } from './planLayout'
import { isSelectionGesture, selectedPositions } from './multiSelect'

const nodeTypes = { graph: GraphNode }

interface PlanEdgeSpec {
  source: string
  target: string
  color: string
  dashed?: boolean
  label?: string
}

async function computePlanLayout(
  nodes: PlanLayoutNode[],
  edges: PlanLayoutEdge[]
): Promise<Map<string, { x: number; y: number }>> {
  const { layoutPlanGraph } = await import('./planLayout')
  return layoutPlanGraph(nodes, edges)
}

export function PlanDiagram({ project }: { project: Project }) {
  const { t } = useTranslation()
  const [agentFilter, setAgentFilter] = useState('all')
  const [showPlanMessages, setShowPlanMessages] = useState(true)
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const setDiagramPositions = useProjectStore((state) => state.setDiagramPositions)
  const replaceDiagramLayout = useProjectStore((state) => state.replaceDiagramLayout)

  const agents = project.architecture.agents
  const savedLayout = project.layout.planDiagram

  const graph = useMemo(() => {
    const capabilitiesById = new Map(
      project.detailedDesign.capabilities.map((capability) => [
        capability.id,
        capability
      ])
    )
    const plans = project.detailedDesign.plans.filter(
      (plan) =>
        agentFilter === 'all' ||
        (plan.capabilityId
          ? capabilitiesById.get(plan.capabilityId)?.agentIds.includes(agentFilter) ===
            true
          : false)
    )
    const planIds = new Set(plans.map((plan) => plan.id))

    const events = project.detailedDesign.events.filter(
      (event) =>
        plans.some((plan) => plan.triggerEventId === event.id) ||
        event.consumerPlanIds.some((id) => planIds.has(id))
    )
    const beliefs = project.detailedDesign.beliefs.filter(
      (belief) =>
        belief.writtenByPlanIds.some((id) => planIds.has(id)) ||
        belief.readByPlanIds.some((id) => planIds.has(id))
    )
    const goals = project.specification.goals.filter((goal) =>
      plans.some((plan) => plan.subgoalIds.includes(goal.id))
    )
    const data = project.specification.data.filter((descriptor) =>
      plans.some((plan) => plan.dataIds.includes(descriptor.id))
    )
    const actions = project.specification.actions.filter((action) =>
      plans.some((plan) => plan.actionIds.includes(action.id))
    )
    const perceptions = project.specification.perceptions.filter((perception) =>
      plans.some((plan) => plan.perceptionIds.includes(perception.id))
    )

    const capabilityName = (capabilityId: string | null): string => {
      if (!capabilityId) return 'No capability'
      return capabilitiesById.get(capabilityId)?.name ?? capabilityId
    }

    const nodes: GraphFlowNode[] = [
      ...events.map((event) => ({
        id: event.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: event.name,
          subtitle: `${event.kind} event`,
          badge: event.id,
          tone: 'event' as const,
          shape: 'envelope' as const,
          meta: [`${event.consumerPlanIds.length} consumers`]
        }
      })),
      ...plans.map((plan) => ({
        id: plan.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: plan.name,
          subtitle: capabilityName(plan.capabilityId),
          badge: plan.id,
          tone: 'plan' as const,
          meta: [plan.triggerEventId ? `trigger ${plan.triggerEventId}` : 'no trigger']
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
          tone: 'goal' as const
        }
      })),
      ...beliefs.map((belief) => ({
        id: belief.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: belief.name,
          subtitle: belief.dataType,
          badge: belief.id,
          tone: 'belief' as const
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
          tone: 'data' as const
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
          shape: 'banner' as const
        }
      })),
      ...perceptions.map((perception) => ({
        id: perception.id,
        type: 'graph' as const,
        position: { x: 0, y: 0 },
        data: {
          title: perception.name,
          subtitle: `Perception · ${perception.externalSystem || 'no external system'}`,
          badge: perception.id,
          tone: 'perception' as const,
          shape: 'star' as const
        }
      }))
    ]

    const present = new Set(nodes.map((node) => node.id))
    const edgeSpecs: PlanEdgeSpec[] = []
    const seen = new Set<string>()
    const addEdge = (
      source: string,
      target: string,
      color: string,
      dashed = false,
      label?: string
    ): void => {
      if (!present.has(source) || !present.has(target)) return
      const key = `${source}->${target}:${label ?? ''}`
      if (seen.has(key)) return
      seen.add(key)
      edgeSpecs.push({ source, target, color, dashed, label })
    }

    for (const plan of plans) {
      if (plan.triggerEventId) addEdge(plan.triggerEventId, plan.id, '#475467')
      for (const event of events) {
        if (event.consumerPlanIds.includes(plan.id)) {
          addEdge(event.id, plan.id, '#94a3b8', true)
        }
      }
      for (const goalId of plan.subgoalIds) addEdge(plan.id, goalId, '#6366f1')
      for (const invokedId of plan.invokedPlanIds) {
        addEdge(plan.id, invokedId, '#8b5cf6', true)
      }
      for (const dataId of plan.dataIds) addEdge(plan.id, dataId, '#0ea5e9')
      for (const actionId of plan.actionIds) addEdge(plan.id, actionId, '#f59e0b')
      for (const perceptionId of plan.perceptionIds) {
        addEdge(perceptionId, plan.id, '#ec4899')
      }
    }

    for (const belief of beliefs) {
      for (const planId of belief.writtenByPlanIds) {
        if (planIds.has(planId)) addEdge(planId, belief.id, '#10b981')
      }
      for (const planId of belief.readByPlanIds) {
        if (planIds.has(planId)) addEdge(belief.id, planId, '#f59e0b')
      }
    }

    if (showPlanMessages) {
      for (const message of project.detailedDesign.planMessages) {
        if (!message.senderPlanId || !message.receiverPlanId) continue
        addEdge(
          message.senderPlanId,
          message.receiverPlanId,
          '#14b8a6',
          true,
          message.id
        )
      }
    }

    return {
      nodes,
      edgeSpecs,
      layoutNodes: [
        ...events.map((item): PlanLayoutNode => ({ id: item.id, kind: 'event' })),
        ...plans.map((item): PlanLayoutNode => ({ id: item.id, kind: 'plan' })),
        ...goals.map((item): PlanLayoutNode => ({ id: item.id, kind: 'goal' })),
        ...beliefs.map((item): PlanLayoutNode => ({ id: item.id, kind: 'belief' })),
        ...data.map((item): PlanLayoutNode => ({ id: item.id, kind: 'data' })),
        ...actions.map((item): PlanLayoutNode => ({ id: item.id, kind: 'action' })),
        ...perceptions.map(
          (item): PlanLayoutNode => ({ id: item.id, kind: 'perception' })
        )
      ],
      layoutEdges: edgeSpecs.map((edge) => ({
        source: edge.source,
        target: edge.target
      })),
      isEmpty: project.detailedDesign.plans.length === 0
    }
  }, [project, agentFilter, agents, showPlanMessages])

  const layoutSignature = `${agentFilter}|${graph.layoutNodes
    .map((node) => node.id)
    .join(',')}|${graph.layoutEdges.map((edge) => `${edge.source}>${edge.target}`).join(',')}`

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [layoutReady, setLayoutReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [viewVersion, setViewVersion] = useState(0)
  const [nodes, setNodes, onNodesChange] = useNodesState<GraphFlowNode>([])

  useEffect(() => {
    let cancelled = false
    setLayoutReady(false)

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
    void computePlanLayout(graph.layoutNodes, graph.layoutEdges)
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
    const sizeOf = (id: string): { width: number; height: number } =>
      byId.get(id)?.data.tone === 'action'
        ? { width: 160, height: 160 }
        : { width: 200, height: 80 }

    const result: Edge[] = []
    for (const spec of graph.edgeSpecs) {
      const sourceNode = byId.get(spec.source)
      const targetNode = byId.get(spec.target)
      if (!sourceNode || !targetNode) continue
      result.push({
        id: `${spec.source}->${spec.target}`,
        source: spec.source,
        target: spec.target,
        ...handlesFor(
          sourceNode.position,
          targetNode.position,
          sizeOf(spec.source),
          sizeOf(spec.target)
        ),
        type: 'straight',
        label: spec.label,
        labelStyle: { fontSize: 9, fill: '#0f766e' },
        labelBgStyle: { fill: '#ffffff', fillOpacity: 0.85 },
        style: {
          stroke: spec.color,
          strokeWidth: 1.5,
          strokeDasharray: spec.dashed ? '4 3' : undefined
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: spec.color }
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
      setDiagramPositions('planDiagram', positions)
    },
    [nodes, setDiagramPositions]
  )

  const autoArrange = async (): Promise<void> => {
    setBusy(true)
    try {
      const computed = await computePlanLayout(graph.layoutNodes, graph.layoutEdges)
      const next: Record<string, { x: number; y: number }> = {}
      for (const node of graph.layoutNodes) {
        next[node.id] = computed.get(node.id) ?? { x: 0, y: 0 }
      }
      setPositions(next)
      replaceDiagramLayout('planDiagram', { ...savedLayout, ...next })
      setNodes((current) =>
        current.map((node) => ({
          ...node,
          position: next[node.id] ?? node.position
        }))
      )
      setViewVersion((version) => version + 1)
    } finally {
      setBusy(false)
    }
  }

  if (graph.isEmpty) {
    return (
      <div className="card empty-card">
        <h2>{t('diagrams.plan.emptyTitle')}</h2>
        <p>{t('diagrams.plan.emptyHint')}</p>
      </div>
    )
  }

  const ready = layoutReady && nodes.length === graph.nodes.length

  return (
    <div className="diagram-block">
      <div className="diagram-controls">
        <div className="diagram-controls-left">
          <label className="inline-field">
            <span>{t('artifacts.agent.one')}</span>
            <select
              value={agentFilter}
              onChange={(event) => setAgentFilter(event.target.value)}
            >
              <option value="all">{t('common.allAgents')}</option>
              {agents.map((agent: AgentDescriptor) => (
                <option key={agent.id} value={agent.id}>
                  {agent.id} · {agent.name}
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
          <label className="toggle-chip">
            <input
              type="checkbox"
              checked={showPlanMessages}
              onChange={(event) => setShowPlanMessages(event.target.checked)}
            />
            {t('artifacts.planMessage.many')}
          </label>
        </div>

        <div className="diagram-legend">
          <span>
            <i className="legend-line" style={{ background: '#475467' }} />{' '}
            {t('diagrams.plan.triggers')}
          </span>
          <span>
            <i className="legend-line" style={{ background: '#6366f1' }} />{' '}
            {t('diagrams.plan.subgoal')}
          </span>
          <span>
            <i className="legend-line" style={{ background: '#10b981' }} />{' '}
            {t('diagrams.plan.writesBelief')}
          </span>
          <span>
            <i className="legend-line" style={{ background: '#f59e0b' }} />{' '}
            {t('diagrams.plan.readsBelief')}
          </span>
          <span>
            <i className="legend-line" style={{ background: '#0ea5e9' }} />{' '}
            {t('diagrams.plan.data')}
          </span>
          <span>
            <i className="legend-line" style={{ background: '#f59e0b' }} />{' '}
            {t('diagrams.plan.action')}
          </span>
          <span>
            <i className="legend-line" style={{ background: '#ec4899' }} />{' '}
            {t('diagrams.plan.perception')}
          </span>
          <span>
            <i className="legend-line legend-dashed" /> {t('diagrams.plan.planMessage')}
          </span>
          <span className="selection-hint">
            {t('common.selectionHint')}
          </span>
        </div>
      </div>

      <div className="diagram-canvas diagram-canvas-tall">
        {!ready ? (
          <div className="diagram-loading">{t('diagrams.computingLayout')}</div>
        ) : (
          <ReactFlow
            key={`${layoutSignature}-${viewVersion}`}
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
