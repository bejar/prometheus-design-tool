import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  createArtifact,
  createEmptyProject,
  findMessageProtocol,
  parseProject,
  removeArtifact,
  updateArtifact,
  validateProject,
  type Project
} from '../src'

const samplePath = fileURLToPath(
  new URL('../../../samples/example-mas.pdproj', import.meta.url)
)

function sampleProject(): Project {
  const result = parseProject(readFileSync(samplePath, 'utf8'))
  if (!result.success) throw new Error('The sample project should be valid')
  return result.project
}

describe('architecture mutations', () => {
  it('creates agent types, agents, protocols, data sources and messages', () => {
    const base = createEmptyProject('Architecture')
    const agentType = createArtifact(base, 'agentType')
    const agent = createArtifact(agentType.project, 'agent')
    const protocol = createArtifact(agent.project, 'protocol')
    const dataSource = createArtifact(protocol.project, 'dataSource')
    const message = createArtifact(dataSource.project, 'message', protocol.id)

    const ids = [agentType.id, agent.id, protocol.id, dataSource.id, message.id]
    expect(new Set(ids).size).toBe(5)
    expect(validateProject(message.project)).toEqual([])
    expect(message.project.architecture.protocols[0]?.messages).toHaveLength(1)
    expect(message.project.architecture.protocols[0]?.messages[0]?.order).toBe(1)
  })

  it('updates nested messages through the unified API', () => {
    const project = sampleProject()
    const protocolId = project.architecture.protocols[0]?.id as string
    const created = createArtifact(project, 'message', protocolId)

    const updated = updateArtifact(created.project, 'message', created.id, {
      name: 'Ping',
      senderAgentId: 'AG-001',
      receiverAgentId: 'AG-002'
    })

    const protocol = findMessageProtocol(updated, created.id)
    const message = protocol?.messages.find((item) => item.id === created.id)
    expect(message?.name).toBe('Ping')
    expect(message?.senderAgentId).toBe('AG-001')
  })

  it('clears agent references when an agent is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'agent', 'AG-001')

    expect(cleaned.architecture.agents.some((item) => item.id === 'AG-001')).toBe(false)
    expect(
      cleaned.architecture.protocols[0]?.agentIds
    ).not.toContain('AG-001')
    expect(
      cleaned.architecture.protocols[0]?.messages.find((item) => item.id === 'M-001')
        ?.senderAgentId
    ).toBeNull()
    expect(
      cleaned.architecture.protocols[0]?.messages.find((item) => item.id === 'M-002')
        ?.receiverAgentId
    ).toBeNull()
    expect(
      cleaned.detailedDesign.events.find((item) => item.id === 'E-002')?.producerAgentId
    ).toBeNull()
    expect(
      cleaned.detailedDesign.capabilities.find((item) => item.id === 'C-001')?.agentIds
    ).not.toContain('AG-001')
    expect(
      cleaned.specification.scenarios.some((item) => item.agentIds.includes('AG-001'))
    ).toBe(false)
    expect(validateProject(cleaned)).toEqual([])
  })

  it('clears an agent type reference when the type is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'agentType', 'AT-001')
    expect(
      cleaned.architecture.agents.find((item) => item.id === 'AG-001')?.agentTypeId
    ).toBeNull()
    expect(
      cleaned.specification.scenarios.some((item) =>
        item.agentTypeIds.includes('AT-001')
      )
    ).toBe(false)
  })

  it('clears role links when a data source is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'dataSource', 'DS-001')
    expect(cleaned.architecture.dataSources.some((item) => item.id === 'DS-001')).toBe(
      false
    )
    expect(
      cleaned.specification.roles.find((item) => item.id === 'R-002')?.dataSourceIds
    ).not.toContain('DS-001')
  })

  it('clears agent links when a role is removed', () => {
    const cleaned = removeArtifact(sampleProject(), 'role', 'R-001')
    expect(cleaned.specification.roles.some((item) => item.id === 'R-001')).toBe(false)
    expect(
      cleaned.architecture.agents.every((agent) => !agent.roleIds.includes('R-001'))
    ).toBe(true)
  })

  it('removes a message from its protocol', () => {
    const cleaned = removeArtifact(sampleProject(), 'message', 'M-001')
    expect(
      cleaned.architecture.protocols[0]?.messages.some((item) => item.id === 'M-001')
    ).toBe(false)
  })
})
