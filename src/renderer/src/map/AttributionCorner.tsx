import { OSM_ATTRIBUTION_TEXT, OSM_COPYRIGHT_URL } from '../../../shared/attribution'

/**
 * Persistent ODbL "Produced Work" attribution for vector map content.
 * English by OpenStreetMap convention; must stay visible whenever vector
 * map content is on screen, in both edit and use modes.
 */
export function AttributionCorner(): React.JSX.Element {
  return (
    <a
      className="vector-attribution"
      dir="ltr"
      href={OSM_COPYRIGHT_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      {OSM_ATTRIBUTION_TEXT}
    </a>
  )
}
