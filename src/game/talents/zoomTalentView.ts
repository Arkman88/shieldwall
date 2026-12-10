type TalentView = { x: number; y: number; zoom: number }
type ZoomTalentViewInput = { view: TalentView; anchor: { x: number; y: number }; delta: number }

export const zoomTalentView = ({ view: { x, y, zoom }, anchor, delta }: ZoomTalentViewInput): TalentView => {
  const nextZoom = Math.max(.07, Math.min(2, zoom * Math.exp(-delta * .001)))
  const ratio = nextZoom / zoom

  return { x: anchor.x + (x - anchor.x) * ratio, y: anchor.y + (y - anchor.y) * ratio, zoom: nextZoom }
}
