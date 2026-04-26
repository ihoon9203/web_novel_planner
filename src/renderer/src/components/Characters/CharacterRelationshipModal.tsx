import React, { useState } from 'react'
import type { CharacterInfo, CharacterRelationship } from '../../../../types'

interface Props {
  characters: CharacterInfo[]
  existing: CharacterRelationship | null
  onSave: (rel: CharacterRelationship) => Promise<void>
  onClose: () => void
}

const REL_TYPES: CharacterRelationship['type'][] = ['연인', '친구', '적', '가족', '동료', '스승/제자', '기타']

export default function CharacterRelationshipModal({ characters, existing, onSave, onClose }: Props): React.ReactElement {
  const [fromId, setFromId] = useState(existing?.from || '')
  const [toId, setToId] = useState(existing?.to || '')
  const [type, setType] = useState<CharacterRelationship['type']>(existing?.type || '친구')
  const [description, setDescription] = useState(existing?.description || '')
  const [saving, setSaving] = useState(false)

  async function handleSave(): Promise<void> {
    if (!fromId || !toId || fromId === toId) return
    setSaving(true)
    try {
      const rel: CharacterRelationship = {
        id: existing?.id || `rel_${Date.now()}`,
        from: fromId,
        to: toId,
        type,
        description,
      }
      await onSave(rel)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-bg-secondary border border-border rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-text-primary">
            {existing ? '관계 수정' : '관계 추가'}
          </h3>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
        </div>

        <div className="space-y-4">
          {/* 캐릭터 A */}
          <div>
            <label className="block text-xs text-text-muted mb-1">캐릭터 A</label>
            <select
              className="input-field"
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
            >
              <option value="">선택하세요</option>
              {characters.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* 관계 유형 */}
          <div>
            <label className="block text-xs text-text-muted mb-1">관계 유형</label>
            <div className="flex flex-wrap gap-2">
              {REL_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                    type === t
                      ? 'border-blue-500 bg-blue-900 text-blue-300'
                      : 'border-border bg-bg-tertiary text-text-secondary hover:border-text-muted'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* 캐릭터 B */}
          <div>
            <label className="block text-xs text-text-muted mb-1">캐릭터 B</label>
            <select
              className="input-field"
              value={toId}
              onChange={(e) => setToId(e.target.value)}
            >
              <option value="">선택하세요</option>
              {characters.filter((c) => c.id !== fromId).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* 관계 설명 */}
          <div>
            <label className="block text-xs text-text-muted mb-1">관계 설명</label>
            <textarea
              className="input-field resize-none h-20"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="두 캐릭터의 관계를 자세히 설명하세요..."
            />
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button
            onClick={handleSave}
            disabled={saving || !fromId || !toId || fromId === toId}
            className="btn-primary flex-1 disabled:opacity-50"
          >
            {saving ? '저장 중...' : '저장'}
          </button>
          <button onClick={onClose} className="btn-secondary flex-1">취소</button>
        </div>
      </div>
    </div>
  )
}
