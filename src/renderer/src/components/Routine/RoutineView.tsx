import React, { useEffect, useState } from 'react'
import { useAppStore } from '../../store/appStore'
import type { RoutineReport } from '../../../../types'
import { Play, AlertTriangle, CheckCircle, ChevronDown, ChevronRight, Calendar, FileWarning } from 'lucide-react'

interface Props {
  onManualRun: () => Promise<void>
}

interface IssueSection {
  key: keyof Omit<RoutineReport, 'date' | 'analyzedDocs'>
  label: string
  icon: React.ReactNode
  color: string
}

const SECTIONS: IssueSection[] = [
  { key: 'inconsistencies', label: '내용 일관성 검토', icon: <AlertTriangle size={13} />, color: 'text-yellow-400' },
  { key: 'characterVoiceIssues', label: '캐릭터성 이탈 검토', icon: <AlertTriangle size={13} />, color: 'text-orange-400' },
  { key: 'speechStyleIssues', label: '말투 일관성 검토', icon: <AlertTriangle size={13} />, color: 'text-blue-400' },
  { key: 'settingViolations', label: '배경/세계관 이탈 검토', icon: <AlertTriangle size={13} />, color: 'text-purple-400' },
  { key: 'grammarIssues', label: '문법/표현 검토', icon: <AlertTriangle size={13} />, color: 'text-red-400' },
]

