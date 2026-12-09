import { type BattleSnapshot, type BattleStore } from './battleSessionTypes'

// This store owns publication identity, not simulation state.
export const createBattleStore = (initialSnapshot: BattleSnapshot): BattleStore & {
  publish: (snapshot: BattleSnapshot) => void
  dispose: () => void
} => {
  const listeners = new Set<() => void>()
  let snapshot = initialSnapshot
  let disposed = false

  return {
    getSnapshot: () => snapshot,
    subscribe: listener => {
      if (disposed === false) {
        listeners.add(listener)
      }
      return () => { listeners.delete(listener) }
    },
    publish: next => {
      if (disposed === false) {
        snapshot = next
        for (const listener of listeners) {
          listener()
        }
      }
    },
    dispose: () => {
      disposed = true
      listeners.clear()
    }
  }
}
