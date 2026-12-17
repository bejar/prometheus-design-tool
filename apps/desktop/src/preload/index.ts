import { contextBridge, ipcRenderer } from 'electron'
import {
  IPC_CHANNELS,
  type ExportPdfRequest,
  type ExportTextRequest,
  type PrometheusApi,
  type SaveProjectRequest
} from '../shared/ipc'

const api: PrometheusApi = {
  openProject: () => ipcRenderer.invoke(IPC_CHANNELS.openProject),
  saveProject: (request: SaveProjectRequest) =>
    ipcRenderer.invoke(IPC_CHANNELS.saveProject, request),
  exportPdf: (request: ExportPdfRequest) =>
    ipcRenderer.invoke(IPC_CHANNELS.exportPdf, request),
  exportText: (request: ExportTextRequest) =>
    ipcRenderer.invoke(IPC_CHANNELS.exportText, request)
}

contextBridge.exposeInMainWorld('prometheus', api)
