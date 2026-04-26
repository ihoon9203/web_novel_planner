import React, { useState } from 'react'
import { useAppStore } from '../../store/appStore'
import {
  BookOpen, Plus, ChevronRight, ChevronDown,
  FileText, Folder, FolderOpen, ArrowLeft,
} from 'lucide-react'
import type { Book } from '../../../../types'

export default function Sidebar(): React.ReactElement {
  const {
    baseDir, books, workspacePath, metadata,
    activeSubId, expandedChapters,
    setBooks, setWorkspace, clearWorkspace, setMetadata, setActiveDoc, toggleChapter,
  } = useAppStore()

  const [showNewBook, setShowNewBook] = useState(false)
  const [newBookName, setNewBookName] = useState('')
  const [showNewChapter, setShowNewChapter] = useState(false)
  const [newChapterTitle, setNewChapterTitle] = useState('')
  const [createEpisodeForChapter, setCreateEpisodeForChapter] = useState<string | null>(null)
  const [newEpisodeTitle, setNewEpisodeTitle] = useState('')

  async function handleCreateBook(): Promise<void> {
    if (!baseDir || !newBookName.trim()) return
    try {
      const result = await window.api.createBook(baseDir, newBookName.trim())
      if (!result) return
      setBooks([...books, { name: result.name, path: result.path }])
      setWorkspace(result.path, result.metadata)
      setNewBookName('')
      setShowNewBook(false)
    } catch (err) {
      alert(`책을 만들 수 없습니다: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  async function handleOpenBook(book: Book): Promise<void> {
    try {
      const result = await window.api.openBook(book.path)
      if (!result) return
      setWorkspace(result.path, result.metadata)
    } catch (err) {
      alert(`책을 열 수 없습니다: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  async function handleCreateChapter(): Promise<void> {
    if (!workspacePath || !metadata || !newChapterTitle.trim()) return
    const updated = await window.api.createChapter(workspacePath, metadata, newChapterTitle.trim())
    if (!updated) return
    setMetadata(updated)
    const newChapter = updated.chapters[updated.chapters.length - 1]
    if (newChapter && !expandedChapters.has(newChapter.id)) toggleChapter(newChapter.id)
    setNewChapterTitle('')
    setShowNewChapter(false)
  }

  async function handleCreateEpisode(chapterId: string): Promise<void> {
    if (!workspacePath || !metadata || !newEpisodeTitle.trim()) return
    const updated = await window.api.createSubchapter(workspacePath, metadata, chapterId, newEpisodeTitle.trim())
    if (!updated) return
    setMetadata(updated)
    setNewEpisodeTitle('')
    setCreateEpisodeForChapter(null)
  }

  async function handleOpenEpisode(fileName: string): Promise<void> {
    if (!workspacePath) return
    const content = await window.api.readDoc(workspacePath, fileName)
    setActiveDoc(fileName, content ?? '')
  }

  // ── 책 목록 뷰 ────────────────────────────────────────────────────────────
  if (!workspacePath) {
    return (
      <div className="flex flex-col w-60 min-w-52 bg-bg-secondary border-r border-border overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border">
          <span className="text-xs font-semibold uppercase text-text-muted tracking-wider">내 작품</span>
          <button
            onClick={() => setShowNewBook(true)}
            title="새 책 만들기"
            className="p-1 rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
          >
            <Plus size={14} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {books.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-3 px-4">
              <BookOpen size={32} className="text-text-muted" />
              <p className="text-xs text-text-muted text-center">아직 작품이 없습니다</p>
              <button onClick={() => setShowNewBook(true)} className="btn-primary text-xs">
                새 책 만들기
              </button>
            </div>
          ) : (
            <div className="py-1">
              {books.map((book) => (
                <button
                  key={book.path}
                  onClick={() => handleOpenBook(book)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-primary hover:bg-bg-hover transition-colors text-left"
                >
                  <BookOpen size={14} className="text-blue-400 flex-shrink-0" />
                  <span className="truncate">{book.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {showNewBook && (
          <div className="p-3 border-t border-border bg-bg-tertiary">
            <p className="text-xs text-text-secondary mb-2">새 작품 이름</p>
            <input
              autoFocus
              type="text"
              value={newBookName}
              onChange={(e) => setNewBookName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateBook()
                if (e.key === 'Escape') { setShowNewBook(false); setNewBookName('') }
              }}
              placeholder="예: 나의 웹소설"
              className="input-field mb-2"
            />
            <div className="flex gap-2">
              <button onClick={handleCreateBook} className="btn-primary text-xs flex-1">확인</button>
              <button onClick={() => { setShowNewBook(false); setNewBookName('') }} className="btn-secondary text-xs flex-1">취소</button>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ── 책 내용 뷰 (챕터 > 편) ────────────────────────────────────────────────
  return (
    <div className="flex flex-col w-60 min-w-52 bg-bg-secondary border-r border-border overflow-hidden">
      {/* 헤더 */}
      <div className="flex items-center gap-1 px-2 py-2 border-b border-border">
        <button
          onClick={clearWorkspace}
          className="p-1 rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
          title="책 목록으로"
        >
          <ArrowLeft size={14} />
        </button>
        <span className="text-xs font-semibold text-text-muted tracking-wider truncate flex-1">
          {metadata?.workspaceName || '작품'}
        </span>
        <button
          onClick={() => setShowNewChapter(true)}
          title="새 챕터 만들기"
          className="p-1 rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* 챕터 / 편 트리 */}
      <div className="flex-1 overflow-y-auto py-1">
        {!metadata || metadata.chapters.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-xs text-text-muted">챕터가 없습니다.</p>
            <p className="text-xs text-text-muted mt-1">+ 버튼으로 챕터를 추가하세요.</p>
          </div>
        ) : (
          metadata.chapters.map((chapter) => (
            <div key={chapter.id}>
              {/* 챕터 행 */}
              <div
                className="tree-item"
                onClick={() => toggleChapter(chapter.id)}
              >
                {expandedChapters.has(chapter.id)
                  ? <ChevronDown size={12} />
                  : <ChevronRight size={12} />}
                {expandedChapters.has(chapter.id)
                  ? <FolderOpen size={13} className="text-yellow-400 flex-shrink-0" />
                  : <Folder size={13} className="text-yellow-400 flex-shrink-0" />}
                <span className="flex-1 truncate font-medium text-sm">{chapter.title}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setCreateEpisodeForChapter(chapter.id)
                    setNewEpisodeTitle('')
                    if (!expandedChapters.has(chapter.id)) toggleChapter(chapter.id)
                  }}
                  className="p-0.5 rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
                  title="새 편 만들기"
                >
                  <Plus size={11} />
                </button>
              </div>

              {/* 편 목록 */}
              {expandedChapters.has(chapter.id) && (
                <>
                  {chapter.subchapters.map((sub) => (
                    <div
                      key={sub.id}
                      className={`tree-item ${activeSubId === sub.fileName ? 'active' : ''}`}
                      style={{ paddingLeft: '24px' }}
                      onClick={() => handleOpenEpisode(sub.fileName)}
                    >
                      <FileText size={12} className="text-text-secondary flex-shrink-0" />
                      <span className="flex-1 truncate text-sm">{sub.title}</span>
                    </div>
                  ))}

                  {/* 새 편 입력 폼 */}
                  {createEpisodeForChapter === chapter.id && (
                    <div className="px-3 py-2 bg-bg-tertiary" style={{ paddingLeft: '24px' }}>
                      <input
                        autoFocus
                        type="text"
                        value={newEpisodeTitle}
                        onChange={(e) => setNewEpisodeTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCreateEpisode(chapter.id)
                          if (e.key === 'Escape') { setCreateEpisodeForChapter(null); setNewEpisodeTitle('') }
                        }}
                        placeholder="편 제목"
                        className="input-field mb-1 text-xs"
                      />
                      <div className="flex gap-1">
                        <button onClick={() => handleCreateEpisode(chapter.id)} className="btn-primary text-xs flex-1">확인</button>
                        <button onClick={() => { setCreateEpisodeForChapter(null); setNewEpisodeTitle('') }} className="btn-secondary text-xs flex-1">취소</button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ))
        )}
      </div>

      {/* 새 챕터 폼 */}
      {showNewChapter && (
        <div className="p-3 border-t border-border bg-bg-tertiary">
          <p className="text-xs text-text-secondary mb-2">새 챕터 이름</p>
          <input
            autoFocus
            type="text"
            value={newChapterTitle}
            onChange={(e) => setNewChapterTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateChapter()
              if (e.key === 'Escape') { setShowNewChapter(false); setNewChapterTitle('') }
            }}
            placeholder="예: 1장 시작"
            className="input-field mb-2"
          />
          <div className="flex gap-2">
            <button onClick={handleCreateChapter} className="btn-primary text-xs flex-1">확인</button>
            <button onClick={() => { setShowNewChapter(false); setNewChapterTitle('') }} className="btn-secondary text-xs flex-1">취소</button>
          </div>
        </div>
      )}
    </div>
  )
}
