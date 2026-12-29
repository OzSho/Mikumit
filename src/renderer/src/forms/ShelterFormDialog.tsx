import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import MenuItem from '@mui/material/MenuItem'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import TextField from '@mui/material/TextField'
import {
  areaFromCapacity,
  capacityFromArea,
  resolveShelterCapacity
} from '../../../shared/domain/capacity'
import { defaultRadiusMeters, resolveRadius } from '../../../shared/domain/radius'
import type { CapacitySource, ProjectData, Shelter } from '../../../shared/domain/types'
import {
  buildCustomPolygonShelterType,
  preservedCapacityOnResize,
  resizeCustomPolygonGeometry
} from '../../../shared/map/customPolygon'
import { boundsOfPoints, footprintPoints } from '../../../shared/map/footprint'
import { nearestAlertAncestor } from '../../../shared/map/nearestAlert'
import { he } from '../i18n/he'
import { formatDecimal } from '../panels/format'
import { Bdi, BidiTemplate } from '../ui/Bdi'
import { formatBidiTemplate } from '../ui/bidi'
import { useProjectStore } from '../stores/projectStore'
import {
  parseFiniteNumber,
  isPositiveFinite,
  isPositiveInteger,
  validateOptionalIsoDate
} from './validation'

export interface ShelterFormDialogProps {
  shelter: Shelter
  open: boolean
  onClose: () => void
}

interface ShelterFormValues {
  label: string
  typeId: string
  capacitySource: CapacitySource
  areaM2: string
  capacityPeople: string
  alertSource: 'mapDefault' | 'manual'
  alertSeconds: string
  radiusOverride: boolean
  radiusOverrideMeters: string
  constructionDate: string
  lastInspectionDate: string
  positionX: string
  positionY: string
  rotationDeg: string
  widthM: string
  heightM: string
  notes: string
}

function rootAlertSecondsFor(project: ProjectData, mapNodeId: string): number {
  return (
    nearestAlertAncestor(mapNodeId, project.mapNodes)?.defaultAlertSeconds ??
    project.settings.fallbackAlertSeconds
  )
}

function initialValuesFor(shelter: Shelter, project: ProjectData): ShelterFormValues {
  const type =
    project.shelterTypes.find((candidate) => candidate.id === shelter.typeId) ??
    project.shelterTypes[0]
  const resolved =
    type !== undefined
      ? resolveShelterCapacity(shelter, type)
      : { areaM2: shelter.areaM2 ?? 0, capacityPeople: shelter.capacityPeople }
  const alertSeconds =
    shelter.alertSource === 'manual'
      ? shelter.alertSeconds
      : rootAlertSecondsFor(project, shelter.mapNodeId)
  const defaultRadius = defaultRadiusMeters(
    alertSeconds,
    project.settings.walkSpeedMps,
    project.settings.safetyFactor
  )
  const customBox =
    shelter.customFootprint !== undefined
      ? boundsOfPoints(footprintPoints(shelter.customFootprint))
      : null
  return {
    label: shelter.label ?? '',
    typeId: type?.id ?? '',
    capacitySource: shelter.capacitySource,
    areaM2: formatDecimal(resolved.areaM2, 3),
    capacityPeople: String(resolved.capacityPeople),
    alertSource: shelter.alertSource === 'manual' ? 'manual' : 'mapDefault',
    alertSeconds: formatDecimal(alertSeconds, 3),
    radiusOverride: shelter.radiusIsOverride,
    radiusOverrideMeters: formatDecimal(
      shelter.radiusIsOverride ? shelter.radiusMeters : defaultRadius,
      3
    ),
    constructionDate: shelter.constructionDate ?? '',
    lastInspectionDate: shelter.lastInspectionDate ?? '',
    positionX: formatDecimal(shelter.position.x, 3),
    positionY: formatDecimal(shelter.position.y, 3),
    rotationDeg: formatDecimal(shelter.rotationDeg ?? 0, 3),
    widthM: customBox !== null ? formatDecimal(customBox.maxX - customBox.minX, 3) : '',
    heightM: customBox !== null ? formatDecimal(customBox.maxY - customBox.minY, 3) : '',
    notes: shelter.notes ?? ''
  }
}

