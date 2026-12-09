import { BoxGeometry, GridHelper, Mesh, MeshStandardMaterial, PlaneGeometry, type Scene } from 'three'

// Prototype environment dimensions are visual, independent of simulation bounds.
export const createBattlefield = (scene: Scene): void => {
  const ground = new Mesh(new PlaneGeometry(62, 38), new MeshStandardMaterial({ color: 0x46523e, roughness: 1 }))
  const grid = new GridHelper(62, 31, 0x8a8c6d, 0x68715a)
  const wallMaterial = new MeshStandardMaterial({ color: 0x5b4a34 })
  const walls: [number, number, number, number][] = [[0, -19.2, 63, .55], [0, 19.2, 63, .55], [-31.2, 0, .55, 38], [31.2, 0, .55, 38]]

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
