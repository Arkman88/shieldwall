import { BoxGeometry, GridHelper, Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Scene } from 'three'
import { type HeightMap } from '../../simulation/world/terrain/heightMap'
import { createTerrainGeometry } from './createTerrainGeometry'
import { createTerrainGrid } from './createTerrainGrid'

// Legacy visuals retain their dimensions; campaign visuals include the actual deployment arena.
export const createBattlefield = (scene: Scene, arena?: { x: number; z: number }, heightMap?: HeightMap): Group => {
  const root = new Group()
  const width = heightMap === undefined ? arena === undefined ? 62 : (arena.x + 2) * 2 : (heightMap.columns - 1) * heightMap.spacingX
  const depth = heightMap === undefined ? arena === undefined ? 38 : (arena.z + 2) * 2 : (heightMap.rows - 1) * heightMap.spacingZ
  const centerX = heightMap === undefined ? 0 : heightMap.originX + width / 2
  const centerZ = heightMap === undefined ? 0 : heightMap.originZ + depth / 2
  const ground = new Mesh(heightMap === undefined ? new PlaneGeometry(width, depth) : createTerrainGeometry(heightMap), new MeshStandardMaterial({ color: heightMap === undefined ? 0x353e46 : 0xffffff, vertexColors: heightMap !== undefined, roughness: 1 }))
  const grid = heightMap === undefined ? new GridHelper(Math.max(width, depth), Math.ceil(Math.max(width, depth) / 2), 0x61808d, 0x465965) : createTerrainGrid(heightMap)
  const wallMaterial = new MeshStandardMaterial({ color: 0x46515b })
  const walls: [number, number, number, number][] = [[0, -depth / 2 - .2, width + 1, .55], [0, depth / 2 + .2, width + 1, .55], [-width / 2 - .2, 0, .55, depth], [width / 2 + .2, 0, .55, depth]]

  ground.name = 'battlefield-ground'
  ground.rotation.x = heightMap === undefined ? -Math.PI / 2 : 0
  ground.receiveShadow = true
  root.add(ground)
  grid.position.y = heightMap === undefined ? .015 : 0
  root.add(grid)
  for (const [x, z, width, depth] of walls) {
    const wall = new Mesh(new BoxGeometry(width, .65, depth), wallMaterial)

    wall.position.set(x + centerX, .32, z + centerZ)
    root.add(wall)
  }
  scene.add(root)
  return root
}
