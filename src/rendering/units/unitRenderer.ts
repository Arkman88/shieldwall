import { type Object3D, type Scene } from 'three'
import { type SimulationRenderView } from '../core/simulationRenderView'
import { type ResourceManager } from '../resources/resourceManager'
import { updateUnitSprite } from '../animation/updateUnitSprite'
import { createAnimationController } from '../animation/animationController'
import { createUnitVisual } from './createUnitVisual'
import { disposeUnitVisual } from './disposeUnitVisual'
import { unitVisualDefinitions } from './unitVisualDefinitions'
import { type UnitVisualDefinition } from './unitVisualDefinition'
import { type UnitVisualState } from './unitVisualState'
import { type ObservedUnit } from '../../simulation/observation/simulationView'
import { getTerrainHeight } from '../../simulation/world/terrain/getTerrainHeight'

type UnitRendererInput = {
  scene: Scene
  resources: ResourceManager
  getVisualDefinition?: (unit: ObservedUnit) => UnitVisualDefinition
  getUnitKey?: (unit: ObservedUnit) => string
}

export const createUnitRenderer = ({ scene, resources, getVisualDefinition = ({ kind }) => unitVisualDefinitions[kind]!, getUnitKey = ({ id }) => String(id) }: UnitRendererInput) => {
  const instances = new Map<string, UnitVisualState>()
  const definitions = new Map<string, UnitVisualDefinition>()
  const ratios = new Map<string, number>()
  const animation = createAnimationController()
  const keys = new Set<string>()
  let hpBarUpdates = 0
  const clear = (): void => {
    for (const visual of instances.values()) {
      disposeUnitVisual(visual)
    }
    instances.clear()
    definitions.clear()
    ratios.clear()
    animation.clear()
    keys.clear()
  }
  const update = ({ units, unitById, elapsed, config: { heightMap } }: SimulationRenderView, deltaSeconds: number): void => {
    keys.clear()
    for (const unit of units) {
      keys.add(getUnitKey(unit))
    }
    for (const [id, visual] of instances) {
      if (keys.has(id) === false) {
        disposeUnitVisual(visual)
        instances.delete(id)
        definitions.delete(id)
        ratios.delete(id)
        animation.remove(visual.mesh.userData.unitId)
      }
    }
    for (const unit of units) {
      const key = getUnitKey(unit)
      const definition = getVisualDefinition(unit)
      const existing = instances.get(key)
      const ratio = Math.max(0, Math.min(1, unit.hp / unit.max))
      let visual = existing

      if (existing !== undefined && definitions.get(key) !== definition) {
        disposeUnitVisual(existing)
        animation.remove(unit.id)
        ratios.delete(key)
        visual = undefined
      }
      if (visual === undefined) {
        visual = createUnitVisual({ unit, visualDefinition: definition, scene, resources: resources.createScope() })
        instances.set(key, visual)
        definitions.set(key, definition)
      }
      visual.mesh.userData.unitId = unit.id
      visual.mesh.userData.unitKey = key
      visual.mesh.position.set(unit.x, getTerrainHeight(heightMap, unit.x, unit.z), unit.z)
      if (ratios.get(key) !== ratio) {
        visual.bar.scale.x = ratio
        visual.bar.position.x = -.41 * (1 - ratio)
        visual.bar.material.color.set(ratio > .5 ? 0x79c77a : ratio > .25 ? 0xe2b65d : 0xd95e55)
        ratios.set(key, ratio)
        hpBarUpdates++
      }
      animation.update({ unit, visual, deltaSeconds, elapsed })
      if (visual.spriteAnimation !== undefined) {
        const target = unit.targetId === null ? undefined : unitById.get(unit.targetId)

        updateUnitSprite({ unit, spriteAnimation: visual.spriteAnimation, elapsed, targetX: target?.x })
      }
    }
  }
  const pickable = ({ units }: SimulationRenderView): Object3D[] => {
    const objects: Object3D[] = []

    for (const unit of units) {
      const { alive } = unit
      const visual = instances.get(getUnitKey(unit))

      if (alive && visual !== undefined) {
        objects.push(visual.mesh)
      }
    }
    return objects
  }

  return { update, clear, resetAnimation: animation.clear, pickable, hpUpdates: () => hpBarUpdates, count: () => instances.size }
}
