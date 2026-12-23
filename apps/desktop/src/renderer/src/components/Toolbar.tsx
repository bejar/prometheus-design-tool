import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  localeFrom
} from '@prometheus/i18n'
import { setLocale } from '../i18n'
import { themeFrom, useThemeMode } from '../lib/theme'
import { useProjectStore } from '../store/projectStore'
import { ReportsDialog } from './ReportsDialog'

export function Toolbar() {
  const [reportsOpen, setReportsOpen] = useState(false)
  const [version, setVersion] = useState('')
  const { t, i18n } = useTranslation()
  const project = useProjectStore((state) => state.project)
  const busy = useProjectStore((state) => state.busy)
  const newProject = useProjectStore((state) => state.newProject)
  const openProject = useProjectStore((state) => state.openProject)
  const saveProject = useProjectStore((state) => state.saveProject)
  const currentLocale = localeFrom(i18n.language)
  const [themeMode, setThemeMode] = useThemeMode()

  useEffect(() => {
    let active = true
    void window.prometheus?.getAppInfo().then((info) => {
      if (active) setVersion(info.version)
    })
    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <header className="toolbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            P
          </span>
          <div className="brand-text">
            <strong>
              {t('app.name')}
              {version && <span className="brand-version">v{version}</span>}
            </strong>
            <span>{t('app.subtitle')}</span>
          </div>
        </div>

        <nav className="toolbar-actions" aria-label={t('toolbar.actions')}>
          <label className="toolbar-language">
            <span>{t('toolbar.language')}</span>
            <select
              value={currentLocale}
              onChange={(event) => setLocale(localeFrom(event.target.value))}
            >
              {SUPPORTED_LOCALES.map((locale) => (
                <option key={locale} value={locale}>
                  {LOCALE_LABELS[locale]}
                </option>
              ))}
            </select>
          </label>
          <label className="toolbar-language">
            <span>{t('toolbar.theme')}</span>
            <select
              value={themeMode}
              onChange={(event) => setThemeMode(themeFrom(event.target.value))}
            >
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <option key={mode} value={mode}>
                  {t(`theme.${mode}`)}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="button button-ghost" onClick={newProject}>
            {t('toolbar.new')}
          </button>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => void openProject()}
            disabled={busy}
          >
            {t('toolbar.open')}
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={() => void saveProject(false)}
            disabled={!project || busy}
          >
            {t('toolbar.save')}
          </button>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => void saveProject(true)}
            disabled={!project || busy}
          >
            {t('toolbar.saveAs')}
          </button>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => setReportsOpen(true)}
            disabled={!project || busy}
          >
            {t('toolbar.reports')}
          </button>
        </nav>
      </header>

      {reportsOpen && <ReportsDialog onClose={() => setReportsOpen(false)} />}
    </>
  )
}
