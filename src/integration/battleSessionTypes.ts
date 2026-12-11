import { type PrepareBattleInput, type BattleResult } from '../game/battles/battleTypes'
import { type BossSnapshot } from '../game/bosses/bossTypes'
import { type UnitDefinition } from '../simulation/definitions/unitDefinition'
import { type ArmyProfile } from '../game/army/armyTypes'
export type BattleSpeed = 1 | 2 | 4
export type BattleConfig = { armySize: number; armyBattle?: PrepareBattleInput; onRewardKill?: (battleId: string, unitInstanceId: string) => void; onResult?: (result: BattleResult) => void }
export type ArmySnapshot = { alive: number; total: number; hp: number; maxHp: number }
export type UnitSnapshot = {
  faction?: string; className?: string; persistentId?: string; stats?: Readonly<UnitDefinition>
  id: number; kind: string; side: string; hp: number; maxHp: number
  x: number; z: number; alive: boolean; targetId: number | null; groupId: number
  routeRemaining: number; visibleHexes: number; nextThinkIn: number
  decision: string; blockReason: string; cooldown: number
}
export type GroupSnapshot = {
  id: number; side: string; alive: number; total: number
  anchor: { x: number; z: number }
  bounds: { x: number; y: number; z: number; width: number; height: number; depth: number }
  engaged: boolean; contactRatio: number; combatMemory: number
  members: readonly { id: number; kind: string; alive: boolean }[]
}
export type BattleSnapshot = {
  travel?: 'waiting' | 'moving'
  boss?: BossSnapshot & { corporationName: string; accent: string }
  armyBattle?: { battleId: string; state: string; result?: BattleResult; technical: boolean; combat: { damage: number; critical: number; heals: number; pushes: number } }
  elapsed: number; paused: boolean; speed: BattleSpeed; finished: boolean
  winner: string | null; armySize: number; debug: boolean
  blue: ArmySnapshot; red: ArmySnapshot
  selectedUnit: UnitSnapshot | null; selectedGroup: GroupSnapshot | null
  groups: readonly { id: number; side: string }[]
  diagnostics: { decisions: number; attacks: number; kills: number; heals: number; pushes: number; pathFailures: number }
  messages: readonly { id: number; text: string }[]
}
export type BattleStore = {
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => BattleSnapshot
}
export type BattleSession = BattleStore & {
  getArmyProfile?: () => ArmyProfile
  getBattleResult?: () => BattleResult | undefined
  nextArmyBattle?: (battleId: string) => void
  continueCampaignBattle?: (input: PrepareBattleInput) => void
  abandonArmyBattle?: () => void
  start: () => void
  pause: () => void
  resume: () => void
  reset: (config?: BattleConfig) => void
  setSpeed: (speed: BattleSpeed) => void
  selectUnit: (id: number | null) => void
  selectGroup: (id: number | null) => void
  setDebug: (enabled: boolean) => void
  exportDiagnostics: () => void
  dispose: () => void
}
