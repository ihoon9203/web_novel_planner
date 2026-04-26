import React, { useEffect, useCallback } from 'react'
import { useAppStore } from './store/appStore'
import Sidebar from './components/Sidebar/Sidebar'
import EditorView from './components/Editor/EditorView'
import CharactersView from './components/Characters/CharactersView'
import RoutineView from './components/Routine/RoutineView'
import { BookOpen, Users, ClipboardList, AlertCircle, FolderOpen, Sun, Moon, PanelLeft, PanelLeftClose } from 'lucide-react'

export default function App(): React.ReactElement {
  const {
    baseDir, workspacePath, metadata,
    activeTab, setActiveTab,
    activeSubId, setActiveDoc,
    setBaseDir, setBooks, setWorkspace,
    setRoutineReports, setRunningRoutine, setRoutineError,
    isRunningRoutine, theme, setTheme,
  } = useAppStore()

  // 스케줄러 이벤트 수신 (앱 시작 시 어제 파일 자동 루틴)
  const runAutoRoutine = useCallback(async () => {
    if (!workspacePath || !metadata || isRunningRoutine) return
    setRunningRoutine(true)
    setRoutineError(null)
    try {
      await window.api.runRoutine(workspacePath, metadata)
      const reports = await window.api.getRoutineReports(workspacePath)
      if (reports) setRoutineReports(reports)
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      if (!msg.includes('Electron 환경')) {
        setRoutineError(msg)
      }
    } finally {
      setRunningRoutine(false)
    }
  }, [workspacePath, metadata, isRunningRoutine, setRunningRoutine, setRoutineError, setRoutineReports])

  // 저장된 테마 로드
  useEffect(() => {
    if (!window.api?.getTheme) return
    window.api.getTheme().then((saved) => {
      setTheme(saved)
      document.documentElement.classList.toggle('light', saved === 'light')
      window.api.setTitleBarTheme(saved)
    })
  }, [setTheme])

  async function handleToggleTheme(): Promise<void> {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.classList.toggle('light', next === 'light')
    await window.api.setTheme(next)
    await window.api.setTitleBarTheme(next)
  }

  useEffect(() => {
    if (!window.api?.getBaseDir) return
    window.api.getBaseDir().then(async (dir) => {
      if (!dir) return
      setBaseDir(dir)
      const bookList = await window.api.listBooks(dir)
      setBooks(bookList ?? [])
      const lastBook = await window.api.getLastBook()
      if (lastBook) {
        const result = await window.api.openBook(lastBook)
        if (result) {
          setWorkspace(result.path, result.metadata)
          const lastDoc = await window.api.getLastDoc(result.path)
          if (lastDoc) {
            const content = await window.api.readDoc(result.path, lastDoc)
            if (content !== null) {
              setActiveDoc(lastDoc, content)
              setActiveTab('editor')
            }
          }
        }
      }
    })
  }, [setBaseDir, setBooks, setWorkspace, setActiveDoc, setActiveTab])

  // 문서가 바뀔 때마다 저장
  useEffect(() => {
    if (!workspacePath || !activeSubId || !window.api?.setLastDoc) return
    window.api.setLastDoc(workspacePath, activeSubId)
  }, [workspacePath, activeSubId])

  async function handleSetBaseDir(): Promise<void> {
    const dir = await window.api.setBaseDir()
    if (!dir) return
    setBaseDir(dir)
    const bookList = await window.api.listBooks(dir)
    setBooks(bookList ?? [])
  }

  useEffect(() => {
    // window.api가 없는 환경(브라우저 직접 접근)에서는 스케줄러 무시
    if (!window.api?.onSchedulerRun) return
    const cleanup = window.api.onSchedulerRun(runAutoRoutine)
    return () => { cleanup() }
  }, [runAutoRoutine])

  const [sidebarVisible, setSidebarVisible] = React.useState(true)

  const tabs = [
    { id: 'editor' as const, label: '글쓰기', icon: BookOpen },
    { id: 'characters' as const, label: '캐릭터', icon: Users },
    { id: 'routine' as const, label: '루틴 분석', icon: ClipboardList },
  ]

  if (!baseDir) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-bg-primary text-text-primary select-none gap-4">
        <BookOpen size={48} className="text-text-muted" />
        <h2 className="text-lg font-semibold">웹소설 플래너에 오신 것을 환영합니다</h2>
        <p className="text-sm text-text-secondary text-center max-w-xs">
          모든 작품을 저장할 기본 디렉토리를 선택하세요
        </p>
        <button onClick={handleSetBaseDir} className="btn-primary flex items-center gap-2">
          <FolderOpen size={16} />
          기본 디렉토리 선택
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-bg-primary text-text-primary select-none">
      {/* 상단 탭바 (타이틀바 영역 포함) */}
      <div className="flex items-center bg-bg-secondary border-b border-border" style={{ paddingTop: '8px', minHeight: '40px', WebkitAppRegion: 'drag' } as React.CSSProperties}>
        {/* 사이드바 토글 - 에디터 탭에서만 */}
        {activeTab === 'editor' && (
          <div style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
            <button
              onClick={() => setSidebarVisible((v) => !v)}
              className="ml-2 p-1.5 rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
              title={sidebarVisible ? '사이드바 숨기기' : '사이드바 표시'}
            >
              {sidebarVisible ? <PanelLeftClose size={14} /> : <PanelLeft size={14} />}
            </button>
          </div>
        )}
        {/* 타이틀 */}
        <div className="px-4 text-sm font-semibold text-text-secondary" style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}>
          웹소설 플래너
        </div>
        {/* 탭 */}
        <div className="flex items-end gap-1" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2 text-sm transition-colors duration-150 border-b-2 ${
                  isActive
                    ? 'border-blue-400 text-blue-400 bg-bg-primary'
                    : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-bg-hover'
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* 테마 토글 + AI 절대 룰 배지 */}
        <div className="ml-auto mr-36 flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <button
            onClick={handleToggleTheme}
            className="p-1.5 rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
            title={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <div className="flex items-center gap-1.5 text-xs text-amber-500 opacity-70">
            <AlertCircle size={12} />
            AI는 글을 대신 쓰지 않습니다
          </div>
        </div>
      </div>

      {/* 메인 레이아웃 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 좌측 사이드바 - 에디터 탭에서만, 토글 가능 */}
        {activeTab === 'editor' && sidebarVisible && <Sidebar />}

        {/* 콘텐츠 영역 */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'editor' && <EditorView />}
          {activeTab === 'characters' && <CharactersView />}
          {activeTab === 'routine' && <RoutineView onManualRun={runAutoRoutine} />}
        </div>
      </div>
    </div>
  )
}
