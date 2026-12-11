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

type UnitRendererInput = {
  scene: Scene
  resources: ResourceManager
  getVisualDefinition?: (unit: ObservedUnit) => UnitVisualDefinition
}

export const createUnitRenderer = ({ scene, resources, getVisualDefinition = ({ kind }) => unitVisualDefinitions[kind]! }: UnitRendererInput) => {
  const instances = new Map<number, UnitVisualState>()
  const definitions = new Map<number, UnitVisualDefinition>()
  const ratios = new Map<number, number>()
  const animation = createAnimationController()
  let hpBarUpdates = 0
  const clear = (): void => {
    for (const visual of instances.values()) {
      disposeUnitVisual(visual)
    }
    instances.clear()
    definitions.clear()
    ratios.clear()
    animation.clear()
  }
  const update = ({ units, unitById, elapsed }: SimulationRenderView, deltaSeconds: number): void => {
    for (const [id, visual] of instances) {
      if (unitById.has(id) === false) {
        disposeUnitVisual(visual)
        instances.delete(id)
        definitions.delete(id)
        ratios.delete(id)
        animation.remove(id)
      }
    }
    for (const unit of units) {
      const definition = getVisualDefinition(unit)
      const existing = instances.get(unit.id)
      const ratio = Math.max(0, Math.min(1, unit.hp / unit.max))
      let visual = existing

      if (existing !== undefined && definitions.get(unit.id) !== definition) {
        disposeUnitVisual(existing)
        animation.remove(unit.id)
        ratios.delete(unit.id)
        visual = undefined
      }
      if (visual === undefined) {
        visual = createUnitVisual({ unit, visualDefinition: definition, scene, resources: resources.createScope() })
        instances.set(unit.id, visual)
        definitions.set(unit.id, definition)
      }
      visual.mesh.position.set(unit.x, 0, unit.z)
      if (ratios.get(unit.id) !== ratio) {
        visual.bar.scale.x = ratio
        visual.bar.position.x = -.41 * (1 - ratio)
        visual.bar.material.color.set(ratio > .5 ? 0x79c77a : ratio > .25 ? 0xe2b65d : 0xd95e55)
        ratios.set(unit.id, ratio)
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

    for (const { id, alive } of units) {
      const visual = instances.get(id)

      if (alive && visual !== undefined) {
        objects.push(visual.mesh)
      }
    }
    return objects
  }

  return { update, clear, pickable, hpUpdates: () => hpBarUpdates, count: () => instances.size }
}
