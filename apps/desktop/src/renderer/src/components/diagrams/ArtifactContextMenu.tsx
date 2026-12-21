import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clampMenuPosition } from '../../lib/contextMenu'
import { useProjectStore } from '../../store/projectStore'

export type RenamableKind =
  | 'goal'
  | 'role'
  | 'actor'
  | 'perception'
  | 'action'
  | 'agent'
  | 'dataSource'
  | 'protocol'
  | 'plan'
  | 'event'
  | 'belief'
  | 'data'

export interface ArtifactContextMenuTarget {
  kind: RenamableKind
  artifactId: string
  name: string
  x: number
  y: number
}

const MENU_WIDTH = 260
const MENU_HEIGHT = 132

type MenuMode = 'rename' | 'confirmDelete'

export function ArtifactContextMenu({
  target,
  onClose,
  deletable = false
}: {
  target: ArtifactContextMenuTarget
  onClose: () => void
  deletable?: boolean
}) {
  const { t } = useTranslation()
  const updateArtifact = useProjectStore((state) => state.updateArtifact)
  const removeArtifact = useProjectStore((state) => state.removeArtifact)
  const [mode, setMode] = useState<MenuMode>('rename')
  const [name, setName] = useState(target.name)
  const inputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const position = clampMenuPosition(target.x, target.y, MENU_WIDTH, MENU_HEIGHT, {
    width: window.innerWidth,
    height: window.innerHeight
  })

  useEffect(() => {
    if (mode !== 'rename') return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [mode])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent): void => {
      if (menuRef.current?.contains(event.target as Node)) return
      onClose()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      if (mode === 'confirmDelete') setMode('rename')
      else onClose()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [mode, onClose])

  const trimmed = name.trim()
  const save = (): void => {
    if (!trimmed) return
    updateArtifact(target.kind, target.artifactId, { name: trimmed })
    onClose()
  }

  return (
    <div
      ref={menuRef}
      className="context-menu"
      role="menu"
      style={{ left: position.x, top: position.y }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {mode === 'rename' ? (
        <>
          <span className="context-menu-title">
            {t(`diagrams.rename.${target.kind}`)}
          </span>
          <input
            ref={inputRef}
            value={name}
            aria-label={t('fields.name')}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                save()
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
              onClick={save}
              disabled={!trimmed}
            >
              {t('common.save')}
            </button>
          </div>
          {deletable && (
            <button
              type="button"
              className="button button-danger button-small"
              onClick={() => setMode('confirmDelete')}
            >
              {t('common.delete')}
            </button>
          )}
        </>
      ) : (
        <>
          <span className="context-menu-title">
            {t('diagrams.deleteConfirm', { name: target.name })}
          </span>
          <div className="context-menu-actions">
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => setMode('rename')}
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="button button-danger button-small"
              onClick={() => {
                removeArtifact(target.kind, target.artifactId)
                onClose()
              }}
            >
              {t('common.delete')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
