import { describe, expect, it } from 'vitest'
import {
  connectorKind,
  resolveConnection,
  type ConnectableKind,
  type ConnectorEndpoint
} from './artifactConnections'

const ep = (kind: ConnectableKind, id: string): ConnectorEndpoint => ({ kind, id })

describe('resolveConnection', () => {
  it('resolves role diagram pairs in both directions', () => {
    expect(resolveConnection('roleDiagram', ep('role', 'R-1'), ep('goal', 'G-1'))).toEqual({
      type: 'roleGoal',
      roleId: 'R-1',
      goalId: 'G-1'
    })
    expect(
      resolveConnection('roleDiagram', ep('perception', 'PER-1'), ep('actor', 'AR-1'))
    ).toEqual({ type: 'actorPerception', actorId: 'AR-1', perceptionId: 'PER-1' })
    expect(resolveConnection('roleDiagram', ep('role', 'R-1'), ep('action', 'ACT-1'))).toEqual({
      type: 'roleAction',
      roleId: 'R-1',
      actionId: 'ACT-1'
    })
  })

  it('resolves system overview pairs and rejects agent-data source', () => {
    expect(
      resolveConnection('systemOverviewDiagram', ep('agent', 'AG-1'), ep('perception', 'PER-1'))
    ).toEqual({ type: 'agentPerception', agentId: 'AG-1', perceptionId: 'PER-1' })
    expect(
      resolveConnection('systemOverviewDiagram', ep('protocol', 'PR-1'), ep('agent', 'AG-1'))
    ).toEqual({ type: 'agentProtocol', agentId: 'AG-1', protocolId: 'PR-1' })
    expect(
      resolveConnection('systemOverviewDiagram', ep('agent', 'AG-1'), ep('dataSource', 'DS-1'))
    ).toBeNull()
  })

  it('resolves data coupling pairs', () => {
    expect(
      resolveConnection('dataCouplingDiagram', ep('role', 'R-1'), ep('dataSource', 'DS-1'))
    ).toEqual({ type: 'roleDataSource', roleId: 'R-1', dataSourceId: 'DS-1' })
    expect(
      resolveConnection('dataCouplingDiagram', ep('data', 'D-1'), ep('dataSource', 'DS-1'))
    ).toEqual({ type: 'dataSourceData', dataSourceId: 'DS-1', dataId: 'D-1' })
  })

  it('resolves agent-role pairs', () => {
    expect(
      resolveConnection('agentRoleDiagram', ep('role', 'R-1'), ep('agent', 'AG-1'))
    ).toEqual({ type: 'agentRole', agentId: 'AG-1', roleId: 'R-1' })
  })

  it('rejects same-kind and unsupported pairs', () => {
    expect(resolveConnection('agentRoleDiagram', ep('role', 'R-1'), ep('role', 'R-2'))).toBeNull()
    expect(resolveConnection('dataCouplingDiagram', ep('role', 'R-1'), ep('agent', 'AG-1'))).toBeNull()
  })

  it('resolves plan diagram pairs and the directed plan invocation', () => {
    expect(resolveConnection('planDiagram', ep('plan', 'PL-1'), ep('perception', 'PER-1'))).toEqual({
      type: 'planPerception',
      planId: 'PL-1',
      perceptionId: 'PER-1'
    })
    expect(resolveConnection('planDiagram', ep('event', 'EV-1'), ep('plan', 'PL-1'))).toEqual({
      type: 'planEvent',
      planId: 'PL-1',
      eventId: 'EV-1'
    })
    expect(resolveConnection('planDiagram', ep('plan', 'PL-1'), ep('plan', 'PL-2'))).toEqual({
      type: 'planInvokesPlan',
      planId: 'PL-1',
      invokedPlanId: 'PL-2'
    })
    expect(resolveConnection('planDiagram', ep('data', 'D-1'), ep('event', 'EV-1'))).toEqual({
      type: 'eventData',
      eventId: 'EV-1',
      dataId: 'D-1'
    })
    expect(resolveConnection('planDiagram', ep('plan', 'PL-1'), ep('belief', 'B-1'))).toBeNull()
    expect(resolveConnection('planDiagram', ep('plan', 'PL-1'), ep('plan', 'PL-1'))).toBeNull()
  })
})

describe('connectorKind', () => {
  it('maps known tone names and ignores unknown values', () => {
    expect(connectorKind('agent')).toBe('agent')
    expect(connectorKind('dataSource')).toBe('dataSource')
    expect(connectorKind('nope')).toBeNull()
    expect(connectorKind(undefined)).toBeNull()
  })
})
