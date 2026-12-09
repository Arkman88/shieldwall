export type BattleSpeed = 1 | 2 | 4
export type BattleConfig = { armySize: number }
export type ArmySnapshot = { alive: number; total: number; hp: number; maxHp: number }
export type UnitSnapshot = {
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
