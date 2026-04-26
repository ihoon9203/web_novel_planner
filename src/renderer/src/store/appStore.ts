import { create } from 'zustand'
import type { WorkspaceMetadata, SubChapter, AnalysisResult, CharacterData, RoutineReport, Book } from '../../../types'

interface AppState {
  // 기본 디렉토리 & 책 목록
  baseDir: string | null
  books: Book[]

  // 활성 책 (워크스페이스)
  workspacePath: string | null
  metadata: WorkspaceMetadata | null

  // 에디터
  activeSubId: string | null
  activeContent: string
  isSaving: boolean
  editorMode: 'edit' | 'preview'
  theme: 'dark' | 'light'

  // 분석
  activeAnalysis: AnalysisResult | null
  isAnalyzing: boolean

  // 캐릭터
  characterData: CharacterData
  selectedCharacterId: string | null

  // 루틴
  routineReports: RoutineReport[]
  isRunningRoutine: boolean
  routineError: string | null

  // 탭
  activeTab: 'editor' | 'characters' | 'routine'

  // 사이드바 상태
  expandedChapters: Set<string>
  fileTreeVersion: number

  // 액션
  setBaseDir: (dir: string) => void
  setBooks: (books: Book[]) => void
  setWorkspace: (path: string, meta: WorkspaceMetadata) => void
  clearWorkspace: () => void
  setMetadata: (meta: WorkspaceMetadata) => void
  setActiveDoc: (subId: string | null, content: string) => void
  setContent: (content: string) => void
  setSaving: (saving: boolean) => void
  setEditorMode: (mode: 'edit' | 'preview') => void
  setTheme: (theme: 'dark' | 'light') => void
  setActiveAnalysis: (analysis: AnalysisResult | null) => void
  setAnalyzing: (analyzing: boolean) => void
  setCharacterData: (data: CharacterData) => void
  setSelectedCharacter: (id: string | null) => void
  setRoutineReports: (reports: RoutineReport[]) => void
  setRunningRoutine: (running: boolean) => void
  setRoutineError: (error: string | null) => void
  setActiveTab: (tab: 'editor' | 'characters' | 'routine') => void
  toggleChapter: (chapterId: string) => void
  markAnalyzed: (subId: string, analyzedAt: string) => void
  incrementFileTreeVersion: () => void
}

export const useAppStore = create<AppState>((set) => ({
  baseDir: null,
  books: [],
  workspacePath: null,
  metadata: null,
  activeSubId: null,
  activeContent: '',
  isSaving: false,
  editorMode: 'edit',
  theme: 'dark',
  activeAnalysis: null,
  isAnalyzing: false,
  characterData: { characters: [], relationships: [] },
  selectedCharacterId: null,
  routineReports: [],
  isRunningRoutine: false,
  routineError: null,
  activeTab: 'editor',
  expandedChapters: new Set(),
  fileTreeVersion: 0,

  setBaseDir: (dir) => set({ baseDir: dir }),
  setBooks: (books) => set({ books }),
  setWorkspace: (path, meta) => set({
    workspacePath: path,
    metadata: meta,
    expandedChapters: new Set(meta?.chapters.map((c) => c.id) ?? []),
    activeSubId: null,
    activeContent: '',
    activeAnalysis: null,
  }),
  clearWorkspace: () => set({
    workspacePath: null,
    metadata: null,
    activeSubId: null,
    activeContent: '',
    activeAnalysis: null,
    expandedChapters: new Set(),
  }),
  setMetadata: (meta) => set({ metadata: meta }),
  setActiveDoc: (subId, content) => set({ activeSubId: subId, activeContent: content, activeAnalysis: null }),
  setContent: (content) => set({ activeContent: content }),
  setSaving: (saving) => set({ isSaving: saving }),
  setEditorMode: (mode) => set({ editorMode: mode }),
  setTheme: (theme) => set({ theme }),
  setActiveAnalysis: (analysis) => set({ activeAnalysis: analysis }),
  setAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),
  setCharacterData: (data) => set({ characterData: data }),
  setSelectedCharacter: (id) => set({ selectedCharacterId: id }),
  setRoutineReports: (reports) => set({ routineReports: reports }),
  setRunningRoutine: (running) => set({ isRunningRoutine: running }),
  setRoutineError: (error) => set({ routineError: error }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  toggleChapter: (chapterId) =>
    set((state) => {
      const next = new Set(state.expandedChapters)
      if (next.has(chapterId)) next.delete(chapterId)
      else next.add(chapterId)
      return { expandedChapters: next }
    }),
  incrementFileTreeVersion: () => set((state) => ({ fileTreeVersion: state.fileTreeVersion + 1 })),
  markAnalyzed: (subId, analyzedAt) =>
    set((state) => {
      if (!state.metadata) return {}
      return {
        metadata: {
          ...state.metadata,
          chapters: state.metadata.chapters.map((c) => ({
            ...c,
            subchapters: c.subchapters.map((s) =>
              s.id === subId ? { ...s, analyzed: true, analyzedAt } : s
            ),
          })),
        },
      }
    }),
}))

// 현재 활성 소챕터 정보 헬퍼
// activeSubId는 과거 스타일 ID(sub1_1) 또는 상대 경로(ch1/sub1_1.md) 모두 허용
export function getActiveSubChapter(metadata: WorkspaceMetadata | null, activeSubId: string | null): SubChapter | null {
  if (!metadata || !activeSubId) return null
  for (const chapter of metadata.chapters) {
    const sub = chapter.subchapters.find((s) => s.id === activeSubId || s.fileName === activeSubId)
    if (sub) return sub
  }
  return null
}
