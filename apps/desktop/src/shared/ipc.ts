export const IPC_CHANNELS = {
  openProject: 'project:open',
  saveProject: 'project:save',
  exportPdf: 'report:exportPdf',
  exportText: 'file:exportText',
  exportLatex: 'report:exportLatex'
} as const

export interface SaveProjectRequest {
  filePath: string | null
  content: string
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
}

export type ExportPdfResult =
  | { canceled: true }
  | { canceled: false; filePath: string }

export interface ExportTextRequest {
  suggestedName: string
  content: string
  extension: string
  filterName: string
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
}

export type ExportLatexResult =
  | { canceled: true }
  | { canceled: false; folderPath: string }

export interface PrometheusApi {
  openProject: () => Promise<OpenProjectResult>
  saveProject: (request: SaveProjectRequest) => Promise<SaveProjectResult>
  exportPdf: (request: ExportPdfRequest) => Promise<ExportPdfResult>
  exportText: (request: ExportTextRequest) => Promise<ExportTextResult>
  exportLatex: (request: ExportLatexRequest) => Promise<ExportLatexResult>
}
