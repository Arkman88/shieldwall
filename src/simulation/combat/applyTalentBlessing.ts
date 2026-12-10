import { type UnitState } from '../entities/units/unitState'
import { type UnitDefinition } from '../definitions/unitDefinition'

type TalentBlessingInput = { target: UnitState; definition: UnitDefinition }

export const applyTalentBlessing = ({ target, definition: { lowHealthHealingBonus = 0, protectiveEffectBonus = 0, blessingPowerBonus = 0, blessingDurationBonus = 0, blessingResistanceBonus = 0, blessingGuardBonus = 0, emergencyGuardBonus = 0 } }: TalentBlessingInput): void => {
  const lowHealthPower = target.hp / target.max < .25 ? 1 + lowHealthHealingBonus : 1

  target.talentEmergencyGuardPower = emergencyGuardBonus
  target.talentBlessingSeconds = 4 * (1 + blessingDurationBonus)
  target.talentBlessingGuard = lowHealthPower * (.05 + blessingGuardBonus) * (1 + blessingPowerBonus) * (1 + protectiveEffectBonus)
  target.talentBlessingResistance = lowHealthPower * blessingResistanceBonus * (1 + blessingPowerBonus)
  if (target.hp / target.max < .2 && target.talentEmergencyGuardUsed !== true && emergencyGuardBonus > 0) {
    target.talentEmergencyGuard = emergencyGuardBonus
    target.talentEmergencyGuardUsed = true
  }
}
