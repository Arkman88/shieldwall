import { Mesh } from 'three'
import { type UnitVisualState } from './unitVisualState'

// Unit meshes exclusively own their geometries and materials.
export const disposeUnitVisual = ({ mesh }: UnitVisualState): void => {
  mesh.removeFromParent()
  mesh.traverse(object => {
    if (object instanceof Mesh) {
      const { geometry, material } = object
      const materials = Array.isArray(material) ? material : [material]

      geometry.dispose()
      for (const item of materials) {
        item.dispose()
      }
    }
  })
}
