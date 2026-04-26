import { app, BrowserWindow, shell } from 'electron'
import { join, resolve } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { config as dotenvConfig } from 'dotenv'

// Windows GPU 렌더 크래시로 인한 검은 화면 방지 (소프트웨어 렌더링 사용)
app.disableHardwareAcceleration()

// 프로젝트 루트의 .env 파일 로드 (빌드 경로: out/main/ → ../../.env)
dotenvConfig({ path: resolve(__dirname, '../../.env') })
if (!process.env.ANTHROPIC_API_KEY) {
  dotenvConfig({ path: resolve(process.cwd(), '.env') })
}
import { registerIpcHandlers } from './ipc'
import { startScheduler } from './scheduler'

function createWindow(): BrowserWindow {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    show: true,
    backgroundColor: '#1e1e1e',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#252526',
      symbolColor: '#d4d4d4',
      height: 32,
    },
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return mainWindow
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.webnovel.planner')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  const mainWindow = createWindow()
  registerIpcHandlers(mainWindow)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })

  // 앱 시작 시 어제 수정된 파일 루틴 분석 스케줄러 시작
  startScheduler(mainWindow)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
