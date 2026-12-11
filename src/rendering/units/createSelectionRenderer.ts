import { DoubleSide, Mesh, MeshBasicMaterial, RingGeometry, type Scene } from 'three'
import { type ResourceManager } from '../resources/resourceManager'
import { type SimulationRenderView } from '../core/simulationRenderView'
import { getTerrainHeight } from '../../simulation/world/terrain/getTerrainHeight'

type SelectionRendererInput = { scene: Scene; resources: ResourceManager }

export const createSelectionRenderer = ({ scene, resources }: SelectionRendererInput) => {
  const scope = resources.createScope()
  const geometry = scope.own(new RingGeometry(.65, .74, 32))
  const material = scope.own(new MeshBasicMaterial({ color: 0xe7bd68, side: DoubleSide }))
  const marker = new Mesh(geometry, material)

  marker.rotation.x = -Math.PI / 2
  marker.visible = false
  scene.add(marker)
  return {
    update: ({ unitById, config: { heightMap } }: SimulationRenderView, selectedId: number | null): void => {
      const selected = selectedId === null ? undefined : unitById.get(selectedId)

      marker.visible = selected?.alive === true
      marker.userData.selectedUnitId = marker.visible ? selectedId : null
      if (selected?.alive) {
        const height = getTerrainHeight(heightMap, selected.x, selected.z)
        const vertices = geometry.getAttribute('position')

        marker.position.set(selected.x, height + .06, selected.z)
        for (let index = 0; index < vertices.count; index++) {
          vertices.setZ(index, getTerrainHeight(heightMap, selected.x + vertices.getX(index), selected.z - vertices.getY(index)) - height)
        }
        vertices.needsUpdate = true
        geometry.computeBoundingSphere()
      }
    },
    dispose: (): void => {
      marker.removeFromParent()
      scope.dispose()
    }
  }
}
