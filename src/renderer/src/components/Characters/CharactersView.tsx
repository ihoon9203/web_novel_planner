import React, { useEffect, useState } from 'react'
import { useAppStore } from '../../store/appStore'
import CharacterGraph from './CharacterGraph'
import CharacterCard from './CharacterCard'
import CharacterRelationshipModal from './CharacterRelationshipModal'
import type { CharacterInfo, CharacterRelationship } from '../../../../types'
import { UserPlus, Users, Network, RefreshCw } from 'lucide-react'

export default function CharactersView(): React.ReactElement {
  const { workspacePath, characterData, selectedCharacterId, setCharacterData, setSelectedCharacter } = useAppStore()
  const [view, setView] = useState<'graph' | 'list'>('graph')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editRelationship, setEditRelationship] = useState<CharacterRelationship | null>(null)
  const [showRelModal, setShowRelModal] = useState(false)
  const [newChar, setNewChar] = useState({ name: '', personality: '', speechStyle: '', background: '', narrative: '' })

  useEffect(() => {
    if (!workspacePath) return
    window.api.getCharacters(workspacePath).then(setCharacterData)
  }, [workspacePath, setCharacterData])

  async function handleSaveCharacters(data: typeof characterData): Promise<void> {
    if (!workspacePath) return
    await window.api.saveCharacters(workspacePath, data)
    setCharacterData(data)
  }

  async function handleAddCharacter(): Promise<void> {
    if (!newChar.name.trim()) return
    const char: CharacterInfo = {
      id: `char_${Date.now()}`,
      name: newChar.name.trim(),
      personality: newChar.personality.split(',').map((p) => p.trim()).filter(Boolean),
      speechStyle: newChar.speechStyle,
      background: newChar.background,
      narrative: newChar.narrative,
      appearsIn: [],
    }
    const updated = { ...characterData, characters: [...characterData.characters, char] }
    await handleSaveCharacters(updated)
    setNewChar({ name: '', personality: '', speechStyle: '', background: '', narrative: '' })
    setShowAddModal(false)
  }

  async function handleDeleteCharacter(id: string): Promise<void> {
    if (!confirm('이 캐릭터를 삭제하시겠습니까?')) return
    const updated = {
      characters: characterData.characters.filter((c) => c.id !== id),
      relationships: characterData.relationships.filter((r) => r.from !== id && r.to !== id),
    }
    await handleSaveCharacters(updated)
    if (selectedCharacterId === id) setSelectedCharacter(null)
  }

  async function handleSaveRelationship(rel: CharacterRelationship): Promise<void> {
    const existing = characterData.relationships.find((r) => r.id === rel.id)
    const updatedRels = existing
      ? characterData.relationships.map((r) => (r.id === rel.id ? rel : r))
      : [...characterData.relationships, rel]
    await handleSaveCharacters({ ...characterData, relationships: updatedRels })
    setShowRelModal(false)
    setEditRelationship(null)
  }

  async function handleDeleteRelationship(id: string): Promise<void> {
    const updated = { ...characterData, relationships: characterData.relationships.filter((r) => r.id !== id) }
    await handleSaveCharacters(updated)
  }

  function handleEdgeClick(fromId: string, toId: string): void {
    const rel = characterData.relationships.find((r) => r.from === fromId && r.to === toId)
    if (rel) {
      setEditRelationship(rel)
      setShowRelModal(true)
    }
  }

  if (!workspacePath) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-text-muted">
        <Users size={48} className="opacity-30" />
        <p>워크스페이스를 먼저 열어주세요</p>
      </div>
    )
  }

  const selectedChar = characterData.characters.find((c) => c.id === selectedCharacterId) || null

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* 헤더 */}
      <div className="flex items-center justify-between px-4 py-3 bg-bg-secondary border-b border-border">
        <div className="flex items-center gap-2">
          <Users size={16} className="text-text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">
            캐릭터 관리 ({characterData.characters.length}명)
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {/* 보기 전환 */}
          <div className="flex rounded border border-border overflow-hidden">
            <button
              onClick={() => setView('graph')}
              className={`flex items-center gap-1 px-2 py-1 text-xs transition-colors ${
                view === 'graph' ? 'bg-bg-active text-white' : 'bg-bg-tertiary text-text-secondary hover:text-text-primary'
              }`}
            >
              <Network size={11} /> 그래프
            </button>
            <button
              onClick={() => setView('list')}
              className={`flex items-center gap-1 px-2 py-1 text-xs transition-colors ${
                view === 'list' ? 'bg-bg-active text-white' : 'bg-bg-tertiary text-text-secondary hover:text-text-primary'
              }`}
            >
              <Users size={11} /> 목록
            </button>
          </div>

          <button
            onClick={() => window.api.getCharacters(workspacePath).then(setCharacterData)}
            className="p-1.5 rounded hover:bg-bg-hover text-text-secondary" title="새로고침"
          >
            <RefreshCw size={13} />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center gap-1 text-xs"
          >
            <UserPlus size={12} /> 캐릭터 추가
          </button>
          <button
            onClick={() => { setEditRelationship(null); setShowRelModal(true) }}
            disabled={characterData.characters.length < 2}
            className="btn-secondary flex items-center gap-1 text-xs disabled:opacity-50"
          >
            관계 추가
          </button>
        </div>
      </div>

      {/* 콘텐츠 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 메인 영역 */}
        <div className="flex flex-col flex-1 overflow-hidden p-4 gap-4">
          {/* 그래프 */}
          {view === 'graph' && (
            <div className="graph-container">
              <CharacterGraph
                characters={characterData.characters}
                relationships={characterData.relationships}
                selectedId={selectedCharacterId}
                onNodeClick={(id) => setSelectedCharacter(id === selectedCharacterId ? null : id)}
                onEdgeClick={handleEdgeClick}
              />
            </div>
          )}

          {/* 캐릭터 목록 (그리드) */}
          <div className={`${view === 'graph' ? '' : 'flex-1'} overflow-y-auto`}>
            {view === 'list' && (
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
                {characterData.characters.map((char) => (
                  <CharacterCard
                    key={char.id}
                    character={char}
                    isSelected={char.id === selectedCharacterId}
                    onClick={() => setSelectedCharacter(char.id === selectedCharacterId ? null : char.id)}
                    onDelete={() => handleDeleteCharacter(char.id)}
                    onUpdate={async (updated) => {
                      const updatedData = {
                        ...characterData,
                        characters: characterData.characters.map((c) => c.id === updated.id ? updated : c),
                      }
                      await handleSaveCharacters(updatedData)
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* 관계 목록 테이블 (보조 뷰) */}
          {characterData.relationships.length > 0 && (
            <div className="flex-shrink-0 border border-border rounded overflow-hidden">
              <div className="bg-bg-tertiary px-3 py-2 text-xs font-semibold text-text-secondary border-b border-border">
                캐릭터 관계 목록
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-bg-secondary">
                      <th className="text-left px-3 py-2 text-text-muted font-normal">캐릭터 A</th>
                      <th className="text-left px-3 py-2 text-text-muted font-normal">관계</th>
                      <th className="text-left px-3 py-2 text-text-muted font-normal">캐릭터 B</th>
                      <th className="text-left px-3 py-2 text-text-muted font-normal">설명</th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {characterData.relationships.map((rel) => {
                      const fromChar = characterData.characters.find((c) => c.id === rel.from)
                      const toChar = characterData.characters.find((c) => c.id === rel.to)
                      return (
                        <tr key={rel.id} className="border-b border-border hover:bg-bg-hover">
                          <td className="px-3 py-2 text-text-primary font-medium">{fromChar?.name || '?'}</td>
                          <td className="px-3 py-2">
                            <span className={`px-2 py-0.5 rounded-full text-xs ${relTypeColor(rel.type)}`}>
                              {rel.type}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-text-primary font-medium">{toChar?.name || '?'}</td>
                          <td className="px-3 py-2 text-text-secondary max-w-48 truncate">{rel.description}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <button
                                onClick={() => { setEditRelationship(rel); setShowRelModal(true) }}
                                className="text-text-muted hover:text-text-primary transition-colors"
                              >
                                수정
                              </button>
                              <button
                                onClick={() => handleDeleteRelationship(rel.id)}
                                className="text-red-500 hover:text-red-400 transition-colors"
                              >
                                삭제
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* 우측 캐릭터 상세 (그래프 뷰에서 선택 시) */}
        {view === 'graph' && selectedChar && (
          <div className="w-72 flex-shrink-0 border-l border-border overflow-y-auto bg-bg-secondary">
            <CharacterCard
              character={selectedChar}
              isSelected={true}
              onClick={() => {}}
              onDelete={() => handleDeleteCharacter(selectedChar.id)}
              onUpdate={async (updated) => {
                const updatedData = {
                  ...characterData,
                  characters: characterData.characters.map((c) => c.id === updated.id ? updated : c),
                }
                await handleSaveCharacters(updatedData)
              }}
              fullView
            />
          </div>
        )}
      </div>

      {/* 캐릭터 추가 모달 */}
      {showAddModal && (
        <Modal title="캐릭터 추가" onClose={() => setShowAddModal(false)}>
          <div className="space-y-3">
            <FormField label="이름 *">
              <input autoFocus className="input-field" value={newChar.name} onChange={(e) => setNewChar({ ...newChar, name: e.target.value })} placeholder="캐릭터 이름" />
            </FormField>
            <FormField label="성격 (쉼표로 구분)">
              <input className="input-field" value={newChar.personality} onChange={(e) => setNewChar({ ...newChar, personality: e.target.value })} placeholder="예: 냉정함, 직관적, 리더십" />
            </FormField>
            <FormField label="말투">
              <input className="input-field" value={newChar.speechStyle} onChange={(e) => setNewChar({ ...newChar, speechStyle: e.target.value })} placeholder="예: 반말, 공손한 어투, 사투리" />
            </FormField>
            <FormField label="배경">
              <textarea className="input-field resize-none h-20" value={newChar.background} onChange={(e) => setNewChar({ ...newChar, background: e.target.value })} placeholder="캐릭터의 배경, 출신, 과거 등" />
            </FormField>
            <FormField label="서사">
              <textarea className="input-field resize-none h-20" value={newChar.narrative} onChange={(e) => setNewChar({ ...newChar, narrative: e.target.value })} placeholder="이야기에서의 역할과 목표" />
            </FormField>
            <div className="flex gap-2 pt-2">
              <button onClick={handleAddCharacter} className="btn-primary flex-1">추가</button>
              <button onClick={() => setShowAddModal(false)} className="btn-secondary flex-1">취소</button>
            </div>
          </div>
        </Modal>
      )}

      {/* 관계 추가/수정 모달 */}
      {showRelModal && (
        <CharacterRelationshipModal
          characters={characterData.characters}
          existing={editRelationship}
          onSave={handleSaveRelationship}
          onClose={() => { setShowRelModal(false); setEditRelationship(null) }}
        />
      )}
    </div>
  )
}

function relTypeColor(type: string): string {
  const map: Record<string, string> = {
    '연인': 'bg-pink-900 text-pink-300',
    '친구': 'bg-green-900 text-green-300',
    '적': 'bg-red-900 text-red-300',
    '가족': 'bg-yellow-900 text-yellow-300',
    '동료': 'bg-blue-900 text-blue-300',
    '스승/제자': 'bg-purple-900 text-purple-300',
    '기타': 'bg-bg-active text-text-secondary',
  }
  return map[type] || map['기타']
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }): React.ReactElement {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-bg-secondary border border-border rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-text-primary">{title}</h3>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function FormField({ label, children }: { label: string; children: React.ReactNode }): React.ReactElement {
  return (
    <div>
      <label className="block text-xs text-text-muted mb-1">{label}</label>
      {children}
    </div>
  )
}
