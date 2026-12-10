import { BoxGeometry, GridHelper, Mesh, MeshStandardMaterial, PlaneGeometry, type Scene } from 'three'

// Legacy visuals retain their dimensions; campaign visuals include the actual deployment arena.
export const createBattlefield = (scene: Scene, arena?: { x: number; z: number }): void => {
  const width = arena === undefined ? 62 : (arena.x + 2) * 2
  const depth = arena === undefined ? 38 : (arena.z + 2) * 2
  const ground = new Mesh(new PlaneGeometry(width, depth), new MeshStandardMaterial({ color: 0x46523e, roughness: 1 }))
  const grid = new GridHelper(Math.max(width, depth), Math.ceil(Math.max(width, depth) / 2), 0x8a8c6d, 0x68715a)
  const wallMaterial = new MeshStandardMaterial({ color: 0x5b4a34 })
  const walls: [number, number, number, number][] = [[0, -depth / 2 - .2, width + 1, .55], [0, depth / 2 + .2, width + 1, .55], [-width / 2 - .2, 0, .55, depth], [width / 2 + .2, 0, .55, depth]]

  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  grid.position.y = .015
  scene.add(grid)
  for (const [x, z, width, depth] of walls) {
    const wall = new Mesh(new BoxGeometry(width, .65, depth), wallMaterial)

    wall.position.set(x, .32, z)
    scene.add(wall)
  }
}
