import { armyProgressionRules } from '../rules/armyProgressionRules'
import { type UnitState } from '../entities/units/unitState'
import { type UnitDefinition } from '../definitions/unitDefinition'

type TalentAttackInput = { unit: UnitState; target: UnitState; attacker: UnitDefinition; defender: UnitDefinition; elapsed: number; criticalRoll: number; pierceRoll: number; averageArmor: number }

export const resolveTalentAttack = ({ unit, target, attacker, defender, elapsed, criticalRoll, pierceRoll, averageArmor }: TalentAttackInput) => {
  const armorBroken = (target.talentArmorBreakUntil ?? 0) > elapsed
  const piercing = pierceRoll < (attacker.pierceChance ?? 0)
  const criticalChance = (attacker.critChance ?? armyProgressionRules.defaultCritical) + ((defender.armor ?? 0) > 0 ? attacker.armoredCriticalChance ?? 0 : 0)
  const critical = criticalRoll < Math.min(armyProgressionRules.maximumCritical, criticalChance + (attacker.luck ?? 0) * armyProgressionRules.luckCritical)
  const bonus = ((defender.armor ?? 0) > averageArmor ? attacker.highArmorBonus ?? 0 : 0) + (armorBroken ? attacker.weakenedArmorBonus ?? 0 : 0) + (unit.talentAfterArmorBreak === true ? attacker.afterArmorBreakBonus ?? 0 : 0)
    + (critical && target.hp / target.max < .25 ? attacker.criticalExecuteBonus ?? 0 : 0)
    + (critical && target.hp / target.max < .2 ? attacker.criticalDeepExecuteBonus ?? 0 : 0)
  const accuracy = ((unit.talentHitStreak ?? 0) >= 2 ? attacker.thirdHitAccuracy ?? 0 : 0)
    + (Math.hypot(target.vx, target.vz) > .1 ? attacker.movingTargetAccuracy ?? 0 : 0)

  return {
    attacker: { ...attacker, dmg: attacker.dmg * (1 + bonus), magicDmg: (attacker.magicDmg ?? 0) * (1 + bonus),
      accuracyBonus: (attacker.accuracyBonus ?? 0) + accuracy,
      critChance: criticalChance, critMultiplier: (attacker.critMultiplier ?? armyProgressionRules.defaultCriticalMultiplier) * (unit.talentLastTargetId === target.id ? 1 + (attacker.repeatTargetCriticalBonus ?? 0) : 1),
      armorPenetrationRatio: Math.min(1, (attacker.armorPenetrationRatio ?? 0) + (critical ? attacker.criticalArmorIgnore ?? 0 : 0) + (piercing ? .2 : 0)) },
    defender: { ...defender, magicResistance: (defender.magicResistance ?? 0) * ((target.talentBlessingSeconds ?? 0) > 0 ? 1 + (target.talentBlessingResistance ?? 0) : 1) * ((target.talentSpellDebuffSeconds ?? 0) > 0 ? 1 - (target.talentSpellDebuffRatio ?? 0) : 1), armor: (defender.armor ?? 0) * (armorBroken ? 1 - (target.talentArmorBreakRatio ?? .1) : 1) },
    piercing
  }
}
