import {
  collectUncoveredGroups,
  filterUncoveredGroupsInZone
} from '../../../shared/map/uncoveredPredicates'
import { he } from '../i18n/he'
import { BidiTemplate } from '../ui/Bdi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'

export function UncoveredGroupsPanel(): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const open = useMapStore((state) => state.uncoveredGroupsOpen)
  const zoneFilterId = useMapStore((state) => state.uncoveredZoneFilterId)
  const setOpen = useMapStore((state) => state.setUncoveredGroupsOpen)
  const setZoneFilter = useMapStore((state) => state.setUncoveredZoneFilter)
  const setSelectedEntity = useMapStore((state) => state.setSelectedEntity)

  if (project === null) return null

  const rows = collectUncoveredGroups(project)
  const filterZone =
    zoneFilterId !== null
      ? (project.coverageZones.find((zone) => zone.id === zoneFilterId) ?? null)
      : null
  const visibleRows = filterZone !== null ? filterUncoveredGroupsInZone(rows, filterZone) : rows

  return (
    <section className="sidebar-section uncovered-panel" aria-label={he.uncovered.title}>
      <button
        type="button"
        className="uncovered-header"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>{he.uncovered.title}</span>
        <span className="uncovered-count">{visibleRows.length}</span>
      </button>
      {open ? (
        <div className="uncovered-body">
          {filterZone !== null ? (
            <div className="uncovered-filter">
              <span>
                <BidiTemplate
                  template={he.uncovered.filteredBy}
                  values={{ name: filterZone.name }}
                />
              </span>
              <button type="button" className="link-button" onClick={() => setZoneFilter(null)}>
                {he.uncovered.clearFilter}
              </button>
            </div>
          ) : null}
          {visibleRows.length === 0 ? (
            <p className="detail-muted">{he.uncovered.empty}</p>
          ) : (
            <div className="uncovered-list">
              {visibleRows.map((row) => (
                <button
                  key={row.group.id}
                  type="button"
                  className="uncovered-row"
                  onClick={() => setSelectedEntity({ kind: 'group', id: row.group.id })}
                >
                  <span className="uncovered-row-title">
                    <strong>{row.group.label}</strong>
                    {row.temporalUncovered ? (
                      <span className="uncovered-temporal">{he.uncovered.temporal}</span>
                    ) : null}
                  </span>
                  <span className="uncovered-meta">
                    <BidiTemplate
                      template={`${he.uncovered.headcount}: {headcount} · ${he.uncovered.covered}: {covered} · ${he.uncovered.uncovered}: {uncovered}`}
                      values={{
                        headcount: row.headcount,
                        covered: row.covered,
                        uncovered: row.uncovered
                      }}
                    />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </section>
  )
}
