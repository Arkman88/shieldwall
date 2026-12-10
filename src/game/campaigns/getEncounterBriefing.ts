import { factions } from '../../data/factions/factions'
import { resolveEnemyFaction } from './resolveEnemyFaction'
import { getEncounterUnitCount } from './getEncounterUnitCount'
import { type FactionId } from '../army/armyTypes'
import { type EncounterDefinition } from './campaignTypes'

type BriefingInput = { playerFactionId: FactionId; campaign: number; encounter: EncounterDefinition }

export const getEncounterBriefing = ({ playerFactionId, campaign, encounter }: BriefingInput) => {
  const factionId = resolveEnemyFaction({ playerFactionId, encounter })
  const groups = encounter.groups.map(group => ({
    classId: group.classId, name: factions[factionId].units[group.classId]?.name ?? group.classId,
    count: getEncounterUnitCount(group, campaign), placement: group.placement,
    leader: (group.leaderAbilities?.length ?? 0) > 0
  }))

  return { factionName: factions[factionId].name, groups, total: groups.reduce((sum, { count }) => sum + count, 0) }
}
