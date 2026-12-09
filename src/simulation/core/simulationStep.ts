import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../simulationContext'
import { updateBattleGroups } from '../systems/formation/updateBattleGroups'
import { updateGroupBounds } from '../systems/formation/updateGroupBounds'
import { separate } from '../systems/movement/separate'
import { type SimulationObserver } from './simulationObserver'
import { tacticalTick } from './tacticalTick'
import { updateUnitStep } from './updateUnitStep'

export const simulationStep = (context: SimulationContext, dt: number, observer?: SimulationObserver): void => {
  context.elapsed += dt
  tacticalTick(context, observer)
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
