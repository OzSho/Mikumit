// @vitest-environment jsdom
import { useEffect, useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { configureAxe } from 'vitest-axe'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Popover from '@mui/material/Popover'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Snackbar from '@mui/material/Snackbar'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import type { MapNode, Shelter, ShelterType } from '../../../shared/domain/types'
import { he } from '../i18n/he'
import { AttributionCorner } from '../map/AttributionCorner'
import { ShelterLayer } from '../map/ShelterLayer'
import { renderThemed, type RenderResult } from './axeSetup'

// jsdom has no layout/canvas, so axe cannot compute color-contrast; the
// measured contrast matrix lives in theme/contrast.test.ts (both themes).
// Page-level best-practice rules (region/landmark/heading) do not apply to
// isolated component renders and are covered by the Playwright/manual passes.
const axe = configureAxe({
  rules: {
    'color-contrast': { enabled: false },
    region: { enabled: false },
    'landmark-one-main': { enabled: false },
    'page-has-heading-one': { enabled: false }
  }
})

const MODES = ['light', 'dark'] as const

function MenuExample(): React.JSX.Element {
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setAnchor(buttonRef.current)
  }, [])
  return (
    <>
      <button ref={buttonRef} type="button">
        {he.actions.title}
      </button>
      <Menu
        open={anchor !== null}
        anchorEl={anchor}
        dir="rtl"
        transitionDuration={0}
        onClose={() => {}}
      >
        <MenuItem>{he.import.menuFile}</MenuItem>
        <MenuItem>{he.import.menuFolder}</MenuItem>
      </Menu>
    </>
  )
}

function PopoverExample(): React.JSX.Element {
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setAnchor(buttonRef.current)
  }, [])
  return (
    <>
      <button ref={buttonRef} type="button">
        {he.map.entities.stackPopoverTitle}
      </button>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        dir="rtl"
        transitionDuration={0}
        onClose={() => {}}
      >
        <div className="stack-popover">
          <div className="stack-popover-title">{he.map.entities.stackPopoverTitle}</div>
          <button type="button" className="stack-popover-entry">
            {he.import.menuFile}
          </button>
        </div>
      </Popover>
    </>
  )
}

