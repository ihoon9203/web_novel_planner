import React, { useEffect, useState } from 'react'
import { useAppStore } from '../../store/appStore'
import type { AnalysisResult } from '../../../../types'
import { X, User, MapPin, Globe, ChevronDown, ChevronRight } from 'lucide-react'

interface Props {
  workspacePath: string
  subId: string
  onClose: () => void
}

export default function AnalysisPanel({ workspacePath, subId, onClose }: Props): React.ReactElement {
  const { activeAnalysis, setActiveAnalysis } = useAppStore()
  const [loading, setLoading] = useState(false)
  const [openSections, setOpenSections] = useState<Set<string>>(new Set(['characters']))

  useEffect(() => {
    if (!activeAnalysis) {
      setLoading(true)
      window.api.getAnalysis(workspacePath, subId).then((result: AnalysisResult | null) => {
        if (result) setActiveAnalysis(result)
        setLoading(false)
      })
    }
  }, [subId, activeAnalysis, workspacePath, setActiveAnalysis])

  function toggleSection(key: string): void {
    setOpenSections((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32 text-text-muted text-sm">
        분석 결과 불러오는 중...
      </div>
    )
  }

  if (!activeAnalysis) {
    return (
      <div className="flex flex-col items-center justify-center h-32 gap-2 text-text-muted text-sm">
        <p>분석 결과가 없습니다.</p>
        <p className="text-xs">AI 분석 버튼을 눌러 분석하세요.</p>
      </div>
    )
  }

  const a = activeAnalysis
  const analyzedDate = new Date(a.analyzedAt).toLocaleString('ko-KR')

  return (
    <div className="flex flex-col h-full bg-bg-secondary">
      {/* 헤더 */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">AI 분석 결과</h3>
          <p className="text-xs text-text-muted mt-0.5">{analyzedDate}</p>
        </div>
        <button onClick={onClose} className="p-1 rounded hover:bg-bg-hover text-text-muted">
          <X size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* 캐릭터 섹션 */}
        <Section
          icon={<User size={13} />}
          title={`캐릭터 (${a.characters.length}명)`}
          sectionKey="characters"
          open={openSections.has('characters')}
          onToggle={() => toggleSection('characters')}
        >
          {a.characters.map((char, i) => (
            <div key={i} className="mb-4 last:mb-0">
              <p className="font-semibold text-text-primary text-sm mb-1">{char.name}</p>
              {char.personality.length > 0 && (
                <div className="mb-1">
                  <span className="text-xs text-text-muted">성격: </span>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {char.personality.map((p, pi) => (
                      <span key={pi} className="text-xs bg-bg-active text-blue-300 px-1.5 py-0.5 rounded-full">{p}</span>
                    ))}
                  </div>
                </div>
              )}
              {char.speechStyle && (
                <p className="text-xs text-text-secondary mb-1">
                  <span className="text-text-muted">말투: </span>{char.speechStyle}
                </p>
              )}
              {char.background && (
                <p className="text-xs text-text-secondary mb-1">
                  <span className="text-text-muted">배경: </span>{char.background}
                </p>
              )}
              {char.narrative && (
                <p className="text-xs text-text-secondary">
                  <span className="text-text-muted">서사: </span>{char.narrative}
                </p>
              )}
            </div>
          ))}
          {a.characters.length === 0 && (
            <p className="text-xs text-text-muted">캐릭터 정보가 없습니다.</p>
          )}
        </Section>

        {/* 배경 섹션 */}
        <Section
          icon={<MapPin size={13} />}
          title="배경 설정"
          sectionKey="background"
          open={openSections.has('background')}
          onToggle={() => toggleSection('background')}
        >
          {a.background.time && (
            <InfoRow label="시간" value={a.background.time} />
          )}
          {a.background.place && (
            <InfoRow label="장소" value={a.background.place} />
          )}
          {a.background.atmosphere && (
            <InfoRow label="분위기" value={a.background.atmosphere} />
          )}
          {a.background.details.length > 0 && (
            <div className="mt-2">
              <p className="text-xs text-text-muted mb-1">세부사항</p>
              <ul className="list-disc list-inside space-y-1">
                {a.background.details.map((d, i) => (
                  <li key={i} className="text-xs text-text-secondary">{d}</li>
                ))}
              </ul>
            </div>
          )}
        </Section>

        {/* 세계관 섹션 */}
        <Section
          icon={<Globe size={13} />}
          title="세계관 설정"
          sectionKey="world"
          open={openSections.has('world')}
          onToggle={() => toggleSection('world')}
        >
          {a.worldSetting.genre && (
            <InfoRow label="장르" value={a.worldSetting.genre} />
          )}
          {a.worldSetting.description && (
            <p className="text-xs text-text-secondary mb-2">{a.worldSetting.description}</p>
          )}
          {a.worldSetting.rules.length > 0 && (
            <div className="mb-2">
              <p className="text-xs text-text-muted mb-1">규칙/법칙</p>
              <ul className="list-disc list-inside space-y-1">
                {a.worldSetting.rules.map((r, i) => (
                  <li key={i} className="text-xs text-text-secondary">{r}</li>
                ))}
              </ul>
            </div>
          )}
          {a.worldSetting.systems.length > 0 && (
            <div>
              <p className="text-xs text-text-muted mb-1">시스템/설정</p>
              <ul className="list-disc list-inside space-y-1">
                {a.worldSetting.systems.map((s, i) => (
                  <li key={i} className="text-xs text-text-secondary">{s}</li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      </div>
    </div>
  )
}

function Section({
  icon, title, sectionKey, open, onToggle, children,
}: {
  icon: React.ReactNode
  title: string
  sectionKey: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}): React.ReactElement {
  return (
    <div className="border-b border-border">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-4 py-3 hover:bg-bg-hover transition-colors text-left"
      >
        <span className="text-text-accent">{icon}</span>
        <span className="text-sm font-medium text-text-primary flex-1">{title}</span>
        {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
      </button>
      {open && (
        <div className="px-4 pb-4 text-text-secondary">
          {children}
        </div>
      )}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <div className="flex gap-2 mb-1">
      <span className="text-xs text-text-muted w-14 flex-shrink-0">{label}</span>
      <span className="text-xs text-text-secondary">{value}</span>
    </div>
  )
}
