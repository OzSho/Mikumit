import { TILE_SIZE_PX } from '../../../shared/map/wmts/tileMath'

export interface WmtsPreviewProps {
  src: string | null
  attempt: number
  alt: string
  placeholder: string
  onLoad: (width: number, height: number) => void
  onError: () => void
}

export function WmtsPreview({
  src,
  attempt,
  alt,
  placeholder,
  onLoad,
  onError
}: WmtsPreviewProps): React.JSX.Element {
  return (
    <div className="wmts-preview-pane" dir="ltr">
      {src === null ? (
        <div className="wmts-preview-empty">{placeholder}</div>
      ) : (
        <img
          key={attempt}
          className="wmts-preview-tile"
          src={src}
          width={TILE_SIZE_PX}
          height={TILE_SIZE_PX}
          alt={alt}
          draggable={false}
          onLoad={(event) =>
            onLoad(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)
          }
          onError={onError}
        />
      )}
    </div>
  )
}
