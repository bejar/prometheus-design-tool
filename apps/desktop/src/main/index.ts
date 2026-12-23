import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeTheme,
  screen,
  type MenuItemConstructorOptions
} from 'electron'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve, sep } from 'node:path'
import {
  IPC_CHANNELS,
  type AppInfo,
  type ExportLatexRequest,
  type ExportLatexResult,
  type ExportPdfRequest,
  type ExportPdfResult,
  type ExportTextRequest,
  type ExportTextResult,
  type MenuLabels,
  type OpenProjectResult,
  type SaveProjectRequest,
  type SaveProjectResult
} from '../shared/ipc'
import { SessionStateStore, sanitizeWindowBounds } from './sessionState'

const isSmokeTest = process.env['PROMETHEUS_SMOKE_TEST'] === '1'

const THEME_BACKGROUND = { light: '#f6f7fb', dark: '#0f141d' } as const

function themeBackground(): string {
  return nativeTheme.shouldUseDarkColors ? THEME_BACKGROUND.dark : THEME_BACKGROUND.light
}

const PROJECT_EXTENSIONS = ['pdproj', 'json']

function isOpenProjectRequest(value: unknown): value is { title: string; filterName: string } {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as { title?: unknown; filterName?: unknown }
  return typeof candidate.title === 'string' && typeof candidate.filterName === 'string'
}

function isSaveProjectRequest(value: unknown): value is SaveProjectRequest {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as {
    filePath?: unknown
    content?: unknown
    title?: unknown
    filterName?: unknown
  }
  return (
    (candidate.filePath === null || typeof candidate.filePath === 'string') &&
    typeof candidate.content === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.filterName === 'string'
  )
}

function isExportPdfRequest(value: unknown): value is ExportPdfRequest {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as {
    suggestedName?: unknown
    html?: unknown
    headerText?: unknown
    title?: unknown
    filterName?: unknown
    pageLabel?: unknown
    pageOfLabel?: unknown
  }
  return (
    typeof candidate.suggestedName === 'string' &&
    typeof candidate.html === 'string' &&
    typeof candidate.headerText === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.filterName === 'string' &&
    typeof candidate.pageLabel === 'string' &&
    typeof candidate.pageOfLabel === 'string'
  )
}

function isExportTextRequest(value: unknown): value is ExportTextRequest {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as {
    suggestedName?: unknown
    content?: unknown
    extension?: unknown
    filterName?: unknown
    title?: unknown
  }
  return (
    typeof candidate.suggestedName === 'string' &&
    typeof candidate.content === 'string' &&
    typeof candidate.extension === 'string' &&
    typeof candidate.filterName === 'string' &&
    typeof candidate.title === 'string'
  )
}

