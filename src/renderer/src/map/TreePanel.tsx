import { useEffect, useState } from 'react'
import { useTheme } from '@mui/material/styles'
import type { ID, ProjectData } from '../../../shared/domain/types'
import type { PackListEntry } from '../../../shared/data/vectorPacksTypes'
import { bboxExtendsOutsidePack } from '../../../shared/map/vector/bboxSelection'
import { childrenOf } from '../../../shared/map/treePaths'
import { he } from '../i18n/he'
import { Bdi } from '../ui/Bdi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'
import { useImageObjectUrl } from './useImageObjectUrl'

export interface TreePanelProps {
  project: ProjectData
  activeNodeId: ID | null
  onNavigate: (nodeId: ID) => void
}

function NodeThumbnail({ src }: { src?: string }): React.JSX.Element {
  const { url } = useImageObjectUrl(src ?? null)
  if (url === null) {
    return <span className="tree-thumb tree-thumb-empty" aria-hidden="true" />
  }
  return <img className="tree-thumb" src={url} alt="" />
}

export function TreePanel({
  project,
  activeNodeId,
  onNavigate
}: TreePanelProps): React.JSX.Element {
  const collapsedNodeIds = useMapStore((state) => state.collapsedNodeIds)
  const toggleNodeCollapsed = useMapStore((state) => state.toggleNodeCollapsed)
  const invalidMapNodes = useProjectStore((state) => state.invalidMapNodes)
  const removeInvalidMapNode = useProjectStore((state) => state.removeInvalidMapNode)
  const appMode = useMapStore((state) => state.appMode)
  const theme = useTheme()
  const collapsedGlyph = theme.direction === 'rtl' ? '◂' : '▸'
  const [packs, setPacks] = useState<PackListEntry[] | null>(null)
  const vectorPackKey = project.mapNodes
    .map((node) => node.vector?.packId ?? '')
    .filter((value) => value !== '')
    .join(',')

  useEffect(() => {
    if (vectorPackKey === '') return
    let active = true
    window.shelterApi
      .listPacks()
      .then((result) => {
        if (active) setPacks(result.packs)
      })
      .catch(() => {
        if (active) setPacks([])
      })
    return () => {
      active = false
    }
  }, [vectorPackKey])

  const renderNodes = (parentId: ID | null): React.JSX.Element[] =>
    childrenOf(project.mapNodes, parentId).map((node) => {
      const children = childrenOf(project.mapNodes, node.id)
      const collapsed = collapsedNodeIds[node.id] === true
      return (
        <div key={node.id} className="tree-node">
          <div className="tree-node-row">
            {children.length > 0 ? (
              <button
                type="button"
                className="tree-toggle"
                aria-expanded={!collapsed}
                aria-label={collapsed ? he.map.tree.expandNode : he.map.tree.collapseNode}
                onClick={(event) => {
                  event.stopPropagation()
                  toggleNodeCollapsed(node.id)
                }}
              >
                {collapsed ? collapsedGlyph : '▾'}
              </button>
            ) : (
              <span className="tree-toggle-spacer" aria-hidden="true" />
            )}
            <button
              type="button"
              className={`tree-row${node.id === activeNodeId ? ' tree-row-active' : ''}`}
              style={{ paddingInlineStart: `${8 + node.depth * 16}px` }}
              onClick={() => onNavigate(node.id)}
            >
              <span className={`tree-kind-dot tree-kind-${node.kind}`} aria-hidden="true" />
              <NodeThumbnail src={node.image?.src} />
              {node.vector !== undefined &&
              bboxExtendsOutsidePack(
                node.vector.bounds,
                packs?.find((pack) => pack.packId === node.vector?.packId)?.header.bounds ?? null
              ) ? (
                <span
                  className="tree-warning"
                  title={he.map.vectorMap.outsidePackWarning}
                  aria-label={he.map.vectorMap.outsidePackWarning}
                >
                  ⚠
                </span>
              ) : null}
              <span className="tree-row-name">{node.name}</span>
              <span className="tree-row-kind">{he.map.kind[node.kind]}</span>
            </button>
          </div>
          {collapsed ? null : renderNodes(node.id)}
        </div>
      )
    })

  return (
    <section className="tree-panel" aria-label={he.map.tree.title}>
      <h2 className="tree-title">{he.map.tree.title}</h2>
      <div className="tree-list">
        {renderNodes(null)}
        {invalidMapNodes.map((entry) => (
          <div key={entry.key} className="tree-node tree-invalid-node">
            <div className="tree-node-row">
              <span className="tree-invalid-badge">{he.map.invalidNodes.badge}</span>
              <span className="tree-row-name">
                <Bdi>{entry.name ?? entry.id ?? he.map.invalidNodes.unknownName}</Bdi>
              </span>
              {appMode === 'edit' ? (
                <button
                  type="button"
                  className="tree-invalid-delete"
                  onClick={() => removeInvalidMapNode(entry.key)}
                >
                  {he.map.invalidNodes.delete}
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
