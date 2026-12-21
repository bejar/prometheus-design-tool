import { describe, expect, it } from 'vitest'
import type { Edge, EdgeChange } from '@xyflow/react'
import { applyEdgeSelection, edgeEndpointPositions } from './edgeSelection'

const select = (id: string, selected: boolean): EdgeChange => ({
  id,
  type: 'select',
  selected
})

describe('applyEdgeSelection', () => {
  it('adds selected edges', () => {
    expect([...applyEdgeSelection(new Set(), [select('e1', true)])]).toEqual(['e1'])
  })

  it('removes deselected edges', () => {
    expect([...applyEdgeSelection(new Set(['e1', 'e2']), [select('e1', false)])]).toEqual([
      'e2'
    ])
  })

  it('ignores non-selection changes', () => {
    const changes: EdgeChange[] = [{ id: 'e2', type: 'remove' }]
    expect([...applyEdgeSelection(new Set(['e1', 'e2']), changes)]).toEqual(['e1', 'e2'])
  })
})

const edge = (source: string, target: string): Edge => ({ id: `${source}->${target}`, source, target })
const nodes = [
  { id: 'A', position: { x: 10, y: 20 } },
  { id: 'B', position: { x: 30, y: 40 } }
]

describe('edgeEndpointPositions', () => {
  it('returns both endpoint positions', () => {
    expect(edgeEndpointPositions([edge('A', 'B')], nodes)).toEqual({
      A: { x: 10, y: 20 },
      B: { x: 30, y: 40 }
    })
  })

  it('skips endpoints that are not in the node list', () => {
    expect(edgeEndpointPositions([edge('A', 'missing')], nodes)).toEqual({
      A: { x: 10, y: 20 }
    })
  })

  it('returns an empty record without edges', () => {
    expect(edgeEndpointPositions([], nodes)).toEqual({})
  })
})
