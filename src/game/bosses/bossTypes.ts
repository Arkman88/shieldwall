import { type FactionId } from '../army/armyTypes'

export type BossDefinition = { id: string; name: string; visualScale: number }
export type BattleBoss = BossDefinition & { factionId: FactionId; unitInstanceId: string }
export type BossSnapshot = BattleBoss & { runtimeId: number; hp: number; maxHp: number; alive: boolean }
