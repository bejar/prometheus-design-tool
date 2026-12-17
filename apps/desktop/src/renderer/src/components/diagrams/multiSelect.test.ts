import { describe, expect, it } from 'vitest'
import { isSelectionGesture, selectedPositions } from './multiSelect'

describe('multiSelect helpers', () => {
  it('extracts positions of selected nodes only', () => {
    const positions = selectedPositions([
      { id: 'a', position: { x: 1, y: 2 }, selected: true },
      { id: 'b', position: { x: 3, y: 4 }, selected: false },
      { id: 'c', position: { x: 5, y: 6 } }
    ])

    expect(positions).toEqual({ a: { x: 1, y: 2 } })
  })

  it('returns an empty object when nothing is selected', () => {
    expect(selectedPositions([{ id: 'a', position: { x: 0, y: 0 } }])).toEqual({})
  })

  it('recognizes selection modifier keys', () => {
    expect(isSelectionGesture({ shiftKey: true, metaKey: false, ctrlKey: false })).toBe(
      true
    )
    expect(isSelectionGesture({ shiftKey: false, metaKey: true, ctrlKey: false })).toBe(
      true
    )
    expect(isSelectionGesture({ shiftKey: false, metaKey: false, ctrlKey: true })).toBe(
      true
    )
    expect(isSelectionGesture({ shiftKey: false, metaKey: false, ctrlKey: false })).toBe(
      false
    )
  })
})