function isExportLatexRequest(value: unknown): value is ExportLatexRequest {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as {
    bundleFolderName?: unknown
    texFileName?: unknown
    texContent?: unknown
    assets?: unknown
    title?: unknown
  }
  if (
    typeof candidate.bundleFolderName !== 'string' ||
    typeof candidate.texFileName !== 'string' ||
    typeof candidate.texContent !== 'string' ||
    typeof candidate.title !== 'string' ||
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

const MENU_LABEL_KEYS: Array<keyof MenuLabels> = [
  'file',
  'edit',
  'view',
  'window',
  'help',
  'quit',
  'undo',
  'redo',
  'cut',
  'copy',
  'paste',
  'selectAll',
  'reload',
  'toggleDevTools',
  'minimize',
  'close',
  'about',
  'aboutDetail',
  'version'
]

function isMenuLabels(value: unknown): value is MenuLabels {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return MENU_LABEL_KEYS.every((key) => typeof candidate[key] === 'string')
}

function installMenu(labels: MenuLabels): void {
  const template: MenuItemConstructorOptions[] = [
    {
      label: labels.file,
      submenu: [{ role: 'quit', label: labels.quit }]
    },
    {
      label: labels.edit,
      submenu: [
        { role: 'undo', label: labels.undo },
        { role: 'redo', label: labels.redo },
        { type: 'separator' },
        { role: 'cut', label: labels.cut },
        { role: 'copy', label: labels.copy },
        { role: 'paste', label: labels.paste },
        { role: 'selectAll', label: labels.selectAll }
      ]
    },
    {
      label: labels.view,
      submenu: [
        { role: 'reload', label: labels.reload },
        { role: 'toggleDevTools', label: labels.toggleDevTools }
      ]
    },
    {
      label: labels.window,
      submenu: [
        { role: 'minimize', label: labels.minimize },
        { role: 'close', label: labels.close }
      ]
    },
    {
      label: labels.help,
      submenu: [
        {
          label: labels.about,
          click: () => {
            void dialog.showMessageBox({
              title: labels.about,
              message: labels.about,
              detail: `${labels.aboutDetail}\n\n${labels.version} ${app.getVersion()}`,
              buttons: ['OK']
            })
          }
        }
      ]
    }
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function registerIpcHandlers(sessionState: SessionStateStore): void {
  ipcMain.handle(IPC_CHANNELS.appInfo, (): AppInfo => ({ version: app.getVersion() }))

  ipcMain.on(IPC_CHANNELS.setMenuLabels, (_event, value: unknown) => {
    if (!isMenuLabels(value)) return
    installMenu(value)
  })

  ipcMain.on(IPC_CHANNELS.setTheme, (_event, value: unknown) => {
    if (value === 'light' || value === 'dark' || value === 'system') {
      nativeTheme.themeSource = value
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.openProject,
    async (_event, request: unknown): Promise<OpenProjectResult> => {
      if (!isOpenProjectRequest(request)) {
        throw new Error('ERR_INVALID_OPEN_REQUEST')
      }

      const result = await dialog.showOpenDialog({
        title: request.title,
        defaultPath: sessionState.lastDirectory ?? undefined,
        properties: ['openFile'],
        filters: [{ name: request.filterName, extensions: PROJECT_EXTENSIONS }]
      })

      const filePath = result.filePaths[0]
      if (result.canceled || !filePath) return { canceled: true }
      sessionState.rememberDirectory(filePath)

      const content = await readFile(filePath, 'utf8')
      return { canceled: false, filePath, content }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.saveProject,
    async (_event, request: unknown): Promise<SaveProjectResult> => {
      if (!isSaveProjectRequest(request)) {
        throw new Error('ERR_INVALID_SAVE_REQUEST')
      }

      let filePath = request.filePath
      if (!filePath) {
        const result = await dialog.showSaveDialog({
          title: request.title,
          defaultPath: sessionState.lastDirectory
            ? join(sessionState.lastDirectory, 'untitled.pdproj')
            : 'untitled.pdproj',
          filters: [{ name: request.filterName, extensions: PROJECT_EXTENSIONS }]
        })
        if (result.canceled || !result.filePath) return { canceled: true }
        filePath = result.filePath
      }

      await writeFile(filePath, request.content, 'utf8')
      sessionState.rememberDirectory(filePath)
      return { canceled: false, filePath }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.exportPdf,
    async (_event, request: unknown): Promise<ExportPdfResult> => {
      if (!isExportPdfRequest(request)) {
        throw new Error('ERR_INVALID_PDF_EXPORT_REQUEST')
      }

      const result = await dialog.showSaveDialog({
        title: request.title,
        defaultPath: sessionState.lastDirectory
          ? join(sessionState.lastDirectory, request.suggestedName)
          : request.suggestedName,
        filters: [{ name: request.filterName, extensions: ['pdf'] }]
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
          footerTemplate: `<div style="width:100%;font-size:7px;color:#98a2b3;text-align:center;">${escapeHtml(
            request.pageLabel
          )} <span class="pageNumber"></span> ${escapeHtml(
            request.pageOfLabel
          )} <span class="totalPages"></span></div>`
        })
        await writeFile(result.filePath, pdf)
        sessionState.rememberDirectory(result.filePath)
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
        throw new Error('ERR_INVALID_TEXT_EXPORT_REQUEST')
      }

      const result = await dialog.showSaveDialog({
        title: request.title,
        defaultPath: sessionState.lastDirectory
          ? join(sessionState.lastDirectory, request.suggestedName)
          : request.suggestedName,
        filters: [{ name: request.filterName, extensions: [request.extension] }]
      })
      if (result.canceled || !result.filePath) return { canceled: true }

      await writeFile(result.filePath, request.content, 'utf8')
      sessionState.rememberDirectory(result.filePath)
      return { canceled: false, filePath: result.filePath }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.exportLatex,
    async (_event, request: unknown): Promise<ExportLatexResult> => {
      if (!isExportLatexRequest(request)) {
        throw new Error('ERR_INVALID_LATEX_EXPORT_REQUEST')
      }

      const result = await dialog.showOpenDialog({
        title: request.title,
        defaultPath: sessionState.lastDirectory ?? undefined,
        properties: ['openDirectory', 'createDirectory']
      })
      const parent = result.filePaths[0]
      if (result.canceled || !parent) return { canceled: true }
      sessionState.rememberDirectoryPath(parent)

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

function createWindow(sessionState: SessionStateStore): void {
  const displays = screen.getAllDisplays().map((display) => display.workArea)
  const bounds = sanitizeWindowBounds(sessionState.get().window, displays, {
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680
  })

  const window = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    ...(bounds.x !== undefined && bounds.y !== undefined
      ? { x: bounds.x, y: bounds.y }
      : {}),
    minWidth: 1024,
    minHeight: 680,
    show: false,
    backgroundColor: themeBackground(),
    title: 'Prometheus Design Tool',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  if (bounds.maximized) window.maximize()

  const syncWindowTheme = (): void => {
    if (!window.isDestroyed()) window.setBackgroundColor(themeBackground())
  }
  nativeTheme.on('updated', syncWindowTheme)
  window.on('closed', () => nativeTheme.removeListener('updated', syncWindowTheme))

  let saveTimer: ReturnType<typeof setTimeout> | undefined
  const persistBounds = (): void => {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      if (window.isDestroyed()) return
      sessionState.setWindow({
        ...window.getNormalBounds(),
        maximized: window.isMaximized()
      })
    }, 400)
  }
  const persistBoundsNow = (): void => {
    if (saveTimer) clearTimeout(saveTimer)
    if (window.isDestroyed()) return
    sessionState.setWindow({
      ...window.getNormalBounds(),
      maximized: window.isMaximized()
    })
  }
  window.on('resize', persistBounds)
  window.on('move', persistBounds)
  window.on('maximize', persistBounds)
  window.on('unmaximize', persistBounds)
  window.on('close', persistBoundsNow)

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
  const sessionState = new SessionStateStore(app.getPath('userData'))
  sessionState.load()
  registerIpcHandlers(sessionState)
  createWindow(sessionState)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow(sessionState)
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
