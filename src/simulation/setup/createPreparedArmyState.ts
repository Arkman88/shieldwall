import { usesArmyRules } from '../rules/usesArmyRules'
import { createUnitState } from '../entities/units/createUnitState'
import { type SimulationContext } from '../core/simulationContext'
import { type Side } from '../entities/units/unitTypes'
import { type SimulationSetupResult } from './armySetup'

export const createPreparedArmyState = (context: SimulationContext, side: Side, result: SimulationSetupResult): void => {
  const { armySetup } = context.config

  if (armySetup.mode === 'prepared') {
    for (const { spawnKey, anchor, units } of armySetup.sides[side].groups) {
      const groupId = context.nextGroupId++
      const memberIds: number[] = []

      context.battleGroups.push({ id: groupId, side, anchor: { ...anchor }, pos: { ...anchor, y: 0 }, size: { x: 1, y: 1, z: 1 }, memberIds, engaged: false, contactRatio: 0, combatUntil: 0 })
      result.groups.push({ spawnKey, runtimeGroupId: groupId })
      for (const setup of units) {
        const { kind, definition, hp, formationOffset, spawnKey, contactPush } = setup
        const unit = createUnitState({ id: context.nextId++, side, kind, definition, x: anchor.x + formationOffset.x, z: anchor.z + formationOffset.z, groupId, formationOffset: { ...formationOffset } })

        if (usesArmyRules(armySetup.ruleset)) {
          unit.contactPush = contactPush
          unit.criticalFlash = 0
          unit.damageFlash = 0
          unit.healFlash = 0
        }
        if (setup.behaviorId !== undefined) {
          unit.behaviorId = setup.behaviorId
        }
        if (setup.abilities !== undefined && setup.abilities.length > 0) {
          unit.abilities = setup.abilities.map(ability => ({ ...ability, effects: ability.effects.map(effect => ({ ...effect })) }))
          unit.abilityRuntime = {}
          unit.activeStatEffects = []
        }
        unit.healCooldown = 0
        unit.definition = { ...definition }
        unit.hp = hp
        unit.alive = hp > 0
        context.units.push(unit)
        memberIds.push(unit.id)
        result.units.push({ spawnKey, runtimeId: unit.id })
      }
    }
  }
}