export function ShelterFormDialog({
  shelter,
  open,
  onClose
}: ShelterFormDialogProps): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const [values, setValues] = useState<ShelterFormValues>(() =>
    project !== null
      ? initialValuesFor(shelter, project)
      : {
          label: '',
          typeId: '',
          capacitySource: 'area',
          areaM2: '',
          capacityPeople: '',
          alertSource: 'mapDefault',
          alertSeconds: '',
          radiusOverride: false,
          radiusOverrideMeters: '',
          constructionDate: '',
          lastInspectionDate: '',
          positionX: '',
          positionY: '',
          rotationDeg: '0',
          widthM: '',
          heightM: '',
          notes: ''
        }
  )

  if (project === null) return null

  const update = (patch: Partial<ShelterFormValues>): void => {
    setValues((current) => ({ ...current, ...patch }))
  }

  const type = project.shelterTypes.find((candidate) => candidate.id === values.typeId)
  const customFootprint = shelter.customFootprint
  const isCustomPolygon = customFootprint !== undefined
  const customBasePoints = customFootprint !== undefined ? footprintPoints(customFootprint) : []
  const customType = isCustomPolygon ? (type ?? buildCustomPolygonShelterType()) : type
  const areaNum = parseFiniteNumber(values.areaM2)
  const capacityNum = parseFiniteNumber(values.capacityPeople)
  const widthNum = parseFiniteNumber(values.widthM)
  const heightNum = parseFiniteNumber(values.heightM)
  const alertNum = parseFiniteNumber(values.alertSeconds)
  const overrideNum = parseFiniteNumber(values.radiusOverrideMeters)
  const positionX = parseFiniteNumber(values.positionX)
  const positionY = parseFiniteNumber(values.positionY)
  const rotation = parseFiniteNumber(values.rotationDeg)
  const rootAlertSeconds = rootAlertSecondsFor(project, shelter.mapNodeId)
  const effectiveAlertSeconds = values.alertSource === 'mapDefault' ? rootAlertSeconds : alertNum
  const effectiveAlertValid = isPositiveFinite(effectiveAlertSeconds) ? effectiveAlertSeconds : 0
  const defaultRadius = defaultRadiusMeters(
    effectiveAlertValid,
    project.settings.walkSpeedMps,
    project.settings.safetyFactor
  )
  const customGeometry =
    isCustomPolygon && isPositiveFinite(widthNum) && isPositiveFinite(heightNum)
      ? resizeCustomPolygonGeometry(customBasePoints, widthNum, heightNum)
      : null
  const customAreaM2 = customGeometry?.areaM2 ?? 0
  const customDerivedCapacity =
    customGeometry !== null && customType !== undefined
      ? capacityFromArea(customGeometry.areaM2, customType.m2PerPerson)
      : 0

  const typeError =
    !isCustomPolygon && type === undefined ? he.forms.shelter.invalidType : undefined
  const widthError =
    isCustomPolygon && !isPositiveFinite(widthNum) ? he.forms.shelter.invalidWidth : undefined
  const heightError =
    isCustomPolygon && !isPositiveFinite(heightNum) ? he.forms.shelter.invalidHeight : undefined
  const customCapacityError =
    !isCustomPolygon || customGeometry === null
      ? undefined
      : customDerivedCapacity < 1
        ? he.map.customPolygon.tooSmall
        : !isPositiveInteger(capacityNum) || capacityNum < 1 || capacityNum > customDerivedCapacity
          ? formatBidiTemplate(he.forms.shelter.invalidCustomCapacity, {
              max: customDerivedCapacity
            })
          : undefined
  const areaError =
    !isCustomPolygon && values.capacitySource === 'area'
      ? !isPositiveFinite(areaNum)
        ? he.forms.shelter.invalidArea
        : type !== undefined && capacityFromArea(areaNum, type.m2PerPerson) <= 0
          ? he.forms.shelter.invalidCapacity
          : undefined
      : undefined
  const capacityError =
    !isCustomPolygon && values.capacitySource === 'people' && !isPositiveInteger(capacityNum)
      ? he.forms.shelter.invalidCapacity
      : undefined
  const alertError =
    values.alertSource === 'manual' && !isPositiveFinite(alertNum)
      ? he.forms.shelter.invalidAlert
      : undefined
  const radiusError =
    values.radiusOverride && !isPositiveFinite(overrideNum)
      ? he.forms.shelter.invalidRadius
      : undefined
  const constructionDateError = validateOptionalIsoDate(values.constructionDate)
    ? undefined
    : he.forms.shelter.invalidDate
  const lastInspectionDateError = validateOptionalIsoDate(values.lastInspectionDate)
    ? undefined
    : he.forms.shelter.invalidDate
  const positionXError = positionX === null ? he.forms.shelter.invalidPosition : undefined
  const positionYError = positionY === null ? he.forms.shelter.invalidPosition : undefined
  const rotationError =
    rotation === null || rotation < 0 || rotation > 360
      ? he.forms.shelter.invalidRotation
      : undefined

  const radiusResult =
    effectiveAlertValid > 0 && radiusError === undefined
      ? resolveRadius({
          alertSeconds: effectiveAlertValid,
          alertSource: values.alertSource,
          manualOverrideMeters:
            values.radiusOverride && isPositiveFinite(overrideNum) ? overrideNum : undefined,
          settings: {
            walkSpeedMps: project.settings.walkSpeedMps,
            safetyFactor: project.settings.safetyFactor
          }
        })
      : null

  const valid =
    typeError === undefined &&
    widthError === undefined &&
    heightError === undefined &&
    customCapacityError === undefined &&
    areaError === undefined &&
    capacityError === undefined &&
    alertError === undefined &&
    radiusError === undefined &&
    constructionDateError === undefined &&
    lastInspectionDateError === undefined &&
    positionXError === undefined &&
    positionYError === undefined &&
    rotationError === undefined

  const derivedCapacity =
    type !== undefined && isPositiveFinite(areaNum)
      ? capacityFromArea(areaNum, type.m2PerPerson)
      : 0
  const derivedArea =
    type !== undefined && isPositiveInteger(capacityNum)
      ? areaFromCapacity(capacityNum, type.m2PerPerson)
      : 0

  const handleSourceChange = (source: CapacitySource): void => {
    if (source === values.capacitySource) return
    if (source === 'people') {
      update({
        capacitySource: 'people',
        capacityPeople:
          type !== undefined && isPositiveFinite(areaNum)
            ? String(capacityFromArea(areaNum, type.m2PerPerson))
            : values.capacityPeople
      })
    } else {
      update({
        capacitySource: 'area',
        areaM2:
          type !== undefined && isPositiveInteger(capacityNum)
            ? String(areaFromCapacity(capacityNum, type.m2PerPerson))
            : values.areaM2
      })
    }
  }

  const updateCustomSize = (
    patch: Partial<Pick<ShelterFormValues, 'widthM' | 'heightM'>>
  ): void => {
    setValues((current) => {
      const next = { ...current, ...patch }
      const nextWidth = parseFiniteNumber(next.widthM)
      const nextHeight = parseFiniteNumber(next.heightM)
      const currentCapacity = parseFiniteNumber(next.capacityPeople)
      if (
        !isPositiveFinite(nextWidth) ||
        !isPositiveFinite(nextHeight) ||
        customType === undefined ||
        currentCapacity === null
      ) {
        return next
      }
      const geometry = resizeCustomPolygonGeometry(customBasePoints, nextWidth, nextHeight)
      const derived = capacityFromArea(geometry.areaM2, customType.m2PerPerson)
      if (derived >= 1) {
        const preserved = preservedCapacityOnResize(currentCapacity, derived)
        if (preserved >= 1) {
          next.capacityPeople = String(preserved)
        }
      }
      return next
    })
  }

  const effectiveType = isCustomPolygon ? customType : type
  const handleSave = (): void => {
    if (
      !valid ||
      effectiveType === undefined ||
      positionX === null ||
      positionY === null ||
      rotation === null
    ) {
      return
    }
    if (!isPositiveFinite(effectiveAlertSeconds)) return

    const computation = resolveRadius({
      alertSeconds: effectiveAlertSeconds,
      alertSource: values.alertSource,
      manualOverrideMeters:
        values.radiusOverride && isPositiveFinite(overrideNum) ? overrideNum : undefined,
      settings: {
        walkSpeedMps: project.settings.walkSpeedMps,
        safetyFactor: project.settings.safetyFactor
      }
    })

    const now = new Date().toISOString()
    const normalizedRotation = ((rotation % 360) + 360) % 360

    if (isCustomPolygon) {
      if (customGeometry === null || customType === undefined || !isPositiveInteger(capacityNum)) {
        return
      }
      const customUpdated: Shelter = {
        ...shelter,
        typeId: customType.id,
        capacitySource: 'area',
        areaM2: customGeometry.areaM2,
        capacityPeople: capacityNum,
        customFootprint: { kind: 'polygon', points: customGeometry.points },
        alertSeconds: effectiveAlertSeconds,
        alertSource: values.alertSource,
        radiusMeters: computation.effectiveRadiusMeters,
        radiusIsOverride: values.radiusOverride && !computation.clamped,
        rotationDeg: normalizedRotation === 0 ? undefined : normalizedRotation,
        constructionDate: values.constructionDate.trim() || undefined,
        lastInspectionDate: values.lastInspectionDate.trim() || undefined,
        label: values.label.trim() || undefined,
        notes: values.notes.trim() || undefined,
        position: { x: positionX, y: positionY },
        updatedAt: now
      }
      useProjectStore.getState().replaceProject((current) => {
        if (!current.shelters.some((candidate) => candidate.id === shelter.id)) return current
        return {
          ...current,
          shelters: current.shelters.map((candidate) =>
            candidate.id === shelter.id ? customUpdated : candidate
          )
        }
      })
      onClose()
      return
    }

    const areaM2 = values.capacitySource === 'area' ? (areaNum as number) : undefined
    const capacityPeople =
      values.capacitySource === 'area'
        ? capacityFromArea(areaNum as number, effectiveType.m2PerPerson)
        : (capacityNum as number)
    const updated: Shelter = {
      ...shelter,
      typeId: effectiveType.id,
      capacitySource: values.capacitySource,
      areaM2,
      capacityPeople,
      alertSeconds: effectiveAlertSeconds,
      alertSource: values.alertSource,
      radiusMeters: computation.effectiveRadiusMeters,
      radiusIsOverride: values.radiusOverride && !computation.clamped,
      rotationDeg: normalizedRotation === 0 ? undefined : normalizedRotation,
      constructionDate: values.constructionDate.trim() || undefined,
      lastInspectionDate: values.lastInspectionDate.trim() || undefined,
      label: values.label.trim() || undefined,
      notes: values.notes.trim() || undefined,
      position: { x: positionX, y: positionY },
      updatedAt: now
    }

    useProjectStore.getState().replaceProject((current) => {
      if (!current.shelters.some((candidate) => candidate.id === shelter.id)) return current
      return {
        ...current,
        shelters: current.shelters.map((candidate) =>
          candidate.id === shelter.id ? updated : candidate
        )
      }
    })
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} dir="rtl" fullWidth maxWidth="md">
      <DialogTitle>{he.forms.shelter.title}</DialogTitle>
      <DialogContent>
        <div className="form-grid">
          <TextField
            label={he.forms.shelter.label}
            value={values.label}
            onChange={(event) => update({ label: event.target.value })}
            size="small"
            fullWidth
          />
          {isCustomPolygon ? (
            <div className="form-section">
              <span className="form-section-title">{he.forms.shelter.dimensions}</span>
              <TextField
                label={he.forms.shelter.widthM}
                type="number"
                value={values.widthM}
                onChange={(event) => updateCustomSize({ widthM: event.target.value })}
                error={widthError !== undefined}
                helperText={widthError}
                size="small"
                fullWidth
              />
              <TextField
                label={he.forms.shelter.heightM}
                type="number"
                value={values.heightM}
                onChange={(event) => updateCustomSize({ heightM: event.target.value })}
                error={heightError !== undefined}
                helperText={heightError}
                size="small"
                fullWidth
              />
              <TextField
                label={he.forms.shelter.capacityPeople}
                type="number"
                value={values.capacityPeople}
                onChange={(event) => update({ capacityPeople: event.target.value })}
                error={customCapacityError !== undefined}
                helperText={customCapacityError}
                size="small"
                fullWidth
              />
              <p className="form-hint">
                {`${he.forms.shelter.derivedArea}: `}
                <Bdi>{formatDecimal(customAreaM2, 3)}</Bdi>
              </p>
              <p className="form-hint">
                {`${he.forms.shelter.derivedCapacity}: `}
                <Bdi>{customDerivedCapacity}</Bdi>
              </p>
            </div>
          ) : (
            <>
              <TextField
                select
                label={he.forms.shelter.type}
                value={values.typeId}
                onChange={(event) => update({ typeId: event.target.value })}
                error={typeError !== undefined}
                helperText={typeError}
                size="small"
                fullWidth
              >
                {project.shelterTypes.map((candidate) => (
                  <MenuItem key={candidate.id} value={candidate.id}>
                    {candidate.name}
                  </MenuItem>
                ))}
              </TextField>

              <div className="form-section">
                <span className="form-section-title">{he.forms.shelter.capacitySource}</span>
                <RadioGroup
                  row
                  value={values.capacitySource}
                  onChange={(event) => handleSourceChange(event.target.value as CapacitySource)}
                >
                  <FormControlLabel
                    value="area"
                    control={<Radio size="small" />}
                    label={he.forms.shelter.sourceArea}
                  />
                  <FormControlLabel
                    value="people"
                    control={<Radio size="small" />}
                    label={he.forms.shelter.sourcePeople}
                  />
                </RadioGroup>
                {values.capacitySource === 'area' ? (
                  <>
                    <TextField
                      label={he.forms.shelter.areaM2}
                      type="number"
                      value={values.areaM2}
                      onChange={(event) => update({ areaM2: event.target.value })}
                      error={areaError !== undefined}
                      helperText={areaError}
                      size="small"
                      fullWidth
                    />
                    <p className="form-hint">
                      {`${he.forms.shelter.derivedCapacity}: `}
                      <Bdi>{derivedCapacity}</Bdi>
                    </p>
                  </>
                ) : (
                  <>
                    <TextField
                      label={he.forms.shelter.capacityPeople}
                      type="number"
                      value={values.capacityPeople}
                      onChange={(event) => update({ capacityPeople: event.target.value })}
                      error={capacityError !== undefined}
                      helperText={capacityError}
                      size="small"
                      fullWidth
                    />
                    <p className="form-hint">
                      {`${he.forms.shelter.derivedArea}: `}
                      <Bdi>{formatDecimal(derivedArea, 3)}</Bdi>
                    </p>
                  </>
                )}
              </div>
            </>
          )}

          <div className="form-section">
            <span className="form-section-title">{he.forms.shelter.alertSource}</span>
            <RadioGroup
              row
              value={values.alertSource}
              onChange={(event) =>
                update({ alertSource: event.target.value as 'mapDefault' | 'manual' })
              }
            >
              <FormControlLabel
                value="mapDefault"
                control={<Radio size="small" />}
                label={he.forms.shelter.alertMapDefault}
              />
              <FormControlLabel
                value="manual"
                control={<Radio size="small" />}
                label={he.forms.shelter.alertManual}
              />
            </RadioGroup>
            {values.alertSource === 'mapDefault' ? (
              <p className="form-hint">
                {`${he.forms.shelter.alertInherited}: `}
                <Bdi>{formatDecimal(rootAlertSeconds, 3)}</Bdi> {he.units.seconds}
              </p>
            ) : (
              <TextField
                label={he.forms.shelter.alertSeconds}
                type="number"
                value={values.alertSeconds}
                onChange={(event) => update({ alertSeconds: event.target.value })}
                error={alertError !== undefined}
                helperText={alertError}
                size="small"
                fullWidth
              />
            )}
          </div>

          <div className="form-section">
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={values.radiusOverride}
                  onChange={(event) => update({ radiusOverride: event.target.checked })}
                />
              }
              label={he.forms.shelter.radiusOverride}
            />
            {values.radiusOverride ? (
              <TextField
                label={he.forms.shelter.radiusOverrideMeters}
                type="number"
                value={values.radiusOverrideMeters}
                onChange={(event) => update({ radiusOverrideMeters: event.target.value })}
                error={radiusError !== undefined}
                helperText={radiusError}
                size="small"
                fullWidth
              />
            ) : null}
            <p className="form-hint">
              <BidiTemplate
                template={he.forms.shelter.radiusEffective}
                values={{
                  radius: formatDecimal(radiusResult?.effectiveRadiusMeters ?? defaultRadius, 3)
                }}
              />
            </p>
            {radiusResult?.clamped === true ? (
              <Alert severity="warning" className="form-alert">
                {he.forms.shelter.radiusClamped}
              </Alert>
            ) : null}
          </div>

          <TextField
            label={he.forms.shelter.constructionDate}
            type="date"
            value={values.constructionDate}
            onChange={(event) => update({ constructionDate: event.target.value })}
            error={constructionDateError !== undefined}
            helperText={constructionDateError}
            size="small"
            fullWidth
          />
          <TextField
            label={he.forms.shelter.lastInspectionDate}
            type="date"
            value={values.lastInspectionDate}
            onChange={(event) => update({ lastInspectionDate: event.target.value })}
            error={lastInspectionDateError !== undefined}
            helperText={lastInspectionDateError}
            size="small"
            fullWidth
          />
          <TextField
            label={he.forms.shelter.positionX}
            type="number"
            value={values.positionX}
            onChange={(event) => update({ positionX: event.target.value })}
            error={positionXError !== undefined}
            helperText={positionXError}
            size="small"
            fullWidth
          />
          <TextField
            label={he.forms.shelter.positionY}
            type="number"
            value={values.positionY}
            onChange={(event) => update({ positionY: event.target.value })}
            error={positionYError !== undefined}
            helperText={positionYError}
            size="small"
            fullWidth
          />
          <TextField
            label={he.forms.shelter.rotationDeg}
            type="number"
            value={values.rotationDeg}
            onChange={(event) => update({ rotationDeg: event.target.value })}
            error={rotationError !== undefined}
            helperText={rotationError}
            size="small"
            fullWidth
          />
          <TextField
            label={he.forms.shelter.notes}
            value={values.notes}
            onChange={(event) => update({ notes: event.target.value })}
            multiline
            minRows={2}
            size="small"
            fullWidth
            className="form-full-row"
          />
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
