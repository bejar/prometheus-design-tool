import { useCallback, useMemo, useState } from 'react'
import type { Edge, OnEdgesChange } from '@xyflow/react'
import { applyEdgeSelection } from '../lib/edgeSelection'

/** Keeps nodes on the canvas when Delete/Backspace removes selected edges. */
export const edgesOnlyDelete = async ({
  edges
}: {
  edges: Edge[]
}): Promise<{ nodes: never[]; edges: Edge[] }> => ({ nodes: [], edges })

/**
 * Keeps React Flow edge selection alive when edges are derived from the model
 * on every render, so Delete/Backspace can remove them.
 */
export function useEdgeSelection(edges: Edge[]) {
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const onEdgesChange: OnEdgesChange = useCallback((changes) => {
    setSelected((current) => applyEdgeSelection(current, changes))
  }, [])

  const edgesWithSelection = useMemo(
    () =>
      edges.map((edge) =>
        selected.has(edge.id) ? { ...edge, selected: true } : edge
      ),
    [edges, selected]
  )

  return { edges: edgesWithSelection, onEdgesChange }
}
