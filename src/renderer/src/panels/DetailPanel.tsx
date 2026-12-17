import type { ReportType } from '../reports/reportUi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'
import { GroupDetailPanel } from './GroupDetailPanel'
import { ShelterDetailPanel } from './ShelterDetailPanel'
import { ZoneDetailPanel } from './ZoneDetailPanel'

export interface DetailPanelProps {
  onOpenReport: (reportType: ReportType, entityId: string) => void
}

export function DetailPanel({ onOpenReport }: DetailPanelProps): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const selectedEntity = useMapStore((state) => state.selectedEntity)

  if (project === null || selectedEntity === null) return null
  if (selectedEntity.kind === 'shelter') {
    const shelter = project.shelters.find((candidate) => candidate.id === selectedEntity.id)
    if (shelter === undefined) return null
    return <ShelterDetailPanel project={project} shelter={shelter} onOpenReport={onOpenReport} />
  }
  if (selectedEntity.kind === 'group') {
    const group = project.groups.find((candidate) => candidate.id === selectedEntity.id)
    if (group === undefined) return null
    return <GroupDetailPanel project={project} group={group} onOpenReport={onOpenReport} />
  }
  if (selectedEntity.kind === 'zone') {
    const zone = project.coverageZones.find((candidate) => candidate.id === selectedEntity.id)
    if (zone === undefined) return null
    return <ZoneDetailPanel project={project} zone={zone} onOpenReport={onOpenReport} />
  }

  return null
}
