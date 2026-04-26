export interface SubChapter {
  id: string
  chapterKey: number
  subKey: number
  title: string
  fileName: string
  analyzed: boolean
  analyzedAt: string | null
  lastModified: string
  createdAt: string
}

export interface Chapter {
  id: string
  key: number
  title: string
  subchapters: SubChapter[]
}

export interface WorkspaceMetadata {
  version: number
  workspaceName: string
  chapters: Chapter[]
}

export interface CharacterInfo {
  id: string
  name: string
  color?: string
  personality: string[]
  speechStyle: string
  background: string
  narrative: string
  appearsIn: string[]
}

export interface CharacterRelationship {
  id: string
  from: string
  to: string
  type: '연인' | '친구' | '적' | '가족' | '동료' | '스승/제자' | '기타'
  description: string
}

export interface CharacterData {
  characters: CharacterInfo[]
  relationships: CharacterRelationship[]
}

export interface AnalysisResult {
  subId: string
  analyzedAt: string
  characters: Array<{
    name: string
    personality: string[]
    speechStyle: string
    background: string
    narrative: string
  }>
  background: {
    time: string
    place: string
    atmosphere: string
    details: string[]
  }
  worldSetting: {
    genre: string
    rules: string[]
    systems: string[]
    description: string
  }
}

export interface Book {
  name: string
  path: string
}

// 실제 디렉토리 구조를 표현하는 트리 노드
// label 필드는 AI가 대단위/중단위/소단위 등 계층을 분류할 때 사용 (미구현, 예약됨)
export interface FileNode {
  name: string
  relativePath: string
  type: 'file' | 'directory'
  children?: FileNode[]
  label?: string
}

export interface RoutineReport {
  date: string
  analyzedDocs: string[]
  inconsistencies: string[]
  characterVoiceIssues: string[]
  speechStyleIssues: string[]
  settingViolations: string[]
  grammarIssues: string[]
}
