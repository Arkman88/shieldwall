import { useSyncExternalStore } from 'react'
import { type BattleStore } from '../../integration/battleSessionTypes'

export const useBattleSnapshot = ({ subscribe, getSnapshot }: BattleStore) => useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
