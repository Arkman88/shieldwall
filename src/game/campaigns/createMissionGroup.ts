import { progressionConfig } from '../progression/progressionConfig'
import { type EncounterDefinition } from './campaignTypes'

type CreateMissionGroupInput = { group: EncounterDefinition['groups'][number]; waveIndex: number; difficulty: number }

export const createMissionGroup = ({ group, waveIndex, difficulty }: CreateMissionGroupInput): EncounterDefinition['groups'][number] => {
  const { count, growthPerCampaign, placement, modifiers = [] } = group
  const { enemyCountRatio, enemyLaneSpacingMultiplier, formation: { gapMeters } } = progressionConfig
  const additionalUnits = growthPerCampaign === 0 ? 0 : Math.floor(waveIndex / 5) + difficulty * 2
  const unitCount = Math.max(1, Math.floor((count + additionalUnits) * enemyCountRatio))
  const healthMultiplier = 1 + difficulty * .2 + waveIndex * .015

  return {
    ...structuredClone(group),
    count: unitCount,
    growthPerCampaign: 0,
    placement: placement === undefined ? undefined : {
      ...structuredClone(placement),
      anchor: { x: placement.anchor.x, z: placement.anchor.z * enemyLaneSpacingMultiplier },
      columns: Math.min(placement.columns, unitCount),
      gapMeters
    },
    modifiers: [...modifiers, { id: 'mission-vitality', stat: 'hp', operation: 'multiply', value: healthMultiplier }]
  }
}
