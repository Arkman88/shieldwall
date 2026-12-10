import { factions } from '../../data/factions/factions'
import { type FactionId } from '../army/armyTypes'
import { type EncounterDefinition } from './campaignTypes'

type EnemyFactionInput = { playerFactionId: FactionId; encounter: EncounterDefinition }

export const resolveEnemyFaction = ({ playerFactionId, encounter: { enemyFaction, groups } }: EnemyFactionInput): FactionId => {
  const ids = Object.keys(factions) as FactionId[]
  const candidates = ids.filter(id => (enemyFaction === 'opponent' ? id !== playerFactionId : enemyFaction === 'player' ? id === playerFactionId : id === enemyFaction)
    && groups.every(({ classId }) => factions[id].units[classId] !== undefined))
  const factionId = candidates[0]

  if (factionId !== undefined) {
    return factionId
  }
  throw new Error('encounter-has-no-compatible-enemy-faction')
}
