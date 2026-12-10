import { progressionConfig } from './progressionConfig'
import { type XpCurve } from './progressionTypes'

export const xpForLevel = (level: number, curve: XpCurve = { base: progressionConfig.xpBase, perLevel: progressionConfig.xpPerLevel }): number => curve.base + (level - 1) * curve.perLevel
