import { legacyTacticalCampaign } from '../../data/campaigns/tacticalEncounterTemplates'
import { type CampaignMissionDefinition, type EncounterDefinition } from './campaignTypes'

type CreateMissionInput = { id: string; name: string; objective: string; difficulty: number; bossName: string; fork?: boolean }

// Creates authored mission instances from existing combat archetypes; no battle/chest RNG is consumed.
export const createCampaignMission = ({ id, name, objective, difficulty, bossName, fork = false }: CreateMissionInput): CampaignMissionDefinition => {
  const waveCount = 20
  const healthMultiplier = 1 + difficulty * .08
  const templates = new Map(legacyTacticalCampaign.encounters.map(encounter => [encounter.id, encounter]))
  const sequence = ['vanguard', 'archers-first', 'cavalry-first', 'archers-second', 'support']
  const encounters: EncounterDefinition[] = Array.from({ length: waveCount }, (_, index) => {
    const boss = index === waveCount - 1
    const template = templates.get(boss ? 'warlord' : sequence[index % sequence.length]!)!

    return {
      ...structuredClone(template),
      id: `${id}:wave-${index + 1}`,
      name: boss ? bossName : `Волна ${index + 1} · ${template.name}`,
      nextEncounterIds: boss ? [] : [`${id}:wave-${index + 2}`],
      groups: template.groups.map(group => ({
        ...structuredClone(group),
        count: group.growthPerCampaign === 0 ? group.count : group.count + Math.floor(index / 5) + difficulty,
        growthPerCampaign: 0,
        modifiers: [...(group.modifiers ?? []), { id: 'mission-vitality', stat: 'hp', operation: 'multiply', value: healthMultiplier }]
      })),
      reward: { gold: 10 + Math.floor(index / 5) * 5, firstVictoryGold: boss ? 50 : 10 }
    }
  })

  if (fork) {
    const original = encounters[7]!
    const alternate = templates.get('archers-first')!

    encounters[6]!.nextEncounterIds = [original.id, `${id}:wave-8-alternate`]
    encounters.splice(8, 0, {
      ...original,
      ...structuredClone(alternate),
      id: `${id}:wave-8-alternate`,
      name: 'Волна 8 · Стрелковый обход',
      nextEncounterIds: [`${id}:wave-9`],
      reward: { ...original.reward },
      groups: alternate.groups.map(group => ({
        ...structuredClone(group),
        count: group.growthPerCampaign === 0 ? group.count : group.count + 1 + difficulty,
        growthPerCampaign: 0,
        modifiers: [...(group.modifiers ?? []), { id: 'mission-vitality', stat: 'hp', operation: 'multiply', value: healthMultiplier }]
      }))
    })
  }
  return { id, name, objective, waveCount, encounters, reward: { gold: 80, xp: 80, chests: 1 } }
}
