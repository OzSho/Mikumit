import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import { he } from '../i18n/he'
import { useMapStore, type LayerVisibility } from '../stores/mapStore'

const LAYER_ORDER: Array<keyof LayerVisibility> = [
  'shelters',
  'groups',
  'radiusCircles',
  'coverageZones',
  'coverageHeat'
]

export function LayerToggles(): React.JSX.Element {
  const layerVisibility = useMapStore((state) => state.layerVisibility)
  const setLayerVisibility = useMapStore((state) => state.setLayerVisibility)

  return (
    <section className="sidebar-section layer-toggles" aria-label={he.layers.title}>
      <h2 className="sidebar-title">{he.layers.title}</h2>
      {LAYER_ORDER.map((layer) => (
        <FormControlLabel
          key={layer}
          className="layer-toggle"
          control={
            <Switch
              size="small"
              checked={layerVisibility[layer]}
              onChange={(event) => setLayerVisibility(layer, event.target.checked)}
            />
          }
          label={he.layers[layer]}
        />
      ))}
    </section>
  )
}
