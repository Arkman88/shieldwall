import { type HeightMap } from './terrain/heightMap'

export type WorldConfiguration = {
  heightMap?: HeightMap
  hexSize: number
  arena: { x: number; z: number }
}
