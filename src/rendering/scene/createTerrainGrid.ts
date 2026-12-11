import { BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments } from 'three'
import { type HeightMap } from '../../simulation/world/terrain/heightMap'

export const createTerrainGrid = ({ columns, rows, originX, originZ, spacingX, spacingZ, heights }: HeightMap): LineSegments => {
  const geometry = new BufferGeometry()
  const positions = new Float32Array(columns * rows * 3)
  const indices: number[] = []

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column

      positions[index * 3] = originX + column * spacingX
      positions[index * 3 + 1] = heights[index]! + .035
      positions[index * 3 + 2] = originZ + row * spacingZ
      if (column < columns - 1) {
        indices.push(index, index + 1)
      }
      if (row < rows - 1) {
        indices.push(index, index + columns)
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  return new LineSegments(geometry, new LineBasicMaterial({ color: 0xb8d5db, transparent: true, opacity: .65, depthWrite: false }))
}
