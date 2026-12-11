// All coefficients are provisional. Unit catalog values retain their original provenance.
export const armyProgressionRules = {
  id: 'army-progression-v1', status: 'playtest', source: 'User progression specification, sections 8–13, 19',
  defenseScale: 100, strengthDamage: .025, baseHit: .85, agilityHit: .008,
  minimumHit: .1, maximumHit: .98, luckCritical: .003, maximumCritical: .6,
  defaultCritical: .05, defaultCriticalMultiplier: 1.5,
  maximumBlock: .8, maximumBlockReduction: .85, maximumReflection: .6,
  maximumReflectionRatio: .5,
  allyGapMeters: 1.6,
} as const
