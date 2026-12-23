export const IPC_CHANNELS = {
  openProject: 'project:open',
  saveProject: 'project:save',
  exportPdf: 'report:exportPdf',
  exportText: 'file:exportText',
  exportLatex: 'report:exportLatex',
  setMenuLabels: 'app:setMenuLabels',
  setTheme: 'app:setTheme',
  appInfo: 'app:info'
} as const

export interface OpenProjectRequest {
  title: string
  filterName: string
}

export interface SaveProjectRequest {
  filePath: string | null
  content: string
  title: string
  filterName: string
}

export type OpenProjectResult =
  | { canceled: true }
  | { canceled: false; filePath: string; content: string }

export type SaveProjectResult =
  | { canceled: true }
  | { canceled: false; filePath: string }

export interface ExportPdfRequest {
  suggestedName: string
  html: string
  headerText: string
  title: string
  filterName: string
  pageLabel: string
  pageOfLabel: string
}

export type ExportPdfResult =
  | { canceled: true }
  | { canceled: false; filePath: string }

export interface ExportTextRequest {
  suggestedName: string
  content: string
  extension: string
  filterName: string
  title: string
}

export type ExportTextResult =
  | { canceled: true }
  | { canceled: false; filePath: string }

export interface LatexAsset {
  relativePath: string
  base64Png: string
}

export interface ExportLatexRequest {
  bundleFolderName: string
  texFileName: string
  texContent: string
  assets: LatexAsset[]
  title: string
}

export type ExportLatexResult =
  | { canceled: true }
  | { canceled: false; folderPath: string }

export interface MenuLabels {
  file: string
  edit: string
  view: string
  window: string
  help: string
  quit: string
  undo: string
  redo: string
  cut: string
  copy: string
  paste: string
  selectAll: string
  reload: string
  toggleDevTools: string
  minimize: string
  close: string
  about: string
  aboutDetail: string
  version: string
}

export interface AppInfo {
  version: string
}

export type ThemeSource = 'light' | 'dark' | 'system'

export interface PrometheusApi {
  openProject: (request: OpenProjectRequest) => Promise<OpenProjectResult>
  saveProject: (request: SaveProjectRequest) => Promise<SaveProjectResult>
  exportPdf: (request: ExportPdfRequest) => Promise<ExportPdfResult>
  exportText: (request: ExportTextRequest) => Promise<ExportTextResult>
  exportLatex: (request: ExportLatexRequest) => Promise<ExportLatexResult>
  setMenuLabels: (labels: MenuLabels) => void
  setTheme: (source: ThemeSource) => void
  getAppInfo: () => Promise<AppInfo>
}
