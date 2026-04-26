import React, { useRef, useCallback, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Image from '@tiptap/extension-image'
import { Extension } from '@tiptap/core'
import { Markdown } from 'tiptap-markdown'
import { useAppStore, getActiveSubChapter } from '../../store/appStore'
import AnalysisPanel from '../Analysis/AnalysisPanel'
import {
  Save, Edit3, Brain, CheckCircle, ChevronRight, ChevronLeft, WifiOff,
  Bold, Italic, Strikethrough, FolderOpen,
} from 'lucide-react'

const TabIndent = Extension.create({
  name: 'tabIndent',
  addKeyboardShortcuts() {
    return {
      Tab: () => this.editor.commands.insertContent('  '),
    }
  },
})

const SAVE_DEBOUNCE_MS = 1500

interface WysiwygEditorProps {
  value: string
  onChange: (value: string) => void
  workspacePath?: string
}

function WysiwygEditor({ value, onChange, workspacePath }: WysiwygEditorProps): React.ReactElement {
  const [isDragOver, setIsDragOver] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Markdown.configure({ html: false, transformPastedText: true }),
      Placeholder.configure({ placeholder: '이곳에 소설을 써주세요...' }),
      Image.configure({ inline: false }),
      TabIndent,
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange((editor.storage as unknown as { markdown: { getMarkdown(): string } }).markdown.getMarkdown())
    },
    editorProps: {
      handleDrop: (view, event) => {
        const files = Array.from(event.dataTransfer?.files ?? []).filter((f) =>
          f.type.startsWith('image/')
        )
        if (files.length === 0) return false

        event.preventDefault()
        const dropPos = view.posAtCoords({ left: event.clientX, top: event.clientY })

        for (const file of files) {
          const filePath = (file as File & { path: string }).path
          if (!filePath || !workspacePath) continue
          window.api.copyImageFromPath(workspacePath, filePath).then((url) => {
            if (!url) return
            const { schema, tr } = view.state
            const node = schema.nodes.image?.create({ src: url })
            if (!node) return
            const insertPos = dropPos?.pos ?? view.state.selection.anchor
            view.dispatch(tr.insert(insertPos, node))
          })
        }
        return true
      },
    },
  })

  return (
    <div
      className="h-full overflow-y-auto relative"
      onDragOver={(e) => { if ([...e.dataTransfer.items].some((i) => i.kind === 'file' && i.type.startsWith('image/'))) { e.preventDefault(); setIsDragOver(true) } }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={() => setIsDragOver(false)}
    >
      {isDragOver && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none border-2 border-dashed border-text-accent rounded bg-bg-primary/60">
          <span className="text-text-accent text-sm font-medium">이미지를 여기에 놓으세요</span>
        </div>
      )}
      {editor && (
        <BubbleMenu editor={editor} className="bubble-menu">
          <button
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`bubble-btn ${editor.isActive('bold') ? 'is-active' : ''}`}
            title="굵게 (Ctrl+B)"
          >
            <Bold size={13} />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`bubble-btn ${editor.isActive('italic') ? 'is-active' : ''}`}
            title="기울임 (Ctrl+I)"
          >
            <Italic size={13} />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`bubble-btn ${editor.isActive('strike') ? 'is-active' : ''}`}
            title="취소선"
          >
            <Strikethrough size={13} />
          </button>
          <div className="bubble-sep" />
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`bubble-btn text-xs font-bold ${editor.isActive('heading', { level: 1 }) ? 'is-active' : ''}`}
            title="제목 1"
          >H1</button>
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`bubble-btn text-xs font-bold ${editor.isActive('heading', { level: 2 }) ? 'is-active' : ''}`}
            title="제목 2"
          >H2</button>
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`bubble-btn text-xs font-bold ${editor.isActive('heading', { level: 3 }) ? 'is-active' : ''}`}
            title="제목 3"
          >H3</button>
          <div className="bubble-sep" />
          <button
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`bubble-btn ${editor.isActive('blockquote') ? 'is-active' : ''}`}
            title="인용"
          >❝</button>
        </BubbleMenu>
      )}
      <EditorContent editor={editor} className="wysiwyg-editor" />
    </div>
  )
}

