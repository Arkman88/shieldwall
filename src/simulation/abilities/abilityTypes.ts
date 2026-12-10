import { type UnitDefinition } from '../definitions/unitDefinition'

export type AbilityEffect =
  | { type: 'damage'; amount: number }
  | { type: 'heal'; amount: number }
  | { type: 'stat'; stat: keyof UnitDefinition; operation: 'add' | 'multiply'; value: number; durationSeconds: number }

export type AbilityDefinition = {
  id: string
  trigger: 'interval' | 'health-below'
  cooldownSeconds: number
  healthRatio?: number
  once?: boolean
  target: 'self' | 'allies' | 'enemies'
  range: number
  maxTargets: number
  effects: readonly AbilityEffect[]
}
export type AbilityRuntime = { nextAt: number; uses: number }
export type ActiveStatEffect = {
  key: string
  stat: keyof UnitDefinition
  operation: 'add' | 'multiply'
  value: number
  expiresAt: number
}
