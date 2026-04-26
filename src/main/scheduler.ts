import { BrowserWindow } from 'electron'
import cron from 'node-cron'

let schedulerTask: cron.ScheduledTask | null = null

export function startScheduler(mainWindow: BrowserWindow): void {
  // 매일 오전 9시에 자동 루틴 분석 실행
  schedulerTask = cron.schedule('0 9 * * *', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('scheduler:run-routine')
    }
  })

  // 앱 시작 시 즉시 한 번 실행 (어제 수정된 파일 체크)
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('scheduler:run-routine')
    }
  }, 5000)
}

export function stopScheduler(): void {
  if (schedulerTask) {
    schedulerTask.stop()
    schedulerTask = null
  }
}
