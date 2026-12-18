import { useCallback, useEffect, useMemo } from 'react'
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
import { layoutCircle, type Project } from '@prometheus/core'
import { useProjectStore } from '../../store/projectStore'
import { isSelectionGesture, selectedPositions } from './multiSelect'
import { GraphNode, handlesFor, type GraphFlowNode } from './GraphNode'

const nodeTypes = { graph: GraphNode }

const ACTOR_SIZE = { width: 200, height: 120 }

const PROTOCOL_COLORS = ['#6366f1', '#0ea5e9', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6']

interface EdgeSpec {
  id: string
  source: string
  target: string
  color: string
  label: string
}

export function AcquaintanceDiagram({ project }: { project: Project }) {
  const { t } = useTranslation()
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const setDiagramPositions = useProjectStore((state) => state.setDiagramPositions)
  const replaceDiagramLayout = useProjectStore((state) => state.replaceDiagramLayout)
  const savedLayout = project.layout.acquaintanceDiagram

  const graph = useMemo(() => {
    const agents = project.architecture.agents
    const positions = layoutCircle(
      agents.map((agent) => agent.id),
      { nodeWidth: ACTOR_SIZE.width, nodeHeight: ACTOR_SIZE.height }
    )

    const agentTypeName = (agentTypeId: string | null): string => {
      if (!agentTypeId) return 'No agent type'
      return (
        project.architecture.agentTypes.find((type) => type.id === agentTypeId)?.name ??
        'Unknown agent type'
      )
    }

    const nodes: GraphFlowNode[] = agents.map((agent) => ({
      id: agent.id,
      type: 'graph',
      position: positions.get(agent.id) ?? { x: 0, y: 0 },
      data: {
        title: agent.name,
        subtitle: agentTypeName(agent.agentTypeId),
        badge: agent.id,
        tone: 'agent',
        shape: 'actor',
        meta: [
          `${agent.roleIds.length} roles`,
          `${
            project.specification.scenarios.filter((scenario) =>
              scenario.agentIds.includes(agent.id)
            ).length
          } scenarios`
        ]
      }
    }))

    const edgeKeys = new Map<
      string,
      { protocolIndex: number; protocolName: string; count: number }
    >()
    project.architecture.protocols.forEach((protocol, protocolIndex) => {
      for (const message of protocol.messages) {
        if (
          !message.senderAgentId ||
          !message.receiverAgentId ||
          message.senderAgentId === message.receiverAgentId
        ) {
          continue
        }
        const key = `${message.senderAgentId}->${message.receiverAgentId}:${protocol.id}`
        const existing = edgeKeys.get(key)
        if (existing) existing.count += 1
        else {
          edgeKeys.set(key, {
            protocolIndex,
            protocolName: protocol.name,
            count: 1
          })
        }
      }
    })

    const edgeSpecs: EdgeSpec[] = []
    for (const [key, info] of edgeKeys) {
      const [pair] = key.split(':')
      const [source, target] = (pair ?? '').split('->')
      if (!source || !target) continue
      edgeSpecs.push({
        id: key,
        source,
        target,
        color: PROTOCOL_COLORS[info.protocolIndex % PROTOCOL_COLORS.length] ?? '#6366f1',
        label: info.count > 1 ? `${info.protocolName} ×${info.count}` : info.protocolName
      })
    }

    return { nodes, edgeSpecs }
  }, [project])

  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<GraphFlowNode>([])

  useEffect(() => {
    setFlowNodes((current) => {
      const byId = new Map(current.map((node) => [node.id, node]))
      return graph.nodes.map((node) => ({
        ...node,
        position: byId.get(node.id)?.position ?? savedLayout[node.id] ?? node.position,
        measured: byId.get(node.id)?.measured
      }))
    })
  }, [graph.nodes, savedLayout, setFlowNodes])

  const edges = useMemo<Edge[]>(() => {
    const byId = new Map(flowNodes.map((node) => [node.id, node]))
    const result: Edge[] = []

    for (const spec of graph.edgeSpecs) {
      const source = byId.get(spec.source)
      const target = byId.get(spec.target)
      if (!source || !target) continue
      result.push({
        id: spec.id,
        source: spec.source,
        target: spec.target,
        ...handlesFor(source.position, target.position, ACTOR_SIZE, ACTOR_SIZE),
        type: 'straight',
        label: spec.label,
        labelStyle: { fontSize: 10, fill: '#475467' },
        labelBgStyle: { fill: '#ffffff', fillOpacity: 0.85 },
        style: { stroke: spec.color, strokeWidth: 1.6 },
        markerEnd: { type: MarkerType.ArrowClosed, color: spec.color }
      })
    }

    return result
  }, [graph.edgeSpecs, flowNodes])

  const onNodeDragStop = useCallback(
    (_event: unknown, node: GraphFlowNode) => {
      const positions = selectedPositions(flowNodes)
      if (Object.keys(positions).length === 0) {
        positions[node.id] = node.position
      }
      setDiagramPositions('acquaintanceDiagram', positions)
    },
    [flowNodes, setDiagramPositions]
  )

  const autoArrange = (): void => {
    if (
      Object.keys(savedLayout).length > 0 &&
      !window.confirm('Rearrange all agent nodes and overwrite the saved layout?')
    ) {
      return
    }

    const positions = Object.fromEntries(
      layoutCircle(
        project.architecture.agents.map((agent) => agent.id),
        { nodeWidth: ACTOR_SIZE.width, nodeHeight: ACTOR_SIZE.height }
      )
    )
    setFlowNodes((current) =>
      current.map((node) => ({
        ...node,
        position: positions[node.id] ?? node.position
      }))
    )
    replaceDiagramLayout('acquaintanceDiagram', positions)
  }

  if (project.architecture.agents.length === 0) {
    return (
      <div className="card empty-card">
        <h2>No agents yet</h2>
        <p>Create agents and protocols to see who talks to whom.</p>
      </div>
    )
  }

  return (
    <div className="diagram-block">
      <div className="diagram-legend">
        <span>Edges are derived from protocol messages; each colour is a protocol.</span>
        <button
          type="button"
          className="button button-outline button-small"
          onClick={autoArrange}
        >
          {t('common.autoArrange')}
        </button>
        <span className="selection-hint">
          {t('common.selectionHint')}
        </span>
      </div>
      <div className="diagram-canvas diagram-canvas-tall">
        <ReactFlow
          key={`${graph.nodes.length}-${graph.edgeSpecs.length}`}
          nodes={flowNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onNodeDragStop={onNodeDragStop}
          fitView
          fitViewOptions={{ padding: 0.25 }}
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
          <MiniMap pannable zoomable nodeColor="#c7d2fe" maskColor="rgba(246,247,251,0.7)" />
        </ReactFlow>
      </div>
    </div>
  )
}
