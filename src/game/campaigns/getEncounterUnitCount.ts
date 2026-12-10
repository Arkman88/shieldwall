import { type EncounterDefinition } from './campaignTypes'

export const getEncounterUnitCount = ({ count, growthPerCampaign }: EncounterDefinition['groups'][number], campaign: number): number => count + campaign * growthPerCampaign
