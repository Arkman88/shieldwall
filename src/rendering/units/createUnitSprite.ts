import { Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, type Group } from 'three'
import { type ResourceScope } from '../resources/resourceManager'
import { type ObservedUnit } from '../../simulation/observation/simulationView'
import { type UnitSpriteDefinition } from '../../core/types/unitSpriteDefinition'

type UnitSpriteInput = { resources: ResourceScope; model: Group; unit: ObservedUnit; spriteDefinition: UnitSpriteDefinition }

export const createUnitSprite = ({ resources, model, unit: { cooldown, hp, healCooldown }, spriteDefinition }: UnitSpriteInput) => {
  const { assetId, frameFiles, size, groundAnchor = 12 / 512 } = spriteDefinition
  const loader = new TextureLoader()
  const materials = frameFiles.map(file => {
    const map = resources.share(`unit-sprite-texture:${assetId}:${file}`, () => {
      const texture = loader.load(`/assets/${assetId}/${file}`)

      texture.colorSpace = SRGBColorSpace
      return texture
    })

    return resources.share(`unit-sprite-material:${assetId}:${file}`, () => new SpriteMaterial({ map, alphaTest: .08 }))
  })
  const sprite = new Sprite(materials[0])
  const rightGeometry = resources.share('unit-sprite-geometry:right', () => sprite.geometry.clone())
  const leftGeometry = resources.share('unit-sprite-geometry:left', () => {
    const geometry = sprite.geometry.clone()
    const uv = geometry.getAttribute('uv')

    for (let index = 0; index < uv.count; index++) {
      uv.setX(index, 1 - uv.getX(index))
    }
    return geometry
  })

  // Legacy sheets use feet at y=500 of 512px; robot manifests supply their own baseline.
  sprite.geometry = rightGeometry
  sprite.center.set(.5, groundAnchor)
  sprite.scale.set(size, size, 1)
  model.add(sprite)
  return { spriteDefinition, sprite, materials, rightGeometry, leftGeometry, lastCooldown: cooldown, lastHp: hp, lastHealCooldown: healCooldown ?? 0, healAt: -Infinity, attackAt: -Infinity, hitAt: -Infinity, walkTime: 0, lastElapsed: undefined as number | undefined, lastMovingAt: -Infinity, moving: false, deathAt: undefined as number | undefined }
}

export type UnitSpriteState = ReturnType<typeof createUnitSprite>
