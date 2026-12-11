import { BoxGeometry, ConeGeometry, RingGeometry, TorusGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, type Scene } from 'three'
import { type ObservedUnit } from '../../simulation/observation/simulationView'
import { type ResourceScope } from '../resources/resourceManager'
import { type UnitVisualDefinition } from './unitVisualDefinition'
import { type UnitVisualState } from './unitVisualState'
import { createUnitSprite } from './createUnitSprite'
import { unitSpriteDefinitions } from './unitSpriteDefinitions'

type CreateUnitVisualInput = {
  unit: ObservedUnit
  visualDefinition: UnitVisualDefinition
  scene: Scene
  resources: ResourceScope
}

export const createUnitVisual = ({ unit, visualDefinition: { radius, color, mounted, scale = 1, heightOffset = 0, weapon, factionStyle, model, robotSprite }, scene, resources }: CreateUnitVisualInput): UnitVisualState => {
  const { side, id, damageFlash } = unit
  const mesh = new Group()
  const modelGroup = new Group()
  const team = side === 'blue' ? 0x4f99d0 : 0xc45c54
  const bg = new Mesh(resources.share('hp-background', () => new PlaneGeometry(.82, .065)), resources.share('hp-background-material', () => new MeshBasicMaterial({ color: 0x211d19, side: DoubleSide })))
  const bar = new Mesh(resources.share('hp-bar', () => new PlaneGeometry(.82, .05)), resources.own(new MeshBasicMaterial({ color: 0x7dc77a, side: DoubleSide })))

  const effect = damageFlash === undefined ? undefined : new Mesh(resources.share(`combat-ring:${radius}`, () => new RingGeometry(radius + .05, radius + .2, 16)), resources.own(new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide, depthWrite: false })))

  const spriteDefinition = robotSprite ?? (model !== undefined && model !== 'procedural' ? unitSpriteDefinitions[model] : undefined)
  const spriteAnimation = spriteDefinition !== undefined ? createUnitSprite({ resources, model: modelGroup, unit, spriteDefinition }) : undefined

  mesh.userData.unitId = id
  modelGroup.scale.setScalar(scale)
  modelGroup.position.y = heightOffset
  if (spriteAnimation === undefined) {
    const body = new Mesh(resources.share(`body:${radius}`, () => new CylinderGeometry(radius * .76, radius, .78, 9)), resources.share(`team:${side}`, () => new MeshStandardMaterial({ color: team, roughness: .8 })))
    const head = new Mesh(resources.share(`head:${radius}`, () => new SphereGeometry(radius * .34, 8, 6)), resources.share('skin', () => new MeshStandardMaterial({ color: 0xd9bd91 })))
    const badge = new Mesh(resources.share('badge', () => new BoxGeometry(.13, .62, .13)), resources.share(`badge:${color}`, () => new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .12 })))

    body.position.y = .42
    body.castShadow = true
    modelGroup.add(body)
    head.position.y = .93
    modelGroup.add(head)
    badge.position.y = .5
    modelGroup.add(badge)
    if (mounted) {
      const horse = new Mesh(resources.share('horse', () => new BoxGeometry(.78, .5, 1.05)), resources.share('horse-material', () => new MeshStandardMaterial({ color: 0x796247 })))

      horse.position.y = .35
      modelGroup.add(horse)
    }
    if (weapon !== undefined) {
      const length = weapon === 'polearm' ? 1.9 : weapon === 'staff' ? 1.35 : .8
      const tool = new Mesh(resources.share(`weapon:${weapon}`, () => weapon === 'bow' ? new TorusGeometry(.3, .04, 4, 12, Math.PI) : new BoxGeometry(weapon === 'axe' || weapon === 'mace' ? .23 : .07, length, .08)), resources.share(`weapon-material:${color}`, () => new MeshStandardMaterial({ color, roughness: .55 })))

      tool.position.set(radius, .65, .1)
      modelGroup.add(tool)
    }
    if (factionStyle !== undefined) {
      const helmet = new Mesh(resources.share(`helmet:${factionStyle}:${radius}`, () => new ConeGeometry(radius * .4, factionStyle === 'horde' ? .38 : .2, factionStyle === 'horde' ? 5 : 8)), resources.share(`helmet-material:${factionStyle}`, () => new MeshStandardMaterial({ color: factionStyle === 'horde' ? 0x8a6442 : 0x9aa8b0 })))

      helmet.position.y = 1.04
      modelGroup.add(helmet)
    }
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
