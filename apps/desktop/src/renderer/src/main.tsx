import React from 'react'
import ReactDOM from 'react-dom/client'
import '@xyflow/react/dist/style.css'
import './i18n'
import App from './App'
import { applyTheme, storedThemeMode } from './lib/theme'
import './styles.css'

applyTheme(storedThemeMode())

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
