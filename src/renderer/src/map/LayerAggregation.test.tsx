import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type {
  CoverageZone,
  Group,
  ID,
  MapNode,
  Shelter,
  ShelterType,
  ZoneMetrics
} from '../../../shared/domain/types'
import { GroupLayer } from './GroupLayer'
import { RadiusLayer } from './RadiusLayer'
import { ShelterLayer } from './ShelterLayer'
import { ZoneLayer } from './ZoneLayer'

const now = '2026-01-01T00:00:00.000Z'
const SRC = 'maps/00000000-0000-0000-0000-000000000000.png'
const viewport = { tx: 0, ty: 0, scale: 10 }

const root: MapNode = {
  id: 'root',
  parentId: null,
  name: 'root',
  kind: 'place',
  depth: 0,
  image: { src: SRC, widthPx: 100, heightPx: 100 },
  calibration: { pixelsPerMeter: 10 }
}
const child: MapNode = {
  id: 'child',
  parentId: 'root',
  name: 'child',
  kind: 'area',
  depth: 1,
  image: { src: SRC, widthPx: 100, heightPx: 100 },
  calibration: { pixelsPerMeter: 10 },
  anchorOnParent: { x: 10, y: 20 }
}
const uncalibratedChild: MapNode = {
  id: 'uncalibrated',
  parentId: 'root',
  name: 'uncalibrated',
  kind: 'area',
  depth: 1,
  image: { src: SRC, widthPx: 100, heightPx: 100 },
  calibration: { pixelsPerMeter: 0 },
  anchorOnParent: { x: 1, y: 1 }
}
const nodes = [root, child, uncalibratedChild]

const typesById: Record<ID, ShelterType> = {
  rectType: {
    id: 'rectType',
    name: 'מלבן',
    builtIn: false,
    m2PerPerson: 0.25,
    defaultAreaM2: 8,
    footprint: { kind: 'rect', widthM: 4, heightM: 2 },
    color: '#2E7D32'
  }
}

const shelter: Shelter = {
  id: 's1',
  typeId: 'rectType',
  mapNodeId: 'child',
  position: { x: 1, y: 2 },
  capacitySource: 'people',
  capacityPeople: 10,
  alertSeconds: 60,
  alertSource: 'mapDefault',
  radiusMeters: 62.4,
  radiusIsOverride: false,
  label: 'מקלט',
  createdAt: now,
  updatedAt: now
}

const uncalibratedShelter: Shelter = {
  ...shelter,
  id: 's-uncal',
  mapNodeId: 'uncalibrated'
}

const group: Group = {
  id: 'g1',
  label: 'קבוצה',
  headcount: 5,
  location: { mapNodeId: 'child', position: { x: 1, y: 2 } },
  createdAt: now,
  updatedAt: now
}

const zone: CoverageZone = {
  id: 'z1',
  mapNodeId: 'child',
  name: 'אזור',
  polygon: [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 0, y: 2 }
  ]
}

const metricsById: Record<ID, ZoneMetrics> = {
  z1: { zoneId: 'z1', demandPeople: 0, coveredPeople: 0, coveragePercent: 0 }
}

