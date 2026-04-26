import React, { useRef, useEffect, useCallback } from 'react'
import type { CharacterInfo, CharacterRelationship } from '../../../../types'

interface Props {
  characters: CharacterInfo[]
  relationships: CharacterRelationship[]
  selectedId: string | null
  onNodeClick: (id: string) => void
  onEdgeClick: (fromId: string, toId: string) => void
}

const REL_COLORS: Record<string, string> = {
  '연인': '#ec4899',
  '친구': '#4ade80',
  '적': '#f87171',
  '가족': '#fbbf24',
  '동료': '#60a5fa',
  '스승/제자': '#a78bfa',
  '기타': '#9ca3af',
}

const DEFAULT_NODE_COLOR = '#3a3a40'
const SELECTED_BG = '#0078d4'
const SELECTED_BORDER = '#4fc3f7'

type NodeDataSet = { update: (data: object) => void }

export default function CharacterGraph({ characters, relationships, selectedId, onNodeClick, onEdgeClick }: Props): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null)
  const networkRef = useRef<unknown>(null)
  const nodesRef = useRef<NodeDataSet | null>(null)

  // refs for values that should not trigger re-init
  const selectedIdRef = useRef(selectedId)
  const charactersRef = useRef(characters)
  const onNodeClickRef = useRef(onNodeClick)
  const onEdgeClickRef = useRef(onEdgeClick)

  useEffect(() => { selectedIdRef.current = selectedId }, [selectedId])
  useEffect(() => { charactersRef.current = characters }, [characters])
  useEffect(() => { onNodeClickRef.current = onNodeClick }, [onNodeClick])
  useEffect(() => { onEdgeClickRef.current = onEdgeClick }, [onEdgeClick])

  function nodeColor(c: CharacterInfo, isSelected: boolean) {
    const bg = c.color || DEFAULT_NODE_COLOR
    return {
      background: isSelected ? SELECTED_BG : bg,
      border: isSelected ? SELECTED_BORDER : '#666666',
      highlight: { background: SELECTED_BG, border: SELECTED_BORDER },
      hover: { background: isSelected ? SELECTED_BG : bg, border: '#aaaaaa' },
    }
  }

  const initGraph = useCallback(async () => {
    if (!containerRef.current || characters.length === 0) return

    const { Network, DataSet } = await import('vis-network/standalone')
    const curSelected = selectedIdRef.current

    const nodes = new DataSet(
      characters.map((c) => ({
        id: c.id,
        label: c.name,
        color: nodeColor(c, c.id === curSelected),
        font: { color: '#d4d4d4', size: 13, face: 'Malgun Gothic, sans-serif' },
        borderWidth: c.id === curSelected ? 2 : 1,
        size: 20,
        shape: 'ellipse',
      }))
    )

    const edges = new DataSet(
      relationships.map((r) => ({
        id: r.id,
        from: r.from,
        to: r.to,
        label: r.type,
        color: { color: REL_COLORS[r.type] || '#9ca3af', hover: '#ffffff' },
        font: { color: REL_COLORS[r.type] || '#9ca3af', size: 11, face: 'Malgun Gothic, sans-serif', align: 'middle' },
        width: 1.5,
        smooth: { enabled: true, type: 'curvedCW', roundness: 0.2 },
        arrows: { to: { enabled: true, scaleFactor: 0.5 } },
        title: r.description || undefined,
      }))
    )

    const options = {
      nodes: { borderWidthSelected: 2, shadow: { enabled: false } },
      edges: { shadow: false, selectionWidth: 2 },
      physics: {
        enabled: true,
        stabilization: { iterations: 100 },
        barnesHut: {
          gravitationalConstant: -3000,
          centralGravity: 0.3,
          springLength: 150,
          springConstant: 0.04,
        },
      },
      interaction: { hover: true, tooltipDelay: 200, navigationButtons: false, keyboard: false },
    }

    if (networkRef.current) {
      (networkRef.current as { destroy(): void }).destroy()
    }

    const network = new Network(containerRef.current, { nodes, edges }, options)
    networkRef.current = network
    nodesRef.current = nodes as unknown as NodeDataSet

    network.on('click', (params) => {
      if (params.nodes.length > 0) {
        onNodeClickRef.current(params.nodes[0] as string)
      } else if (params.edges.length > 0) {
        const edgeId = params.edges[0] as string
        const edge = edges.get(edgeId) as { from: string; to: string } | null
        if (edge) onEdgeClickRef.current(edge.from, edge.to)
      }
    })
  }, [characters, relationships]) // selectedId는 의도적으로 제외 — 선택 변경 시 아래 effect로만 처리

  useEffect(() => {
    initGraph()
    return () => {
      if (networkRef.current) {
        (networkRef.current as { destroy(): void }).destroy()
        networkRef.current = null
        nodesRef.current = null
      }
    }
  }, [initGraph])

  // 그래프를 재생성하지 않고 선택 노드 색상만 업데이트
  useEffect(() => {
    if (!nodesRef.current) return
    charactersRef.current.forEach((c) => {
      nodesRef.current!.update({
        id: c.id,
        color: nodeColor(c, c.id === selectedId),
        borderWidth: c.id === selectedId ? 2 : 1,
      })
    })
  }, [selectedId]) // eslint-disable-line react-hooks/exhaustive-deps

  if (characters.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-2 text-text-muted">
        <p className="text-sm">캐릭터가 없습니다.</p>
        <p className="text-xs">AI 분석을 실행하거나 직접 캐릭터를 추가하세요.</p>
      </div>
    )
  }

  return <div ref={containerRef} className="w-full h-full" />
}
