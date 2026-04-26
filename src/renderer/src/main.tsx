import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Electron preload가 없는 환경(브라우저 직접 접근)을 위한 안전 stub
if (typeof window !== 'undefined' && !window.api) {
  const noop = (): Promise<null> => Promise.resolve(null)
  const noopBool = (): Promise<boolean> => Promise.resolve(false)
  ;(window as unknown as { api: unknown }).api = {
    getBaseDir: noop,
    setBaseDir: noop,
    listBooks: (): Promise<[]> => Promise.resolve([]),
    createBook: noop,
    openBook: noop,
    getLastBook: noop,
    readDirectoryTree: (): Promise<[]> => Promise.resolve([]),
    getMetadata: noop,
    saveMetadata: noopBool,
    readDoc: (): Promise<string> => Promise.resolve(''),
    writeDoc: noopBool,
    deleteDoc: noopBool,
    createChapter: noop,
    createSubchapter: noop,
    renameDoc: noop,
    updateLastModified: noop,
    analyzeDoc: (): Promise<never> => Promise.reject(new Error('Electron 환경에서만 사용 가능합니다.')),
    getAnalysis: noop,
    getCharacters: (): Promise<{ characters: []; relationships: [] }> => Promise.resolve({ characters: [], relationships: [] }),
    saveCharacters: noopBool,
    runRoutine: (): Promise<never> => Promise.reject(new Error('Electron 환경에서만 사용 가능합니다.')),
    getRoutineReports: (): Promise<[]> => Promise.resolve([]),
    getApiKeyStatus: (): Promise<boolean> => Promise.resolve(false),
    getTheme: (): Promise<'dark' | 'light'> => Promise.resolve('dark'),
    setTheme: (): Promise<null> => Promise.resolve(null),
    getLastDoc: (): Promise<null> => Promise.resolve(null),
    setLastDoc: (): Promise<null> => Promise.resolve(null),
    setTitleBarTheme: (): Promise<null> => Promise.resolve(null),
    onSchedulerRun: () => () => {},
  }
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
