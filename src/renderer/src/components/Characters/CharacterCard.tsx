import React, { useState } from 'react'
import type { CharacterInfo } from '../../../../types'
import { Trash2, Pencil, Check, X } from 'lucide-react'

interface Props {
  character: CharacterInfo
  isSelected: boolean
  onClick: () => void
  onDelete: () => void
  onUpdate: (updated: CharacterInfo) => Promise<void>
  fullView?: boolean
}

export const CHARACTER_COLORS = [
  '#f87171', // 빨강
  '#fb923c', // 주황
  '#fbbf24', // 노랑
  '#a3e635', // 라임
  '#4ade80', // 초록
  '#34d399', // 에메랄드
  '#22d3ee', // 하늘
  '#60a5fa', // 파랑
  '#818cf8', // 인디고
  '#a78bfa', // 보라
  '#f472b6', // 핑크
  '#94a3b8', // 슬레이트
]

export default function CharacterCard({ character, isSelected, onClick, onDelete, onUpdate, fullView }: Props): React.ReactElement {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState<CharacterInfo>(character)

  async function handleSave(): Promise<void> {
    await onUpdate(draft)
    setIsEditing(false)
  }

  function handleCancel(): void {
    setDraft(character)
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <div className="p-4 border border-blue-500 rounded-lg bg-bg-tertiary">
        <div className="space-y-2 mb-3">
          <input
            className="input-field font-semibold"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder="이름"
          />
          {/* 색상 선택 */}
          <div>
            <label className="block text-xs text-text-muted mb-1.5">노드 색상</label>
            <div className="flex flex-wrap gap-1.5 items-center">
              <button
                onClick={() => setDraft({ ...draft, color: undefined })}
                className={`w-5 h-5 rounded-full border-2 bg-bg-secondary transition-all ${
                  !draft.color ? 'border-white scale-110' : 'border-transparent hover:border-gray-500'
                }`}
                title="기본 색상"
              />
              {CHARACTER_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => setDraft({ ...draft, color })}
                  className={`w-5 h-5 rounded-full border-2 transition-all ${
                    draft.color === color ? 'border-white scale-110' : 'border-transparent hover:border-gray-400'
                  }`}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>
          <input
            className="input-field text-xs"
            value={draft.personality.join(', ')}
            onChange={(e) => setDraft({ ...draft, personality: e.target.value.split(',').map((p) => p.trim()).filter(Boolean) })}
            placeholder="성격 (쉼표로 구분)"
          />
          <input
            className="input-field text-xs"
            value={draft.speechStyle}
            onChange={(e) => setDraft({ ...draft, speechStyle: e.target.value })}
            placeholder="말투"
          />
          <textarea
            className="input-field text-xs resize-none h-16"
            value={draft.background}
            onChange={(e) => setDraft({ ...draft, background: e.target.value })}
            placeholder="배경"
          />
          <textarea
            className="input-field text-xs resize-none h-16"
            value={draft.narrative}
            onChange={(e) => setDraft({ ...draft, narrative: e.target.value })}
            placeholder="서사"
          />
        </div>
        <div className="flex gap-2">
          <button onClick={handleSave} className="btn-primary flex items-center gap-1 text-xs flex-1">
            <Check size={11} /> 저장
          </button>
          <button onClick={handleCancel} className="btn-secondary flex items-center gap-1 text-xs flex-1">
            <X size={11} /> 취소
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`p-4 border rounded-lg cursor-pointer transition-all group ${
        isSelected
          ? 'border-blue-500 bg-bg-active'
          : 'border-border bg-bg-tertiary hover:border-border hover:bg-bg-hover'
      } ${fullView ? 'border-none rounded-none bg-transparent' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {character.color && (
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: character.color }}
            />
          )}
          <h3 className="font-semibold text-text-primary text-sm truncate">{character.name}</h3>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-1">
          <button
            onClick={(e) => { e.stopPropagation(); setIsEditing(true); setDraft(character) }}
            className="p-1 rounded hover:bg-bg-hover text-text-muted hover:text-text-primary"
            title="수정"
          >
            <Pencil size={11} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete() }}
            className="p-1 rounded hover:bg-red-900 text-text-muted hover:text-red-400"
            title="삭제"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {character.personality.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {character.personality.slice(0, fullView ? undefined : 3).map((p, i) => (
            <span key={i} className="text-xs bg-bg-secondary px-1.5 py-0.5 rounded-full text-text-secondary border border-border">
              {p}
            </span>
          ))}
        </div>
      )}

      {character.speechStyle && (
        <p className="text-xs text-text-muted mb-1">
          <span className="text-text-secondary">말투: </span>{character.speechStyle}
        </p>
      )}

      {character.background && (
        <p className={`text-xs text-text-secondary ${fullView ? '' : 'line-clamp-2'} mb-1`}>
          <span className="text-text-muted">배경: </span>{character.background}
        </p>
      )}

      {fullView && character.narrative && (
        <p className="text-xs text-text-secondary">
          <span className="text-text-muted">서사: </span>{character.narrative}
        </p>
      )}

      {character.appearsIn.length > 0 && (
        <p className="text-xs text-text-muted mt-2">
          등장: {character.appearsIn.length}개 챕터
        </p>
      )}
    </div>
  )
}
