import { type EconomyEffect } from '../economy/economyTypes'
import { type ClassId } from '../army/armyTypes'
import { type UnitDefinition } from '../../simulation/definitions/unitDefinition'

export type NumericTalentEffect = {
  kind: 'stat' | 'mechanic'
  stat: keyof UnitDefinition
  operation: 'add' | 'multiply'
  value: number
  classes: readonly ClassId[]
}
export type EconomyTalentEffect = EconomyEffect
export type TalentEffect = NumericTalentEffect | EconomyTalentEffect
