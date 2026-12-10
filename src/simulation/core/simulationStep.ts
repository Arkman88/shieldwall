import { updateUnitAbilities } from '../abilities/updateUnitAbilities'
import { usesArmyRules } from '../rules/usesArmyRules'
import { updateContactKnockback } from '../combat/updateContactKnockback'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from './simulationContext'
import { updateBattleGroups } from '../formation/updateBattleGroups'
import { updateGroupBounds } from '../formation/updateGroupBounds'
import { separate } from '../movement/separate'
import { type SimulationObserver } from '../observation/simulationObserver'
import { tacticalTick } from './tacticalTick'
import { updateUnitStep } from './updateUnitStep'

export const simulationStep = (context: SimulationContext, dt: number, observer?: SimulationObserver): void => {
  context.elapsed += dt
  for (const unit of context.units) {
    if (unit.alive && (unit.abilities !== undefined || unit.activeStatEffects !== undefined)) {
      updateUnitAbilities({ context, unit, observer })
    }
  }
  tacticalTick(context, observer)
  if (context.config.armySetup.mode === 'prepared' && usesArmyRules(context.config.armySetup.ruleset)) {
    updateContactKnockback(context, observer)
  }
  updateBattleGroups(context, dt)
  for (const u of context.units) {
    if (u.alive) {
      updateUnitStep(context, u, dt, observer)
    }
  }
  separate(context)
  for (const u of context.units) {
    if (u.alive) {
      const { diagnostic } = u
      const stationary = Math.hypot(u.x - diagnostic.stepX, u.z - diagnostic.stepZ) < .12 * dt

      if (diagnostic.movementRequested && stationary) {
        diagnostic.movementBlockedDuration += dt
        if (diagnostic.movementBlockReason === 'none') {
          diagnostic.movementBlockReason = 'unknown'
        }
        if (diagnostic.movementBlockedDuration >= .5) {
          diagnostic.decisionReason = 'blocked'
        }
      } else {
        diagnostic.movementBlockedDuration = 0
      }
    }
  }
  for (const group of context.battleGroups) {
    const members = group.memberIds.map(id => context.unitById.get(id)).filter((u): u is UnitState => !!u && u.alive)

    if (members.length) {
      updateGroupBounds(group, members)
    }
  }
  const blue = context.units.some(u => u.alive && u.side === 'blue')
  const red = context.units.some(u => u.alive && u.side === 'red')

  if (blue === false || red === false) {
    context.finished = true
    context.winner = blue ? 'blue' : 'red'
    observer?.onBattleFinished?.(context)
  }
  observer?.onStepCompleted?.(context, dt)
}
