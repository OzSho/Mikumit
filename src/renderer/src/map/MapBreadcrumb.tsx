import type { ID, MapNode } from '../../../shared/domain/types'
import { buildBreadcrumb } from '../../../shared/map/treePaths'
import { he } from '../i18n/he'
import { Bdi } from '../ui/Bdi'

export interface MapBreadcrumbProps {
  nodes: readonly MapNode[]
  activeNodeId: ID | null
  onNavigate: (nodeId: ID) => void
}

export function MapBreadcrumb({
  nodes,
  activeNodeId,
  onNavigate
}: MapBreadcrumbProps): React.JSX.Element {
  const path = activeNodeId !== null ? buildBreadcrumb(nodes, activeNodeId) : []

  return (
    <nav className="map-breadcrumb" aria-label={he.map.breadcrumb.label}>
      {path.map((node, index) => {
        const isCurrent = index === path.length - 1
        const label = (
          <>
            {he.map.kind[node.kind]}: <Bdi>{node.name}</Bdi>
          </>
        )
        return (
          <span key={node.id} className="map-breadcrumb-item">
            {index > 0 ? <span className="map-breadcrumb-sep">/</span> : null}
            {isCurrent ? (
              <span className="map-breadcrumb-current">{label}</span>
            ) : (
              <button
                type="button"
                className="map-breadcrumb-button"
                onClick={() => onNavigate(node.id)}
              >
                {label}
              </button>
            )}
          </span>
        )
      })}
    </nav>
  )
}
