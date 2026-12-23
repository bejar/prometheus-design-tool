import { contextBridge, ipcRenderer } from 'electron'
import {
  IPC_CHANNELS,
  type ExportLatexRequest,
  type ExportPdfRequest,
  type ExportTextRequest,
  type MenuLabels,
  type OpenProjectRequest,
  type PrometheusApi,
  type SaveProjectRequest,
  type ThemeSource
} from '../shared/ipc'

const api: PrometheusApi = {
  openProject: (request: OpenProjectRequest) =>
    ipcRenderer.invoke(IPC_CHANNELS.openProject, request),
  saveProject: (request: SaveProjectRequest) =>
    ipcRenderer.invoke(IPC_CHANNELS.saveProject, request),
  exportPdf: (request: ExportPdfRequest) =>
    ipcRenderer.invoke(IPC_CHANNELS.exportPdf, request),
  exportText: (request: ExportTextRequest) =>
    ipcRenderer.invoke(IPC_CHANNELS.exportText, request),
  exportLatex: (request: ExportLatexRequest) =>
    ipcRenderer.invoke(IPC_CHANNELS.exportLatex, request),
  setMenuLabels: (labels: MenuLabels) =>
    ipcRenderer.send(IPC_CHANNELS.setMenuLabels, labels),
  setTheme: (source: ThemeSource) => ipcRenderer.send(IPC_CHANNELS.setTheme, source),
  getAppInfo: () => ipcRenderer.invoke(IPC_CHANNELS.appInfo)
}

contextBridge.exposeInMainWorld('prometheus', api)
