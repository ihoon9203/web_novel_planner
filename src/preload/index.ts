import { contextBridge, ipcRenderer } from 'electron'
import type { WorkspaceMetadata } from '../types'

const api = {
  // 기본 디렉토리 & 책 관리
  getBaseDir: () => ipcRenderer.invoke('fs:get-base-dir'),
  setBaseDir: () => ipcRenderer.invoke('fs:set-base-dir'),
  listBooks: (baseDir: string) => ipcRenderer.invoke('fs:list-books', baseDir),
  createBook: (baseDir: string, name: string) => ipcRenderer.invoke('fs:create-book', baseDir, name),
  openBook: (bookPath: string) => ipcRenderer.invoke('fs:open-book', bookPath),
  getLastBook: () => ipcRenderer.invoke('settings:get-last-book'),
  readDirectoryTree: (wsPath: string) => ipcRenderer.invoke('fs:read-directory-tree', wsPath),

  // 파일시스템
  getMetadata: (wsPath: string) => ipcRenderer.invoke('fs:get-metadata', wsPath),
  saveMetadata: (wsPath: string, meta: WorkspaceMetadata) => ipcRenderer.invoke('fs:save-metadata', wsPath, meta),
  readDoc: (wsPath: string, fileName: string) => ipcRenderer.invoke('fs:read-doc', wsPath, fileName),
  writeDoc: (wsPath: string, fileName: string, content: string) => ipcRenderer.invoke('fs:write-doc', wsPath, fileName, content),
  deleteDoc: (wsPath: string, fileName: string) => ipcRenderer.invoke('fs:delete-doc', wsPath, fileName),
  createChapter: (wsPath: string, meta: WorkspaceMetadata, title: string) => ipcRenderer.invoke('fs:create-chapter', wsPath, meta, title),
  createSubchapter: (wsPath: string, meta: WorkspaceMetadata, chapterId: string, title: string) => ipcRenderer.invoke('fs:create-subchapter', wsPath, meta, chapterId, title),
  renameDoc: (wsPath: string, meta: WorkspaceMetadata, subId: string, newTitle: string) => ipcRenderer.invoke('fs:rename-doc', wsPath, meta, subId, newTitle),
  updateLastModified: (wsPath: string, meta: WorkspaceMetadata, subId: string) => ipcRenderer.invoke('fs:update-last-modified', wsPath, meta, subId),

  // AI 분석
  analyzeDoc: (wsPath: string, subId: string, content: string) => ipcRenderer.invoke('ai:analyze-doc', wsPath, subId, content),
  getAnalysis: (wsPath: string, subId: string) => ipcRenderer.invoke('ai:get-analysis', wsPath, subId),
  getCharacters: (wsPath: string) => ipcRenderer.invoke('ai:get-characters', wsPath),
  saveCharacters: (wsPath: string, data: unknown) => ipcRenderer.invoke('ai:save-characters', wsPath, data),

  // 루틴
  runRoutine: (wsPath: string, meta: WorkspaceMetadata, targetDate?: string) => ipcRenderer.invoke('ai:run-routine', wsPath, meta, targetDate),
  getRoutineReports: (wsPath: string) => ipcRenderer.invoke('ai:get-routine-reports', wsPath),

  // 설정
  getApiKeyStatus: () => ipcRenderer.invoke('settings:get-api-key-status'),
  getTheme: (): Promise<'dark' | 'light'> => ipcRenderer.invoke('settings:get-theme'),
  setTheme: (theme: 'dark' | 'light') => ipcRenderer.invoke('settings:set-theme', theme),
  getLastDoc: (wsPath: string): Promise<string | null> => ipcRenderer.invoke('settings:get-last-doc', wsPath),
  setLastDoc: (wsPath: string, docPath: string) => ipcRenderer.invoke('settings:set-last-doc', wsPath, docPath),
  setTitleBarTheme: (theme: 'dark' | 'light') => ipcRenderer.invoke('settings:set-title-bar-theme', theme),

  // 유틸리티
  copyImageFromPath: (wsPath: string, srcPath: string) => ipcRenderer.invoke('fs:copy-image-from-path', wsPath, srcPath) as Promise<string | null>,
  showInFolder: (wsPath: string, fileName: string) => ipcRenderer.invoke('fs:show-in-folder', wsPath, fileName),

  // 스케줄러 이벤트 수신
  onSchedulerRun: (callback: () => void) => {
    ipcRenderer.on('scheduler:run-routine', callback)
    return () => ipcRenderer.removeListener('scheduler:run-routine', callback)
  },
}

contextBridge.exposeInMainWorld('api', api)

export type ElectronAPI = typeof api