export default function RoutineView({ onManualRun }: Props): React.ReactElement {
  const {
    workspacePath, metadata, routineReports, isRunningRoutine, routineError,
    setRoutineReports, setRunningRoutine,
  } = useAppStore()

  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [openSections, setOpenSections] = useState<Set<string>>(new Set(SECTIONS.map((s) => s.key)))
  const [customDate, setCustomDate] = useState('')

  useEffect(() => {
    if (workspacePath) {
      window.api.getRoutineReports(workspacePath).then((reports) => {
        if (reports) {
          setRoutineReports(reports)
          if (reports.length > 0) setSelectedDate(reports[0].date)
        }
      }).catch(() => {})
    }
  }, [workspacePath, setRoutineReports])

  async function handleManualRun(): Promise<void> {
    if (!workspacePath || !metadata) return
    setRunningRoutine(true)
    try {
      const targetDate = customDate || undefined
      await window.api.runRoutine(workspacePath, metadata, targetDate)
      const reports = await window.api.getRoutineReports(workspacePath)
      if (reports) {
        setRoutineReports(reports)
        if (reports.length > 0) setSelectedDate(reports[0].date)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '루틴 분석 중 오류가 발생했습니다.'
      useAppStore.getState().setRoutineError(msg)
    } finally {
      setRunningRoutine(false)
    }
  }

  function toggleSection(key: string): void {
    setOpenSections((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const selectedReport = routineReports.find((r) => r.date === selectedDate) || null
  const totalIssues = selectedReport
    ? SECTIONS.reduce((sum, s) => sum + (selectedReport[s.key]?.length || 0), 0)
    : 0

  if (!workspacePath) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-text-muted">
        <FileWarning size={48} className="opacity-30" />
        <p>워크스페이스를 먼저 열어주세요</p>
      </div>
    )
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* 좌측: 날짜 목록 */}
      <div className="w-48 flex-shrink-0 bg-bg-secondary border-r border-border overflow-y-auto">
        <div className="px-3 py-3 border-b border-border">
          <p className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2">분석 기록</p>
        </div>
        {routineReports.length === 0 && (
          <div className="px-3 py-4 text-xs text-text-muted text-center">
            분석 기록이 없습니다
          </div>
        )}
        {routineReports.map((r) => {
          const issues = SECTIONS.reduce((sum, s) => sum + (r[s.key]?.length || 0), 0)
          return (
            <button
              key={r.date}
              onClick={() => setSelectedDate(r.date)}
              className={`w-full text-left px-3 py-2.5 border-b border-border transition-colors ${
                selectedDate === r.date ? 'bg-bg-active text-white' : 'hover:bg-bg-hover text-text-secondary'
              }`}
            >
              <div className="flex items-center gap-1 text-xs font-medium mb-0.5">
                <Calendar size={11} />
                {r.date}
              </div>
              <div className="text-xs opacity-70">
                {issues === 0 ? '이슈 없음' : `${issues}개 검토 항목`}
              </div>
            </button>
          )
        })}
      </div>

      {/* 우측: 분석 결과 */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center gap-3 px-4 py-3 bg-bg-secondary border-b border-border">
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-text-primary">루틴 분석</h2>
            <p className="text-xs text-text-muted mt-0.5">
              어제 수정된 문서의 일관성, 캐릭터성, 문법 등을 검토합니다
            </p>
          </div>

          {/* 날짜 선택 (특정 날짜 분석) */}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="input-field text-xs w-36"
              title="특정 날짜 분석"
            />
            <button
              onClick={handleManualRun}
              disabled={isRunningRoutine || !metadata}
              className="btn-primary flex items-center gap-1.5 text-xs disabled:opacity-50"
            >
              {isRunningRoutine ? (
                <>
                  <Play size={11} className="animate-pulse" /> 분석 중...
                </>
              ) : (
                <>
                  <Play size={11} /> 분석 실행
                </>
              )}
            </button>
          </div>
        </div>

        {/* 에러 표시 */}
        {routineError && (
          <div className="mx-4 mt-3 p-3 bg-red-900/30 border border-red-700 rounded text-xs text-red-300">
            {routineError}
          </div>
        )}

        {/* 결과 */}
        <div className="flex-1 overflow-y-auto p-4">
          {!selectedReport && !isRunningRoutine && (
            <div className="flex flex-col items-center justify-center h-48 gap-3 text-text-muted">
              <FileWarning size={40} className="opacity-30" />
              <p className="text-sm">분석 결과가 없습니다.</p>
              <p className="text-xs">분석 실행 버튼을 눌러 시작하세요.</p>
            </div>
          )}

          {isRunningRoutine && (
            <div className="flex flex-col items-center justify-center h-48 gap-3 text-text-muted">
              <Play size={32} className="animate-pulse text-blue-400" />
              <p className="text-sm">분석 중입니다...</p>
            </div>
          )}

          {selectedReport && !isRunningRoutine && (
            <div>
              {/* 요약 */}
              <div className="flex items-center gap-4 p-4 bg-bg-secondary rounded-lg border border-border mb-4">
                <div>
                  <p className="text-xs text-text-muted">분석 날짜</p>
                  <p className="text-sm font-semibold text-text-primary">{selectedReport.date}</p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">분석된 문서</p>
                  <p className="text-sm font-semibold text-text-primary">{selectedReport.analyzedDocs.length}개</p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">검토 항목</p>
                  <p className={`text-sm font-semibold ${totalIssues === 0 ? 'text-green-400' : 'text-yellow-400'}`}>
                    {totalIssues}개
                  </p>
                </div>
                {totalIssues === 0 && (
                  <div className="ml-auto flex items-center gap-1.5 text-green-400 text-sm">
                    <CheckCircle size={16} /> 검토 항목 없음
                  </div>
                )}
              </div>

              {/* 분석된 문서 목록 */}
              {selectedReport.analyzedDocs.length > 0 && (
                <div className="mb-4 p-3 bg-bg-tertiary rounded border border-border">
                  <p className="text-xs text-text-muted mb-1">분석된 문서</p>
                  <div className="flex flex-wrap gap-1">
                    {selectedReport.analyzedDocs.map((doc, i) => (
                      <span key={i} className="text-xs bg-bg-secondary border border-border px-2 py-0.5 rounded">
                        {doc}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 이슈 섹션 */}
              {SECTIONS.map((section) => {
                const issues = selectedReport[section.key] || []
                const isOpen = openSections.has(section.key)
                return (
                  <div key={section.key} className="border border-border rounded-lg mb-3 overflow-hidden">
                    <button
                      onClick={() => toggleSection(section.key)}
                      className="w-full flex items-center gap-2 px-4 py-3 bg-bg-secondary hover:bg-bg-hover transition-colors"
                    >
                      <span className={section.color}>{section.icon}</span>
                      <span className="text-sm font-medium text-text-primary flex-1 text-left">
                        {section.label}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        issues.length === 0 ? 'bg-green-900 text-green-400' : 'bg-yellow-900 text-yellow-400'
                      }`}>
                        {issues.length === 0 ? '이상 없음' : `${issues.length}건`}
                      </span>
                      {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    </button>

                    {isOpen && (
                      <div className="p-4 bg-bg-primary">
                        {issues.length === 0 ? (
                          <div className="flex items-center gap-2 text-green-400 text-sm">
                            <CheckCircle size={14} />
                            검토할 사항이 없습니다.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {issues.map((issue, i) => (
                              <div key={i} className="issue-card">
                                <div className="flex items-start gap-2">
                                  <span className="text-xs text-text-muted mt-0.5 flex-shrink-0">{i + 1}.</span>
                                  <div className="text-xs text-text-primary leading-relaxed whitespace-pre-wrap">
                                    {issue}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}

              {/* 안내 문구 */}
              <div className="mt-4 p-3 bg-amber-900/20 border border-amber-700/30 rounded text-xs text-amber-400/80">
                ⚠ 위 항목들은 AI가 검토한 제안 사항입니다. 실제 수정은 작가 본인이 직접 판단하고 작성하셔야 합니다.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
