import { useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import type { Footprint, ProjectData, ShelterType } from '../../../shared/domain/types'
import { he } from '../i18n/he'
import { formatDecimal } from '../panels/format'
import { Bdi } from '../ui/Bdi'
import { useProjectStore } from '../stores/projectStore'
import { isPositiveFinite, parseFiniteNumber } from './validation'

export interface ShelterTypeDialogProps {
  open: boolean
  type: ShelterType | null
  onClose: () => void
}

interface TypeFormValues {
  name: string
  m2PerPerson: string
  defaultAreaM2: string
  widthM: string
  heightM: string
  color: string
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i

function initialValuesFor(type: ShelterType | null, project: ProjectData): TypeFormValues {
  if (type === null) {
    return {
      name: '',
      m2PerPerson: formatDecimal(project.settings.defaultM2PerPerson, 3),
      defaultAreaM2: '',
      widthM: '',
      heightM: '',
      // Default colour for a new shelter type is user data, not a UI theme token.
      color: '#1565C0'
    }
  }
  if (type.footprint.kind === 'rect') {
    const footprint = type.footprint
    return {
      name: type.name,
      m2PerPerson: formatDecimal(type.m2PerPerson, 3),
      defaultAreaM2:
        type.defaultAreaM2 !== undefined
          ? formatDecimal(type.defaultAreaM2, 3)
          : formatDecimal(footprint.widthM * footprint.heightM, 3),
      widthM: formatDecimal(footprint.widthM, 3),
      heightM: formatDecimal(footprint.heightM, 3),
      color: type.color
    }
  }
  return {
    name: type.name,
    m2PerPerson: formatDecimal(type.m2PerPerson, 3),
    defaultAreaM2: type.defaultAreaM2 !== undefined ? formatDecimal(type.defaultAreaM2, 3) : '',
    widthM: '',
    heightM: '',
    color: type.color
  }
}

export function ShelterTypeDialog({
  open,
  type,
  onClose
}: ShelterTypeDialogProps): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const [values, setValues] = useState<TypeFormValues>(() =>
    initialValuesFor(type, project ?? ({ settings: { defaultM2PerPerson: 0.25 } } as ProjectData))
  )

  if (project === null) return null

  const update = (patch: Partial<TypeFormValues>): void => {
    setValues((current) => ({ ...current, ...patch }))
  }

  const editingPolygon = type !== null && type.footprint.kind === 'polygon'
  const m2 = parseFiniteNumber(values.m2PerPerson)
  const defaultArea = parseFiniteNumber(values.defaultAreaM2)
  const widthM = parseFiniteNumber(values.widthM)
  const heightM = parseFiniteNumber(values.heightM)

  const nameError = values.name.trim() === '' ? he.forms.type.invalidName : undefined
  const m2Error = !isPositiveFinite(m2) ? he.forms.type.invalidM2 : undefined
  const defaultAreaError = !isPositiveFinite(defaultArea)
    ? he.forms.type.invalidDefaultArea
    : undefined
  const widthError =
    !editingPolygon && !isPositiveFinite(widthM) ? he.forms.type.invalidWidth : undefined
  const heightError =
    !editingPolygon && !isPositiveFinite(heightM) ? he.forms.type.invalidHeight : undefined
  const colorError = HEX_COLOR.test(values.color) ? undefined : he.forms.type.invalidColor

  const valid =
    nameError === undefined &&
    m2Error === undefined &&
    defaultAreaError === undefined &&
    widthError === undefined &&
    heightError === undefined &&
    colorError === undefined

  const handleSave = (): void => {
    if (
      !valid ||
      !isPositiveFinite(m2) ||
      !isPositiveFinite(defaultArea) ||
      (editingPolygon ? false : !isPositiveFinite(widthM) || !isPositiveFinite(heightM))
    ) {
      return
    }
    const footprint: Footprint = editingPolygon
      ? type.footprint
      : { kind: 'rect', widthM: widthM as number, heightM: heightM as number }
    const updated: ShelterType =
      type === null
        ? {
            id: crypto.randomUUID(),
            name: values.name.trim(),
            builtIn: false,
            m2PerPerson: m2,
            defaultAreaM2: defaultArea,
            footprint,
            color: values.color
          }
        : {
            ...type,
            name: values.name.trim(),
            m2PerPerson: m2,
            defaultAreaM2: defaultArea,
            footprint,
            color: values.color
          }

    useProjectStore.getState().replaceProject((current) => {
      if (type === null) {
        return { ...current, shelterTypes: [...current.shelterTypes, updated] }
      }
      if (!current.shelterTypes.some((candidate) => candidate.id === type.id)) return current
      return {
        ...current,
        shelterTypes: current.shelterTypes.map((candidate) =>
          candidate.id === type.id ? updated : candidate
        )
      }
    })
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} dir="rtl" fullWidth maxWidth="sm">
      <DialogTitle>{type === null ? he.forms.type.titleAdd : he.forms.type.titleEdit}</DialogTitle>
      <DialogContent>
        <div className="form-grid">
          <TextField
            label={he.forms.type.name}
            value={values.name}
            onChange={(event) => update({ name: event.target.value })}
            error={nameError !== undefined}
            helperText={nameError}
            size="small"
            fullWidth
            className="form-full-row"
          />
          <TextField
            label={he.forms.type.m2PerPerson}
            type="number"
            value={values.m2PerPerson}
            onChange={(event) => update({ m2PerPerson: event.target.value })}
            error={m2Error !== undefined}
            helperText={m2Error}
            size="small"
            fullWidth
          />
          <TextField
            label={he.forms.type.defaultAreaM2}
            type="number"
            value={values.defaultAreaM2}
            onChange={(event) => update({ defaultAreaM2: event.target.value })}
            error={defaultAreaError !== undefined}
            helperText={defaultAreaError}
            size="small"
            fullWidth
          />
          {editingPolygon ? (
            <p className="form-hint form-full-row">{he.forms.type.polygonReadonly}</p>
          ) : (
            <>
              <TextField
                label={he.forms.type.widthM}
                type="number"
                value={values.widthM}
                onChange={(event) => update({ widthM: event.target.value })}
                error={widthError !== undefined}
                helperText={widthError}
                size="small"
                fullWidth
              />
              <TextField
                label={he.forms.type.heightM}
                type="number"
                value={values.heightM}
                onChange={(event) => update({ heightM: event.target.value })}
                error={heightError !== undefined}
                helperText={heightError}
                size="small"
                fullWidth
              />
            </>
          )}
          <label className="form-color-field form-full-row">
            <span>{he.forms.type.color}</span>
            <input
              type="color"
              value={values.color}
              onChange={(event) => update({ color: event.target.value })}
              aria-label={he.forms.type.color}
            />
            <code>
              <Bdi>{values.color}</Bdi>
            </code>
          </label>
          {colorError !== undefined ? (
            <p className="modal-error form-full-row">{colorError}</p>
          ) : null}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{he.forms.common.cancel}</Button>
        <Button variant="contained" disabled={!valid} onClick={handleSave}>
          {he.forms.common.save}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
