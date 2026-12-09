import { type UnitVisualState } from './unitVisualState'

export const disposeUnitVisual = ({ mesh, resources }: UnitVisualState): void => {
  mesh.removeFromParent()
  resources.dispose()
}
