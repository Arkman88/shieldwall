import { legacyTacticalCampaign } from '../../data/campaigns/tacticalEncounterTemplates'
import { createMissionGroup } from './createMissionGroup'
import { type CampaignMissionDefinition, type EncounterDefinition } from './campaignTypes'

type CreateMissionInput = { id: string; name: string; objective: string; difficulty: number; bossName: string; mapId: NonNullable<EncounterDefinition['terrain']>['mapId'] }

// Creates authored mission instances from existing combat archetypes; no battle/chest RNG is consumed.
export const createCampaignMission = ({ id, name, objective, difficulty, bossName, mapId }: CreateMissionInput): CampaignMissionDefinition => {
  const waveCount = 20
  const templates = new Map(legacyTacticalCampaign.encounters.map(encounter => [encounter.id, encounter]))
  const sequence = ['vanguard', 'archers-first', 'cavalry-first', 'archers-second', 'support']
  const encounters: EncounterDefinition[] = Array.from({ length: waveCount }, (_, index) => {
    const boss = index === waveCount - 1
    const template = templates.get(boss ? 'warlord' : sequence[index % sequence.length]!)!

    return {
      ...structuredClone(template),
      terrain: { mapId, section: index },
      id: `${id}:wave-${index + 1}`,
      name: boss ? bossName : `Волна ${index + 1} · ${template.name}`,
      nextEncounterIds: boss ? [] : [`${id}:wave-${index + 2}`],
      groups: template.groups.map(group => createMissionGroup({ group, waveIndex: index, difficulty })),
      reward: { gold: 10 + Math.floor(index / 5) * 5, firstVictoryGold: boss ? 50 : 10 }
    }
  })

  return { id, name, objective, waveCount, encounters, reward: { gold: 80, xp: 80, chests: 1 } }
}
