import { BufferGeometry, Float32BufferAttribute } from 'three'
import { type HeightMap } from '../../simulation/world/terrain/heightMap'
import { terrainConfig } from '../../simulation/world/terrain/terrainConfig'

export const createTerrainGeometry = ({ columns, rows, originX, originZ, spacingX, spacingZ, heights, textureOffsetX = 0, textureWidth = (columns - 1) * spacingX }: HeightMap): BufferGeometry => {
  const geometry = new BufferGeometry()
  const positions = new Float32Array(columns * rows * 3)
  const colors = new Float32Array(columns * rows * 3)
  const uv = new Float32Array(columns * rows * 2)
  const indices: number[] = []

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column
      const height = heights[index]!
      const tone = Math.max(0, Math.min(1, .45 + height / terrainConfig.colorHeightRangeMeters * .45))

      positions[index * 3] = originX + column * spacingX
      positions[index * 3 + 1] = height
      positions[index * 3 + 2] = originZ + row * spacingZ
      colors[index * 3] = .16 + tone * .23
      colors[index * 3 + 1] = .2 + tone * .18
      colors[index * 3 + 2] = .18 + tone * .17
      uv[index * 2] = (textureOffsetX + column * spacingX) / textureWidth
      uv[index * 2 + 1] = 1 - row / (rows - 1)
      if (row < rows - 1 && column < columns - 1) {
        indices.push(index, index + columns, index + 1, index + 1, index + columns, index + columns + 1)
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}
