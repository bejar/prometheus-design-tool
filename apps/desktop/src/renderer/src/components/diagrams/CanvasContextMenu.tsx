import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clampMenuPosition } from '../../lib/contextMenu'
import type { ConnectableKind } from '../../lib/artifactConnections'

export interface CanvasMenuPosition {
  x: number
  y: number
  flowX: number
  flowY: number
}

const MENU_WIDTH = 260
const MENU_HEIGHT = 260

export function CanvasContextMenu({
  position,
  kinds,
  onClose,
  onCreate
}: {
  position: CanvasMenuPosition
  kinds: ConnectableKind[]
  onClose: () => void
  onCreate: (kind: ConnectableKind, name: string) => void
}) {
  const { t } = useTranslation()
  const [kind, setKind] = useState<ConnectableKind | null>(null)
  const [name, setName] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const clamped = clampMenuPosition(position.x, position.y, MENU_WIDTH, MENU_HEIGHT, {
    width: window.innerWidth,
    height: window.innerHeight
  })

  useEffect(() => {
    if (!kind) return
    inputRef.current?.focus()
  }, [kind])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent): void => {
      if (menuRef.current?.contains(event.target as Node)) return
      onClose()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      if (kind) {
        setKind(null)
        setName('')
      } else {
        onClose()
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [kind, onClose])

  const trimmed = name.trim()
  const create = (): void => {
    if (!kind || !trimmed) return
    onCreate(kind, trimmed)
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
      {kind ? (
        <>
          <span className="context-menu-title">
            {t('diagrams.createArtifact')} · {t(`artifacts.${kind}.one`)}
          </span>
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
              onClick={() => {
                setKind(null)
                setName('')
              }}
            >
              {t('common.back')}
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
        </>
      ) : (
        <>
          <span className="context-menu-title">{t('diagrams.chooseArtifact')}</span>
          <div className="context-menu-list">
            {kinds.map((item) => (
              <button
                key={item}
                type="button"
                className="context-menu-item"
                onClick={() => setKind(item)}
              >
                {t(`artifacts.${item}.one`)}
              </button>
            ))}
          </div>
          <div className="context-menu-actions">
            <button
              type="button"
              className="button button-outline button-small"
              onClick={onClose}
            >
              {t('common.cancel')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
