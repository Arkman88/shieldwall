import { progressionConfig } from './progressionConfig'

export const xpForLevel = (level: number): number => progressionConfig.xpBase + (level - 1) * progressionConfig.xpPerLevel
