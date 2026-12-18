import { useTranslation } from 'react-i18next'
import { Navigator } from './components/Navigator'
import { PhaseView } from './components/PhaseView'
import { ProblemsPanel } from './components/ProblemsPanel'
import { StatusBar } from './components/StatusBar'
import { Toolbar } from './components/Toolbar'

export default function App() {
  const { t } = useTranslation()
  return (
    <div className="app-shell">
      <Toolbar />
      <div className="app-body">
        <Navigator />
        <main className="workspace" aria-label={t('common.workspace')}>
          <PhaseView />
        </main>
      </div>
      <ProblemsPanel />
      <StatusBar />
    </div>
  )
}
