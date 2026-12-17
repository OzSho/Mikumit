import type { ID, ProjectData } from '../../../shared/domain/types'
import { childrenOf } from '../../../shared/map/treePaths'
import { he } from '../i18n/he'
import { useMapStore } from '../stores/mapStore'
import { useImageObjectUrl } from './useImageObjectUrl'

export interface TreePanelProps {
  project: ProjectData
  activeNodeId: ID | null
  onNavigate: (nodeId: ID) => void
}

function NodeThumbnail({ src }: { src: string }): React.JSX.Element {
  const { url } = useImageObjectUrl(src)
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
                {collapsed ? '▸' : '▾'}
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
              <NodeThumbnail src={node.image.src} />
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
      <div className="tree-list">{renderNodes(null)}</div>
    </section>
  )
}
