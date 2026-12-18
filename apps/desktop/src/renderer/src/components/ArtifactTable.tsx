import { useTranslation } from 'react-i18next'
import type { ArtifactRef } from '@prometheus/core'
import { useLabels } from '../hooks/useLabels'
import { useProjectStore } from '../store/projectStore'

export function ArtifactTable({
  artifacts,
  emptyMessage
}: {
  artifacts: ArtifactRef[]
  emptyMessage?: string
}) {
  const { t } = useTranslation()
  const labels = useLabels()
  const selectArtifact = useProjectStore((state) => state.selectArtifact)

  if (artifacts.length === 0) {
    return (
      <div className="card empty-card">
        <h2>{t('navigator.noArtifacts')}</h2>
        <p>{emptyMessage ?? t('navigator.noArtifacts')}</p>
      </div>
    )
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>{t('common.type')}</th>
            <th>{t('fields.name')}</th>
            <th>{t('fields.description')}</th>
          </tr>
        </thead>
        <tbody>
          {artifacts.map((artifact) => (
            <tr key={artifact.id}>
              <td>
                <code>{artifact.id}</code>
              </td>
              <td>{labels.artifact(artifact.kind)}</td>
              <td>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => selectArtifact(artifact.id)}
                >
                  {artifact.name}
                </button>
              </td>
              <td className="table-description">{artifact.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
