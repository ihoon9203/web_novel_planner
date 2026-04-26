import React, { useEffect, useState } from 'react'
import { useAppStore } from '../../store/appStore'
import { ChevronRight, ChevronDown, FileText, Folder, FolderOpen } from 'lucide-react'
import type { FileNode } from '../../../../types'

interface NodeItemProps {
  node: FileNode
  depth: number
  activeFilePath: string | null
  onFileClick: (node: FileNode) => void
}

function NodeItem({ node, depth, activeFilePath, onFileClick }: NodeItemProps): React.ReactElement {
  const [expanded, setExpanded] = useState(true)
  const indent = depth * 12

  if (node.type === 'directory') {
    return (
      <div>
        <div
          className="tree-item"
          style={{ paddingLeft: `${indent}px` }}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          {expanded
            ? <FolderOpen size={13} className="text-yellow-400 flex-shrink-0" />
            : <Folder size={13} className="text-yellow-400 flex-shrink-0" />}
          <span className="flex-1 truncate text-text-primary font-medium">{node.name}</span>
        </div>
        {expanded && node.children?.map((child) => (
          <NodeItem
            key={child.relativePath}
            node={child}
            depth={depth + 1}
            activeFilePath={activeFilePath}
            onFileClick={onFileClick}
          />
        ))}
      </div>
    )
  }

  const isActive = activeFilePath === node.relativePath
  const displayName = node.name.endsWith('.md') ? node.name.slice(0, -3) : node.name

  return (
    <div
      className={`tree-item ${isActive ? 'active' : ''}`}
      style={{ paddingLeft: `${indent + 4}px` }}
      onClick={() => onFileClick(node)}
    >
      <FileText size={12} className="text-text-secondary flex-shrink-0" />
      <span className="flex-1 truncate text-sm">{displayName}</span>
    </div>
  )
}

export default function FileTree(): React.ReactElement {
  const { workspacePath, activeSubId, setActiveDoc, fileTreeVersion } = useAppStore()
  const [tree, setTree] = useState<FileNode[]>([])

  useEffect(() => {
    if (!workspacePath) { setTree([]); return }
    window.api.readDirectoryTree(workspacePath).then((result) => {
      if (result) setTree(result)
    })
  }, [workspacePath, fileTreeVersion])

  async function handleFileClick(node: FileNode): Promise<void> {
    if (!workspacePath) return
    const content = await window.api.readDoc(workspacePath, node.relativePath)
    setActiveDoc(node.relativePath, content ?? '')
  }

  if (tree.length === 0) {
    return (
      <div className="px-4 py-8 text-center">
        <p className="text-xs text-text-muted">.md 파일이 없습니다.</p>
        <p className="text-xs text-text-muted mt-1">폴더에 파일을 추가하거나 챕터를 생성하세요.</p>
      </div>
    )
  }

  return (
    <div>
      {tree.map((node) => (
        <NodeItem
          key={node.relativePath}
          node={node}
          depth={0}
          activeFilePath={activeSubId}
          onFileClick={handleFileClick}
        />
      ))}
    </div>
  )
}
