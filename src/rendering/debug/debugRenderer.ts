import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Line, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, RingGeometry, Vector3, type Scene } from 'three'
import { axialToWorld } from '../../simulation/world/hex/hex'
import { formationSlot } from '../../simulation/formation/formationSlot'
import { type ResourceManager } from '../resources/resourceManager'
import { type SimulationRenderView } from '../core/simulationRenderView'
import { getTerrainHeight } from '../../simulation/world/terrain/getTerrainHeight'
import { type HeightMap } from '../../simulation/world/terrain/heightMap'

type DebugRendererInput = { scene: Scene; resources: ResourceManager }

export const createDebugRenderer = ({ scene, resources }: DebugRendererInput) => {
  const root = new Group()
  const shared = resources.createScope()
  const routeMaterial = shared.own(new LineBasicMaterial({ color: 0x6bd6e5 }))
  const hexMaterial = shared.own(new LineBasicMaterial({ color: 0x64806f, transparent: true, opacity: .3 }))
  const targetMaterial = shared.own(new LineBasicMaterial({ color: 0xe56565 }))
  const ringMaterial = shared.own(new MeshBasicMaterial({ color: 0xe7bd68, side: DoubleSide }))
  const ringGeometry = shared.own(new RingGeometry(.16, .22, 16))
  let frameResources = resources.createScope()
  const clear = (): void => {
    root.clear()
    frameResources.dispose()
    frameResources = resources.createScope()
  }
  const marker = (x: number, z: number, heightMap?: HeightMap): void => {
    const mesh = new Mesh(ringGeometry, ringMaterial)

    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(x, getTerrainHeight(heightMap, x, z) + .08, z)
    root.add(mesh)
  }

  scene.add(root)
  return { clear, draw: ({ units, unitById, battleGroups, config }: SimulationRenderView, selectedId: number | null) => {
    const selected = selectedId === null ? undefined : unitById.get(selectedId)

    clear()
    for (const unit of units) {
      if (unit.alive) {
        const group = battleGroups.find(candidate => candidate.id === unit.groupId)

        if (group !== undefined) {
          const slot = formationSlot(group, unit)

          marker(slot.x, slot.z, config.heightMap)
        }
      }
    }
    if (selected !== undefined && selected.alive) {
      const points = [new Vector3(selected.x, getTerrainHeight(config.heightMap, selected.x, selected.z) + .12, selected.z)]
      const vertices: number[] = []
      const target = selected.targetId === null ? undefined : unitById.get(selected.targetId)

      for (let i = selected.routeIndex; i < selected.route.length; i++) {
        const point = axialToWorld(selected.route[i]!, config)

        points.push(new Vector3(point.x, getTerrainHeight(config.heightMap, point.x, point.z) + .12, point.z))
      }
      if (points.length > 1) {
        const approach = points[points.length - 1]!

        root.add(new Line(frameResources.own(new BufferGeometry().setFromPoints(points)), routeMaterial))
        marker(approach.x, approach.z, config.heightMap)
      }
      if (target !== undefined && target.alive) {
        root.add(new Line(frameResources.own(new BufferGeometry().setFromPoints([new Vector3(selected.x, getTerrainHeight(config.heightMap, selected.x, selected.z) + .15, selected.z), new Vector3(target.x, getTerrainHeight(config.heightMap, target.x, target.z) + .15, target.z)])), targetMaterial))
        marker(target.x, target.z, config.heightMap)
      }
      for (const key of selected.visibleHexes) {
        const [q, r] = key.split(',').map(Number)
        const point = axialToWorld({ q: q!, r: r! }, config)

        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3
          const b = (i + 1) * Math.PI / 3

          const ax = point.x + config.hexSize * Math.cos(a)
          const az = point.z + config.hexSize * Math.sin(a)
          const bx = point.x + config.hexSize * Math.cos(b)
          const bz = point.z + config.hexSize * Math.sin(b)

          vertices.push(ax, getTerrainHeight(config.heightMap, ax, az) + .035, az, bx, getTerrainHeight(config.heightMap, bx, bz) + .035, bz)
        }
      }
      root.add(new LineSegments(frameResources.own(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3))), hexMaterial))
    }
  }, dispose: () => {
    root.removeFromParent()
    root.clear()
    frameResources.dispose()
    shared.dispose()
  } }
}