describe.each(MODES)('shared component axe — %s theme', (mode) => {
  const rendered: RenderResult[] = []

  async function render(element: React.JSX.Element): Promise<RenderResult> {
    const result = await renderThemed(element, mode)
    rendered.push(result)
    return result
  }

  afterEach(() => {
    while (rendered.length > 0) {
      rendered.pop()?.unmount()
    }
    document.body.innerHTML = ''
  })

  async function expectClean(target: Element): Promise<void> {
    const results = await axe(target)
    expect(results).toHaveNoViolations()
  }

  it('Button', async () => {
    const { container } = await render(
      <div>
        <Button variant="contained">{he.forms.common.save}</Button>
        <Button variant="outlined">{he.forms.common.cancel}</Button>
        <Button disabled>{he.common.save}</Button>
      </div>
    )
    await expectClean(container)
  })

  it('IconButton', async () => {
    const { container } = await render(
      <IconButton aria-label={he.about.close}>
        <span aria-hidden="true">×</span>
      </IconButton>
    )
    await expectClean(container)
  })

  it('Dialog', async () => {
    await render(
      <Dialog open dir="rtl" transitionDuration={0} aria-labelledby="a11y-dialog-title">
        <DialogTitle id="a11y-dialog-title">{he.about.title}</DialogTitle>
        <DialogContent>
          <p>{he.about.userData}</p>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {}}>{he.about.close}</Button>
        </DialogActions>
      </Dialog>
    )
    await expectClean(document.body)
  })

  it('TextField', async () => {
    const { container } = await render(
      <TextField
        label={he.search.label}
        placeholder={he.search.placeholder}
        helperText={he.filters.full}
        fullWidth
      />
    )
    await expectClean(container)
  })

  it('Menu', async () => {
    await render(<MenuExample />)
    await expectClean(document.body)
  })

  it('Popover', async () => {
    await render(<PopoverExample />)
    await expectClean(document.body)
  })

  it('Tooltip', async () => {
    await render(
      <Tooltip open title={he.map.rootAlert.label} enterDelay={0}>
        <IconButton aria-label={he.about.open}>
          <span aria-hidden="true">i</span>
        </IconButton>
      </Tooltip>
    )
    await expectClean(document.body)
  })

  it('Switch', async () => {
    const { container } = await render(
      <FormControlLabel
        control={<Switch checked={false} onChange={() => {}} />}
        label={he.layers.shelters}
      />
    )
    await expectClean(container)
  })

  it('Checkbox', async () => {
    const { container } = await render(
      <FormControlLabel
        control={<Checkbox checked={false} onChange={() => {}} />}
        label={he.assignment.days}
      />
    )
    await expectClean(container)
  })

  it('RadioGroup', async () => {
    const { container } = await render(
      <RadioGroup aria-label={he.import.modeLabel} value="merge" onChange={() => {}}>
        <FormControlLabel value="merge" control={<Radio />} label={he.import.modeMerge} />
        <FormControlLabel value="replace" control={<Radio />} label={he.import.modeReplace} />
      </RadioGroup>
    )
    await expectClean(container)
  })

  it('Select', async () => {
    const { container } = await render(
      <TextField select label={he.map.vectorMap.packLabel} value="a" onChange={() => {}}>
        <MenuItem value="a">{he.map.vectorMap.packLabel}</MenuItem>
      </TextField>
    )
    await expectClean(container)
  })

  it('Alert', async () => {
    const { container } = await render(
      <div>
        <Alert severity="error">{he.assignment.crossNode}</Alert>
        <Alert severity="warning">{he.assignment.invalidWindows}</Alert>
        <Alert severity="info">{he.import.previewTitle}</Alert>
        <Alert severity="success">{he.reports.savedSimple}</Alert>
      </div>
    )
    await expectClean(container)
  })

  it('Snackbar', async () => {
    await render(
      <Snackbar
        open
        dir="rtl"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        onClose={() => {}}
      >
        <Alert severity="success">{he.reports.savedSimple}</Alert>
      </Snackbar>
    )
    await expectClean(document.body)
  })

  it('CircularProgress', async () => {
    const { container } = await render(<CircularProgress aria-label={he.app.loading} />)
    await expectClean(container)
  })

  it('AttributionCorner link', async () => {
    const { container } = await render(<AttributionCorner />)
    await expectClean(container)
  })

  it('ShelterLayer halo keeps shelter clickable and keyboard-selectable', async () => {
    const shelterId = 'shelter-1'
    const node: MapNode = {
      id: 'node-1',
      parentId: null,
      name: 'מפה',
      kind: 'place',
      depth: 0,
      image: { src: 'maps/00000000-0000-0000-0000-000000000000.png', widthPx: 100, heightPx: 100 },
      calibration: { pixelsPerMeter: 10 }
    }
    const type: ShelterType = {
      id: 'rehavam',
      name: 'מקלט רווח',
      builtIn: true,
      m2PerPerson: 0.25,
      defaultAreaM2: 20,
      footprint: { kind: 'rect', widthM: 4, heightM: 5 },
      color: '#2E7D32'
    }
    const shelter: Shelter = {
      id: shelterId,
      typeId: type.id,
      mapNodeId: node.id,
      position: { x: 10, y: 20 },
      capacitySource: 'area',
      areaM2: 20,
      capacityPeople: 80,
      alertSeconds: 60,
      alertSource: 'mapDefault',
      radiusMeters: 62.4,
      radiusIsOverride: false,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z'
    }
    const onSelectShelter = vi.fn()
    const { container } = await render(
      <svg>
        <ShelterLayer
          shelters={[shelter]}
          nodes={[node]}
          activeNodeId={node.id}
          typesById={{ [type.id]: type }}
          viewport={{ tx: 0, ty: 0, scale: 10 }}
          highlightedShelterId={null}
          selectedShelterId={null}
          fullShelterIds={new Set()}
          dragEnabled={false}
          onSelectShelter={onSelectShelter}
          onMoveShelter={() => {}}
          calibrated
        />
      </svg>
    )

    const halo = container.querySelector('[data-entity-halo="true"]')
    expect(halo).not.toBeNull()
    expect(halo?.getAttribute('pointer-events')).toBe('none')

    const shape = container.querySelector('rect[role="button"]')
    expect(shape).not.toBeNull()
    expect(shape?.getAttribute('aria-label')).toContain(type.name)

    shape?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(onSelectShelter).toHaveBeenCalledWith(shelterId)

    onSelectShelter.mockClear()
    shape?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(onSelectShelter).toHaveBeenCalledWith(shelterId)

    await expectClean(container)
  })
})