describe('F3 layer aggregation', () => {
  it('transforms radius circle center into the active ancestor frame and keeps radius', () => {
    const html = renderToStaticMarkup(
      <svg>
        <RadiusLayer
          shelters={[shelter, uncalibratedShelter]}
          nodes={nodes}
          activeNodeId="root"
          calibrated
        />
      </svg>
    )
    expect(html).toContain('cx="11"')
    expect(html).toContain('cy="22"')
    expect(html).toContain('r="62.4"')
    expect((html.match(/<circle/g) ?? []).length).toBe(1)
  })

  it('transforms shelter footprints into the active ancestor frame', () => {
    const html = renderToStaticMarkup(
      <svg>
        <ShelterLayer
          shelters={[shelter, uncalibratedShelter]}
          nodes={nodes}
          activeNodeId="root"
          typesById={typesById}
          viewport={viewport}
          highlightedShelterId={null}
          selectedShelterId={null}
          fullShelterIds={new Set()}
          dragEnabled={false}
          onSelectShelter={() => {}}
          onMoveShelter={() => {}}
          calibrated
        />
      </svg>
    )
    expect(html).toContain('x="9"')
    expect(html).toContain('y="21"')
    expect(html).toContain('width="4"')
    expect(html).toContain('height="2"')
    // Halo underlay + footprint shape for the calibrated shelter.
    expect((html.match(/<rect/g) ?? []).length).toBe(2)
    expect(html).toContain('data-entity-halo="true"')
    expect(html).toContain('pointer-events="none"')
  })

  it('transforms group marker positions into the active ancestor frame', () => {
    const html = renderToStaticMarkup(
      <svg>
        <GroupLayer
          groups={[group]}
          nodes={nodes}
          activeNodeId="root"
          viewport={viewport}
          selectedGroupId={null}
          dragEnabled={false}
          onSelectGroup={() => {}}
          onMoveGroup={() => {}}
          calibrated
        />
      </svg>
    )
    expect(html).toContain('cx="11"')
    expect(html).toContain('cy="22"')
  })

  it('renders group marker as separate dot, count badge, and label with inverse scaling', () => {
    const html = renderToStaticMarkup(
      <svg>
        <GroupLayer
          groups={[group]}
          nodes={nodes}
          activeNodeId="root"
          viewport={viewport}
          selectedGroupId={null}
          dragEnabled={false}
          onSelectGroup={() => {}}
          onMoveGroup={() => {}}
          calibrated
        />
      </svg>
    )
    expect((html.match(/<circle/g) ?? []).length).toBe(2)
    expect(html).toContain('r="0.6"')
    expect(html).toContain('r="1.5"')
    expect(html).toContain('cy="19.9"')
    expect(html).toContain('y="24.4"')
    expect(html).toContain('font-size="1.8"')
    expect(html).toContain('font-size="1.65"')
    expect(html).toContain('>קבוצה</text>')
    expect(html).toContain('>5</text>')
    expect(html).not.toContain('>קבוצה · 5</text>')
  })

  it('transforms zone polygon vertices into the active ancestor frame', () => {
    const html = renderToStaticMarkup(
      <svg>
        <ZoneLayer
          zones={[zone]}
          nodes={nodes}
          activeNodeId="root"
          viewport={viewport}
          selectedZoneId={null}
          onSelectZone={() => {}}
          heatEnabled={false}
          metricsById={metricsById}
          calibrated
        />
      </svg>
    )
    expect(html).toContain('points="10,20 12,20 10,22"')
  })

  it('marks only the selected zone draggable when zone drag is enabled', () => {
    const selectedHtml = renderToStaticMarkup(
      <svg>
        <ZoneLayer
          zones={[zone]}
          nodes={nodes}
          activeNodeId="root"
          viewport={viewport}
          selectedZoneId="z1"
          onSelectZone={() => {}}
          heatEnabled={false}
          metricsById={metricsById}
          calibrated
          dragEnabled
          onMoveZone={() => {}}
        />
      </svg>
    )
    expect(selectedHtml).toContain('data-entity-drag="true"')
    expect(selectedHtml).toContain('cursor:move')

    const unselectedHtml = renderToStaticMarkup(
      <svg>
        <ZoneLayer
          zones={[zone]}
          nodes={nodes}
          activeNodeId="root"
          viewport={viewport}
          selectedZoneId={null}
          onSelectZone={() => {}}
          heatEnabled={false}
          metricsById={metricsById}
          calibrated
          dragEnabled
          onMoveZone={() => {}}
        />
      </svg>
    )
    expect(unselectedHtml).not.toContain('data-entity-drag="true"')

    const disabledHtml = renderToStaticMarkup(
      <svg>
        <ZoneLayer
          zones={[zone]}
          nodes={nodes}
          activeNodeId="root"
          viewport={viewport}
          selectedZoneId="z1"
          onSelectZone={() => {}}
          heatEnabled={false}
          metricsById={metricsById}
          calibrated
          dragEnabled={false}
          onMoveZone={() => {}}
        />
      </svg>
    )
    expect(disabledHtml).not.toContain('data-entity-drag="true"')
  })
})

describe('full shelter badge (M11 S5)', () => {
  it('renders the red circle ! badge with the מלא tooltip only for full shelters', () => {
    const fullHtml = renderToStaticMarkup(
      <svg>
        <ShelterLayer
          shelters={[shelter]}
          nodes={nodes}
          activeNodeId="root"
          typesById={typesById}
          viewport={viewport}
          highlightedShelterId={null}
          selectedShelterId={null}
          fullShelterIds={new Set(['s1'])}
          dragEnabled={false}
          onSelectShelter={() => {}}
          onMoveShelter={() => {}}
          calibrated
        />
      </svg>
    )
    expect(fullHtml).toContain('shelter-warning-badge')
    expect(fullHtml).toContain('מלא')
    expect(fullHtml).toContain('>!</text>')

    const notFullHtml = renderToStaticMarkup(
      <svg>
        <ShelterLayer
          shelters={[shelter]}
          nodes={nodes}
          activeNodeId="root"
          typesById={typesById}
          viewport={viewport}
          highlightedShelterId={null}
          selectedShelterId={null}
          fullShelterIds={new Set()}
          dragEnabled={false}
          onSelectShelter={() => {}}
          onMoveShelter={() => {}}
          calibrated
        />
      </svg>
    )
    expect(notFullHtml).not.toContain('shelter-warning-badge')
    expect(notFullHtml).not.toContain('>!</text>')
  })

  it('places the badge at the top-right corner of the rotated effective footprint AABB', () => {
    const rotated: Shelter = {
      ...shelter,
      id: 's-rot',
      mapNodeId: 'root',
      position: { x: 0, y: 0 },
      rotationDeg: 90
    }
    const html = renderToStaticMarkup(
      <svg>
        <ShelterLayer
          shelters={[rotated]}
          nodes={nodes}
          activeNodeId="root"
          typesById={typesById}
          viewport={viewport}
          highlightedShelterId={null}
          selectedShelterId={null}
          fullShelterIds={new Set(['s-rot'])}
          dragEnabled={false}
          onSelectShelter={() => {}}
          onMoveShelter={() => {}}
          calibrated
        />
      </svg>
    )
    // rect 4x2 rotated 90deg -> AABB x in [-1, 1], y in [-2, 2]; top-right = (1, -2)
    const cx = /<circle cx="([^"]+)"/.exec(html)?.[1]
    expect(cx).toBeDefined()
    expect(Number(cx)).toBeCloseTo(1, 10)
    expect(html).toContain('cy="-2"')
  })
})
