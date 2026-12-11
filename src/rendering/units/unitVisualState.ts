import { type Group, type Mesh, type MeshBasicMaterial, type PlaneGeometry, type RingGeometry } from 'three'
import { type ResourceScope } from '../resources/resourceManager'
import { type UnitSpriteState } from './createUnitSprite'

// Owned by UnitRenderer, keyed by the existing simulation unit ID.
export type UnitVisualState = {
  mesh: Group
  model: Group
  bar: Mesh<PlaneGeometry, MeshBasicMaterial>
  effect?: Mesh<RingGeometry, MeshBasicMaterial>
  resources: ResourceScope
  spriteAnimation?: UnitSpriteState
}
