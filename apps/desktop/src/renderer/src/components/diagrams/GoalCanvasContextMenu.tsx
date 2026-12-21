import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clampMenuPosition } from '../../lib/contextMenu'
import { useProjectStore } from '../../store/projectStore'

export interface GoalCanvasMenuPosition {
  x: number
  y: number
  flowX: number
  flowY: number
}

const MENU_WIDTH = 260
const MENU_HEIGHT = 132

export function GoalCanvasContextMenu({
  position,
  onClose
}: {
  position: GoalCanvasMenuPosition
  onClose: () => void
}) {
  const { t } = useTranslation()
  const createNamedArtifact = useProjectStore((state) => state.createNamedArtifact)
  const [name, setName] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const clamped = clampMenuPosition(position.x, position.y, MENU_WIDTH, MENU_HEIGHT, {
    width: window.innerWidth,
    height: window.innerHeight
  })

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent): void => {
      if (menuRef.current?.contains(event.target as Node)) return
      onClose()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  const trimmed = name.trim()
  const create = (): void => {
    if (!trimmed) return
    createNamedArtifact('goal', trimmed, 'goalDiagram', {
      x: position.flowX,
      y: position.flowY
    })
    onClose()
  }

  return (
    <div
      ref={menuRef}
      className="context-menu"
      role="menu"
      style={{ left: clamped.x, top: clamped.y }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="context-menu-title">{t('diagrams.goal.createGoal')}</span>
      <input
        ref={inputRef}
        value={name}
        aria-label={t('fields.name')}
        placeholder={t('fields.name')}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            create()
          }
        }}
      />
      <div className="context-menu-actions">
        <button
          type="button"
          className="button button-outline button-small"
          onClick={onClose}
        >
          {t('common.cancel')}
        </button>
        <button
          type="button"
          className="button button-primary button-small"
          onClick={create}
          disabled={!trimmed}
        >
          {t('common.create')}
        </button>
      </div>
    </div>
  )
}
