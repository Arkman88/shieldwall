import { BoxGeometry, BufferGeometry, EdgesGeometry, Group, Line, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, RingGeometry, DoubleSide, Vector3, type Scene } from 'three'
import { type ResourceManager } from '../resources/resourceManager'
import { type SimulationRenderView } from '../core/simulationRenderView'
import { getTerrainHeight } from '../../simulation/world/terrain/getTerrainHeight'

type GroupRendererInput = { scene: Scene; resources: ResourceManager }

export const createGroupRenderer = ({ scene, resources }: GroupRendererInput) => {
  const root = new Group()
  const scope = resources.createScope()
  const box = new BoxGeometry(1, 1, 1)
  const edges = scope.own(new EdgesGeometry(box))
  const material = scope.own(new LineBasicMaterial({ color: 0xe7bd68 }))
  const ring = scope.own(new RingGeometry(.32, .4, 24))
  const ringMaterial = scope.own(new MeshBasicMaterial({ color: 0xe7bd68, side: DoubleSide }))
  const direction = scope.own(new BufferGeometry().setFromPoints([new Vector3(), new Vector3(0, 0, 1)]))
  const instances = new Map<number, { bounds: LineSegments; anchor: Mesh; heading: Line }>()

  box.dispose()
  scene.add(root)
  root.visible = false
  return { update: ({ battleGroups, config: { heightMap } }: SimulationRenderView) => {
    for (const [id, visual] of instances) {
      if (battleGroups.some(group => group.id === id) === false) {
        root.remove(visual.bounds, visual.anchor, visual.heading)
        instances.delete(id)
      }
    }
    for (const group of battleGroups) {
      let visual = instances.get(group.id)

      if (visual === undefined) {
        visual = { bounds: new LineSegments(edges, material), anchor: new Mesh(ring, ringMaterial), heading: new Line(direction, material) }
        instances.set(group.id, visual)
        root.add(visual.bounds, visual.anchor, visual.heading)
      }
      visual.bounds.position.set(group.pos.x, getTerrainHeight(heightMap, group.pos.x, group.pos.z) + .5, group.pos.z)
      visual.bounds.scale.set(Math.max(.01, group.size.x), .8, Math.max(.01, group.size.z))
      visual.anchor.rotation.x = -Math.PI / 2
      visual.anchor.position.set(group.anchor.x, getTerrainHeight(heightMap, group.anchor.x, group.anchor.z) + .08, group.anchor.z)
      visual.heading.position.set(group.pos.x, getTerrainHeight(heightMap, group.pos.x, group.pos.z) + .1, group.pos.z)
      visual.heading.scale.set(1, 1, Math.max(.5, Math.hypot(group.anchor.x - group.pos.x, group.anchor.z - group.pos.z)))
      visual.heading.rotation.y = Math.atan2(group.anchor.x - group.pos.x, group.anchor.z - group.pos.z)
    }
  }, setVisible: (enabled: boolean) => { root.visible = enabled }, clear: () => {
    root.clear()
    instances.clear()
  }, dispose: () => {
    root.removeFromParent()
    instances.clear()
    scope.dispose()
  } }
}
