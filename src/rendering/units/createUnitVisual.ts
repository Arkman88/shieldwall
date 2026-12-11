import { BoxGeometry, RingGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Scene } from 'three'
import { type ObservedUnit } from '../../simulation/observation/simulationView'
import { type ResourceScope } from '../resources/resourceManager'
import { type UnitVisualDefinition } from './unitVisualDefinition'
import { type UnitVisualState } from './unitVisualState'
import { createUnitSprite } from './createUnitSprite'

type CreateUnitVisualInput = {
  unit: ObservedUnit
  visualDefinition: UnitVisualDefinition
  scene: Scene
  resources: ResourceScope
}

export const createUnitVisual = ({ unit, visualDefinition: { radius, color, scale = 1, heightOffset = 0, sprite }, scene, resources }: CreateUnitVisualInput): UnitVisualState => {
  const { side, id, damageFlash } = unit
  const mesh = new Group()
  const modelGroup = new Group()
  const team = side === 'blue' ? 0x4f99d0 : 0xc45c54
  const bg = new Mesh(resources.share('hp-background', () => new PlaneGeometry(.82, .065)), resources.share('hp-background-material', () => new MeshBasicMaterial({ color: 0x211d19, side: DoubleSide })))
  const bar = new Mesh(resources.share('hp-bar', () => new PlaneGeometry(.82, .05)), resources.own(new MeshBasicMaterial({ color: 0x7dc77a, side: DoubleSide })))

  const effect = damageFlash === undefined ? undefined : new Mesh(resources.share(`combat-ring:${radius}`, () => new RingGeometry(radius + .05, radius + .2, 16)), resources.own(new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide, depthWrite: false })))

  const spriteAnimation = sprite !== undefined ? createUnitSprite({ resources, model: modelGroup, unit, spriteDefinition: sprite }) : undefined

  mesh.userData.unitId = id
  modelGroup.scale.setScalar(scale)
  modelGroup.position.y = heightOffset
  if (spriteAnimation === undefined) {
    const body = new Mesh(resources.share(`machine-marker-hull:${radius}`, () => new BoxGeometry(radius * 1.7, .65, radius * 1.8)), resources.share(`machine-marker-material:${color}`, () => new MeshStandardMaterial({ color, roughness: .8 })))
    const indicator = new Mesh(resources.share(`machine-marker-indicator:${radius}`, () => new BoxGeometry(radius * 1.4, .07, .05)), resources.share(`team:${side}`, () => new MeshBasicMaterial({ color: team })))

    // Explicit technical marker until authored machine art is supplied.
    modelGroup.name = 'machine-placeholder'
    body.name = 'machine-marker-hull'
    body.position.y = .34
    body.castShadow = true
    indicator.name = 'machine-marker-indicator'
    indicator.position.set(0, .7, radius * .9)
    modelGroup.add(body, indicator)
  }
  if (effect !== undefined) {
    effect.name = 'combat-feedback'
    effect.rotation.x = -Math.PI / 2
    effect.position.y = .04
    effect.visible = false
    mesh.add(effect)
  }
  mesh.add(modelGroup)
  bg.rotation.x = -Math.PI / 2
  bg.position.set(0, 1.2 * scale + heightOffset, 0)
  mesh.add(bg)
  bar.rotation.x = -Math.PI / 2
  bar.position.set(0, 1.21 * scale + heightOffset, 0)
  mesh.add(bar)
  scene.add(mesh)
  return { mesh, model: modelGroup, bar, effect, resources, spriteAnimation }
}
