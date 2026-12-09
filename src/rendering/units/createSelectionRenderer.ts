import { DoubleSide, Mesh, MeshBasicMaterial, RingGeometry, type Scene } from 'three'
import { type ResourceManager } from '../resources/resourceManager'
import { type SimulationRenderView } from '../core/simulationRenderView'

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
    update: ({ unitById }: SimulationRenderView, selectedId: number | null): void => {
      const selected = selectedId === null ? undefined : unitById.get(selectedId)

      marker.visible = selected?.alive === true
      marker.userData.selectedUnitId = marker.visible ? selectedId : null
      if (selected?.alive) {
        marker.position.set(selected.x, .06, selected.z)
      }
    },
    dispose: (): void => {
      marker.removeFromParent()
      scope.dispose()
    }
  }
}
