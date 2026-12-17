import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve, sep } from 'node:path'
import {
  IPC_CHANNELS,
  type ExportLatexRequest,
  type ExportLatexResult,
  type ExportPdfRequest,
  type ExportPdfResult,
  type ExportTextRequest,
  type ExportTextResult,
  type OpenProjectResult,
  type SaveProjectRequest,
  type SaveProjectResult
} from '../shared/ipc'

const isSmokeTest = process.env['PROMETHEUS_SMOKE_TEST'] === '1'

const PROJECT_FILTERS = [
  { name: 'Prometheus project', extensions: ['pdproj', 'json'] }
]

function isSaveProjectRequest(value: unknown): value is SaveProjectRequest {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as { filePath?: unknown; content?: unknown }
  return (
    (candidate.filePath === null || typeof candidate.filePath === 'string') &&
    typeof candidate.content === 'string'
  )
}

function isExportPdfRequest(value: unknown): value is ExportPdfRequest {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as {
    suggestedName?: unknown
    html?: unknown
    headerText?: unknown
  }
  return (
    typeof candidate.suggestedName === 'string' &&
    typeof candidate.html === 'string' &&
    typeof candidate.headerText === 'string'
  )
}

function isExportTextRequest(value: unknown): value is ExportTextRequest {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as {
    suggestedName?: unknown
    content?: unknown
    extension?: unknown
    filterName?: unknown
  }
  return (
    typeof candidate.suggestedName === 'string' &&
    typeof candidate.content === 'string' &&
    typeof candidate.extension === 'string' &&
    typeof candidate.filterName === 'string'
  )
}

function isExportLatexRequest(value: unknown): value is ExportLatexRequest {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as {
    bundleFolderName?: unknown
    texFileName?: unknown
    texContent?: unknown
    assets?: unknown
  }
  if (
    typeof candidate.bundleFolderName !== 'string' ||
    typeof candidate.texFileName !== 'string' ||
    typeof candidate.texContent !== 'string' ||
    !Array.isArray(candidate.assets)
  ) {
    return false
  }

  return candidate.assets.every((asset) => {
    if (typeof asset !== 'object' || asset === null) return false
    const entry = asset as { relativePath?: unknown; base64Png?: unknown }
    return (
      typeof entry.relativePath === 'string' && typeof entry.base64Png === 'string'
    )
  })
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function registerIpcHandlers(): void {
  ipcMain.handle(
    IPC_CHANNELS.openProject,
    async (): Promise<OpenProjectResult> => {
      const result = await dialog.showOpenDialog({
        title: 'Open Prometheus project',
        properties: ['openFile'],
        filters: PROJECT_FILTERS
      })

      const filePath = result.filePaths[0]
      if (result.canceled || !filePath) return { canceled: true }

      const content = await readFile(filePath, 'utf8')
      return { canceled: false, filePath, content }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.saveProject,
    async (_event, request: unknown): Promise<SaveProjectResult> => {
      if (!isSaveProjectRequest(request)) {
        throw new Error('Invalid save request received from the renderer.')
      }

      let filePath = request.filePath
      if (!filePath) {
        const result = await dialog.showSaveDialog({
          title: 'Save Prometheus project',
          defaultPath: 'untitled.pdproj',
          filters: PROJECT_FILTERS
        })
        if (result.canceled || !result.filePath) return { canceled: true }
        filePath = result.filePath
      }

      await writeFile(filePath, request.content, 'utf8')
      return { canceled: false, filePath }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.exportPdf,
    async (_event, request: unknown): Promise<ExportPdfResult> => {
      if (!isExportPdfRequest(request)) {
        throw new Error('Invalid PDF export request received from the renderer.')
      }

      const result = await dialog.showSaveDialog({
        title: 'Export PDF report',
        defaultPath: request.suggestedName,
        filters: [{ name: 'PDF document', extensions: ['pdf'] }]
      })
      if (result.canceled || !result.filePath) return { canceled: true }

      const tempPath = join(app.getPath('temp'), `prometheus-report-${Date.now()}.html`)
      const pdfWindow = new BrowserWindow({
        show: false,
        webPreferences: {
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
          javascript: false
        }
      })

      try {
        await writeFile(tempPath, request.html, 'utf8')
        await pdfWindow.loadFile(tempPath)
        const pdf = await pdfWindow.webContents.printToPDF({
          printBackground: true,
          pageSize: 'A4',
          margins: { top: 0.55, bottom: 0.65, left: 0.55, right: 0.55 },
          displayHeaderFooter: true,
          headerTemplate: `<div style="width:100%;padding:0 8mm;font-size:7px;color:#98a2b3;display:flex;justify-content:space-between;"><span>${escapeHtml(
            request.headerText
          )}</span><span>Prometheus Design Tool</span></div>`,
          footerTemplate:
            '<div style="width:100%;font-size:7px;color:#98a2b3;text-align:center;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>'
        })
        await writeFile(result.filePath, pdf)
        return { canceled: false, filePath: result.filePath }
      } finally {
        pdfWindow.destroy()
        await rm(tempPath, { force: true })
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.exportText,
    async (_event, request: unknown): Promise<ExportTextResult> => {
      if (!isExportTextRequest(request)) {
        throw new Error('Invalid text export request received from the renderer.')
      }

      const result = await dialog.showSaveDialog({
        title: 'Export diagram',
        defaultPath: request.suggestedName,
        filters: [{ name: request.filterName, extensions: [request.extension] }]
      })
      if (result.canceled || !result.filePath) return { canceled: true }

      await writeFile(result.filePath, request.content, 'utf8')
      return { canceled: false, filePath: result.filePath }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.exportLatex,
    async (_event, request: unknown): Promise<ExportLatexResult> => {
      if (!isExportLatexRequest(request)) {
        throw new Error('Invalid LaTeX export request received from the renderer.')
      }

      const result = await dialog.showOpenDialog({
        title: 'Choose where to export the LaTeX report',
        properties: ['openDirectory', 'createDirectory']
      })
      const parent = result.filePaths[0]
      if (result.canceled || !parent) return { canceled: true }

      const folderName =
        request.bundleFolderName
          .replace(/[^a-zA-Z0-9._-]/g, '-')
          .replace(/^\.+$/, '') || 'prometheus-report'
      const folderPath = join(parent, folderName)
      await mkdir(folderPath, { recursive: true })

      const texFileName = basename(request.texFileName)
      await writeFile(join(folderPath, texFileName), request.texContent, 'utf8')

      for (const asset of request.assets) {
        const target = resolve(folderPath, asset.relativePath)
        if (!target.startsWith(`${folderPath}${sep}`)) {
          throw new Error(`Invalid LaTeX asset path: ${asset.relativePath}`)
        }
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, Buffer.from(asset.base64Png, 'base64'))
      }

      return { canceled: false, folderPath }
    }
  )
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    backgroundColor: '#f6f7fb',
    title: 'Prometheus Design Tool',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  window.on('ready-to-show', () => {
    if (!isSmokeTest) window.show()
  })

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (devServerUrl) {
    void window.loadURL(devServerUrl)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  if (isSmokeTest) {
    window.webContents.once('did-finish-load', () => {
      console.log('PROMETHEUS_SMOKE_TEST_OK')
      setTimeout(() => app.quit(), 500)
    })
  }
}

app.whenReady().then(() => {
  registerIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
