import { type WorldConfiguration } from '../worldConfiguration'

export type Hex = { q: number; r: number }

export const key = ({ q, r }: Hex): string => `${q},${r}`

export const axialToWorld = ({ q, r }: Hex, { hexSize }: WorldConfiguration): { x: number; z: number } => ({
  x: hexSize * Math.sqrt(3) * (q + r / 2),
  z: hexSize * 1.5 * r
})

export const worldToAxial = (x: number, z: number, { hexSize }: WorldConfiguration): Hex => {
  const q = (Math.sqrt(3) / 3 * x - z / 3) / hexSize
  const r = (2 / 3 * z) / hexSize
  const cx = q, cz = r, cy = -cx - cz
  let rx = Math.round(cx), ry = Math.round(cy), rz = Math.round(cz)
  const xDiff = Math.abs(rx - cx), yDiff = Math.abs(ry - cy), zDiff = Math.abs(rz - cz)

  if (xDiff > yDiff && xDiff > zDiff) {
    rx = -ry - rz
  } else if (yDiff > zDiff) {
    ry = -rx - rz
  } else {
    rz = -rx - ry
  }
  return { q: rx, r: rz }
}

export const hexDistance = ({ q, r }: Hex, b: Hex): number => {
  return (Math.abs(q - b.q) + Math.abs(q + r - b.q - b.r) + Math.abs(r - b.r)) / 2
}

export const inBounds = (h: Hex, config: WorldConfiguration): boolean => {
  const p = axialToWorld(h, config)
  const { arena } = config

  return Math.abs(p.x) < arena.x - 1 && Math.abs(p.z) < arena.z - 1
}
