import { useEffect, useState } from 'react'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import type { ID, ShelterType } from '../../../shared/domain/types'
import { buildShelterUtilizations, filterShelters } from '../../../shared/map/shelterFilters'
import { visibleGroupsForNode } from '../../../shared/map/visibility'
import { he } from '../i18n/he'
import { BidiTemplate } from '../ui/Bdi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'

const SEARCH_DEBOUNCE_MS = 200

export function SearchBox(): React.JSX.Element {
  const project = useProjectStore((state) => state.project)
  const activeNodeId = useMapStore((state) => state.activeNodeId)
  const layerVisibility = useMapStore((state) => state.layerVisibility)
  const shelterFilters = useMapStore((state) => state.shelterFilters)
  const searchQuery = useMapStore((state) => state.searchQuery)
  const setSearchQuery = useMapStore((state) => state.setSearchQuery)
  const setShelterFilter = useMapStore((state) => state.setShelterFilter)

  const [inputValue, setInputValue] = useState(searchQuery)

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearchQuery(inputValue)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [inputValue, setSearchQuery])

  const typesById: Record<ID, ShelterType> = {}
  for (const type of project?.shelterTypes ?? []) {
    typesById[type.id] = type
  }
  const ctx = {
    mapNodeId: activeNodeId,
    nodes: project?.mapNodes ?? [],
    layerVisibility,
    searchQuery
  }
  const shelterUtilizations =
    project !== null
      ? buildShelterUtilizations(project.shelters, project.assignments, typesById)
      : {}
  const shelterCount =
    project !== null && layerVisibility.shelters
      ? filterShelters(project.shelters, shelterUtilizations, {
          searchQuery,
          full: shelterFilters.full,
          available: shelterFilters.available,
          activeNodeId,
          nodes: project.mapNodes,
          typesById
        }).length
      : 0
  const groupCount = project !== null ? visibleGroupsForNode(project.groups, ctx).length : 0

  return (
    <section className="sidebar-section search-box" aria-label={he.filters.title}>
      <h2 className="sidebar-title">{he.filters.title}</h2>
      <TextField
        size="small"
        fullWidth
        label={he.search.label}
        placeholder={he.search.placeholder}
        value={inputValue}
        onChange={(event) => setInputValue(event.target.value)}
      />
      <p className="search-count">
        <BidiTemplate
          template={he.search.count}
          values={{ shelters: shelterCount, groups: groupCount }}
        />
      </p>
      <FormControlLabel
        className="layer-toggle"
        control={
          <Switch
            size="small"
            checked={shelterFilters.full}
            onChange={(event) => setShelterFilter('full', event.target.checked)}
          />
        }
        label={he.filters.full}
      />
      <FormControlLabel
        className="layer-toggle"
        control={
          <Switch
            size="small"
            checked={shelterFilters.available}
            onChange={(event) => setShelterFilter('available', event.target.checked)}
          />
        }
        label={he.filters.available}
      />
    </section>
  )
}
