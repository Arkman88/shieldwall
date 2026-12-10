// Internal playtest baseline; provenance and faction bonus approval remain unchanged.
export const armyV1Rules = {
  id: 'army-v1',
  defenseScale: 100,
  criticalChance: .05,
  criticalMultiplier: 1.5,
  defaultPenetration: 0,
  defaultPushResistance: 0,
  contactToleranceMeters: 1e-6,
  maximumImpulse: 2.6,
  impulseMultiplier: 1.9,
  contactPush: { pikeman: 1.15, 'light-cavalry': 1.45, 'heavy-cavalry': 1.45 },
  capabilities: ['physical-damage', 'magic-damage', 'armor', 'critical-strikes', 'penetration', 'healing', 'contact-knockback'] as readonly string[]
} as const