export default function EditorView(): React.ReactElement {
  const {
    workspacePath, metadata, activeSubId, activeContent,
    isSaving, activeAnalysis, isAnalyzing,
    setContent, setSaving, setActiveAnalysis, setAnalyzing, markAnalyzed,
    setMetadata,
  } = useAppStore()

  const [showAnalysis, setShowAnalysis] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const activeSub = getActiveSubChapter(metadata, activeSubId)
  const activeFileName = activeSub?.fileName ?? activeSubId

  const scheduleSave = useCallback((content: string) => {
    if (!workspacePath || !activeFileName) return
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      setSaving(true)
      try {
        await window.api.writeDoc(workspacePath, activeFileName, content)
        if (activeSub && metadata) {
          const updatedMeta = await window.api.updateLastModified(workspacePath, metadata, activeSub.id)
          if (updatedMeta) setMetadata(updatedMeta)
        }
      } catch {
        // 저장 실패는 조용히 처리
      } finally {
        setSaving(false)
      }
    }, SAVE_DEBOUNCE_MS)
  }, [workspacePath, activeFileName, activeSub, metadata, setSaving, setMetadata])

  function handleChange(value: string): void {
    setContent(value)
    scheduleSave(value)
  }

  async function handleAnalyze(): Promise<void> {
    if (!workspacePath || !activeSub || !activeContent.trim()) return
    setAiError(null)

    if (activeSub.analyzed) {
      if (!confirm('이미 분석된 문서입니다. 재분석 하시겠습니까?')) return
    }

    setAnalyzing(true)
    try {
      const result = await window.api.analyzeDoc(workspacePath, activeSub.id, activeContent)
      if (!result) throw new Error('분석 결과가 없습니다.')
      setActiveAnalysis(result)
      markAnalyzed(activeSub.id, result.analyzedAt)

      if (metadata) {
        await window.api.saveMetadata(workspacePath, {
          ...metadata,
          chapters: metadata.chapters.map((c) => ({
            ...c,
            subchapters: c.subchapters.map((s) =>
              s.id === activeSub.id ? { ...s, analyzed: true, analyzedAt: result.analyzedAt } : s
            ),
          })),
        })
        const fresh = await window.api.getMetadata(workspacePath)
        if (fresh) setMetadata(fresh)
      }
      setShowAnalysis(true)

      const existingCharData = await window.api.getCharacters(workspacePath)
      if (existingCharData) {
        const mergedChars = mergeCharacters(existingCharData, result, activeSub.id)
        await window.api.saveCharacters(workspacePath, mergedChars)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI 분석 중 오류가 발생했습니다.'
      setAiError(msg)
    } finally {
      setAnalyzing(false)
    }
  }

  const charCount = activeContent.length
  const charCountNoSpace = activeContent.replace(/\s/g, '').length

  if (!workspacePath) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-text-muted">
        <Edit3 size={48} className="opacity-30" />
        <p className="text-lg">워크스페이스를 열어 시작하세요</p>
        <p className="text-sm">좌측 사이드바에서 폴더를 선택하세요</p>
      </div>
    )
  }

  if (!activeSubId) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-text-muted">
        <FileIcon />
        <p className="text-lg">문서를 선택하세요</p>
        <p className="text-sm">좌측 트리에서 파일을 클릭하세요</p>
      </div>
    )
  }

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* 툴바 */}
        <div className="flex items-center gap-2 px-4 py-2 bg-bg-secondary border-b border-border flex-shrink-0 flex-wrap">
          <div className="flex items-center gap-2 text-sm min-w-0">
            {activeSub ? (
              <>
                <span className="text-text-muted flex-shrink-0">
                  {activeSub.chapterKey}장 &gt; {activeSub.chapterKey}.{activeSub.subKey}
                </span>
                <span className="text-text-primary font-medium truncate">{activeSub.title}</span>
                {activeSub.analyzed && (
                  <span className="analyzed-badge flex items-center gap-1 flex-shrink-0">
                    <CheckCircle size={10} /> 분석 완료
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="text-text-muted flex-shrink-0 truncate">
                  {activeSubId?.split('/').slice(0, -1).join(' / ')}
                </span>
                <span className="text-text-primary font-medium truncate">
                  {activeSubId?.split('/').pop()?.replace(/\.md$/, '') ?? ''}
                </span>
              </>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2 flex-shrink-0">
            {activeFileName && (
              <button
                onClick={() => window.api.showInFolder(workspacePath, activeFileName)}
                className="p-1 rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
                title="파일 위치 열기"
              >
                <FolderOpen size={14} />
              </button>
            )}
            <span className="text-xs text-text-muted">
              {charCount.toLocaleString()}자
              <span className="ml-1 opacity-60">(공백 제외 {charCountNoSpace.toLocaleString()}자)</span>
            </span>

            {isSaving && (
              <span className="flex items-center gap-1 text-xs text-text-muted">
                <Save size={12} className="animate-pulse" /> 저장 중...
              </span>
            )}

            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || !activeContent.trim() || !activeSub}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs transition-colors ${
                activeSub?.analyzed
                  ? 'bg-green-900 border border-green-700 text-green-300 hover:bg-green-800'
                  : 'btn-primary'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isAnalyzing ? (
                <><Brain size={12} className="animate-pulse" /> 분석 중...</>
              ) : activeSub?.analyzed ? (
                <><CheckCircle size={12} /> 재분석</>
              ) : (
                <><Brain size={12} /> AI 분석</>
              )}
            </button>

            {activeSub && (activeAnalysis || activeSub.analyzed) && (
              <button
                onClick={() => setShowAnalysis(!showAnalysis)}
                className="p-1 rounded hover:bg-bg-hover text-text-secondary"
                title={showAnalysis ? '분석 패널 닫기' : '분석 패널 열기'}
              >
                {showAnalysis ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
              </button>
            )}
          </div>
        </div>

        {aiError && (
          <div className="flex items-center gap-2 px-4 py-2 bg-red-900/30 border-b border-red-700/50 text-xs text-red-300">
            <WifiOff size={12} />
            {aiError}
            <button onClick={() => setAiError(null)} className="ml-auto text-red-400 hover:text-red-200">✕</button>
          </div>
        )}

        {/* WYSIWYG 에디터 — 파일 변경 시 key로 강제 리마운트 */}
        <div className="flex-1 overflow-hidden">
          <WysiwygEditor
            key={activeSubId}
            value={activeContent}
            onChange={handleChange}
            workspacePath={workspacePath}
          />
        </div>
      </div>

      {showAnalysis && (
        <div className="w-80 flex-shrink-0 border-l border-border overflow-y-auto">
          <AnalysisPanel
            workspacePath={workspacePath}
            subId={activeSub!.id}
            onClose={() => setShowAnalysis(false)}
          />
        </div>
      )}
    </div>
  )
}

function FileIcon(): React.ReactElement {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="opacity-30">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  )
}

function mergeCharacters(
  existingData: { characters: Array<{ id: string; name: string; personality: string[]; speechStyle: string; background: string; narrative: string; appearsIn: string[] }>; relationships: unknown[] },
  analysis: { characters: Array<{ name: string; personality: string[]; speechStyle: string; background: string; narrative: string }> },
  subId: string
): unknown {
  const existingMap = new Map(existingData.characters.map((c) => [c.name, c]))

  for (const analyzed of analysis.characters) {
    const existing = existingMap.get(analyzed.name)
    if (existing) {
      existingMap.set(analyzed.name, {
        ...existing,
        personality: [...new Set([...existing.personality, ...analyzed.personality])],
        speechStyle: analyzed.speechStyle || existing.speechStyle,
        background: analyzed.background || existing.background,
        narrative: existing.narrative + (analyzed.narrative ? `\n${analyzed.narrative}` : ''),
        appearsIn: [...new Set([...existing.appearsIn, subId])],
      })
    } else {
      existingMap.set(analyzed.name, {
        id: `char_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        name: analyzed.name,
        personality: analyzed.personality,
        speechStyle: analyzed.speechStyle,
        background: analyzed.background,
        narrative: analyzed.narrative,
        appearsIn: [subId],
      })
    }
  }

  return {
    characters: Array.from(existingMap.values()),
    relationships: existingData.relationships,
  }
}
