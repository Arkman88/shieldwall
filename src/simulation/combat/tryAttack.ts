import { resolveTalentAttack } from './resolveTalentAttack'
import { calculateProgressionDamage } from './calculateProgressionDamage'
import { armyProgressionRules } from '../rules/armyProgressionRules'
import { calculateArmyDamage } from './calculateArmyDamage'
import { nextBattleRandom } from '../rules/nextBattleRandom'
import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'
import { applyDamage } from './applyDamage'
import { applyKnockback } from './applyKnockback'
import { type CombatObserver } from '../observation/combatObserver'
import { markDead } from './markDead'

export type AttackResult = 'not-attacked' | 'attacked' | 'killed'

export const tryAttack = (
  context: SimulationContext,
  unit: UnitState,
  target: UnitState | null | undefined,
  observer?: CombatObserver
): AttackResult => {
  const { config: { unitDefinitions, armySetup } } = context
  const def = resolveUnitDefinition(unit, unitDefinitions)
  const armyV1 = armySetup.mode === 'prepared' && armySetup.ruleset === 'army-v1'

  if (unit.alive && target && target.alive && target.side !== unit.side &&
    Math.hypot(target.x - unit.x, target.z - unit.z) <= def.range + resolveUnitDefinition(target, unitDefinitions).radius * .45 && unit.cooldown <= 0 && (unit.interruptedUntil === undefined || unit.interruptedUntil < context.elapsed)) {
    observer?.onAttack?.(unit, target)
    unit.cooldown = def.rate / ((unit.talentHasteSeconds ?? 0) > 0 ? 1 + (unit.talentHasteRatio ?? 0) : 1)
    unit.attackFlash = .16
    if (armySetup.mode === 'prepared' && armySetup.ruleset === 'army-progression-v1') {
      const defense = resolveUnitDefinition(target, unitDefinitions)
      const attackCount = (unit.talentAttackCount ?? 0) + 1
      const bonus = ((unit.talentAttackCount ?? 0) === 0 && (defense.mountedClass ?? 0) > 0 ? def.mountedContactBonus ?? 0 : 0) + ((unit.talentMovingSeconds ?? 0) >= 3 ? def.movingChargeBonus ?? 0 : 0) + (attackCount === 1 ? def.firstAttackBonus ?? 0 : 0)
        + (attackCount % 5 === 0 ? def.fifthAttackBonus ?? 0 : 0)
        + (target.hp / target.max < .25 ? def.executeBonus ?? 0 : 0)
        + ((defense.armor ?? 0) > 0 ? def.armoredTargetBonus ?? 0 : 0)
        + ((defense.magicResistance ?? 0) > 0 ? def.magicProtectedTargetBonus ?? 0 : 0)
        + (unit.talentBlockReady === true && context.elapsed >= (unit.talentBlockCooldownUntil ?? 0) ? def.blockNextAttackBonus ?? 0 : 0)
      const attackDefinition = { ...def, dmg: def.dmg * (1 + bonus), magicDmg: (def.magicDmg ?? 0) * (1 + bonus) }
      const rolls: [number, number, number, number] = [nextBattleRandom(context), nextBattleRandom(context), nextBattleRandom(context), nextBattleRandom(context)]
      const pierceRoll = (def.pierceChance ?? 0) > 0 ? nextBattleRandom(context) : 1
      const avoidCritical = (defense.criticalAvoidChance ?? 0) > 0 && rolls[2] < Math.min(armyProgressionRules.maximumCritical, (def.critChance ?? armyProgressionRules.defaultCritical) + (def.luck ?? 0) * armyProgressionRules.luckCritical + ((defense.armor ?? 0) > 0 ? def.armoredCriticalChance ?? 0 : 0)) && nextBattleRandom(context) < (defense.criticalAvoidChance ?? 0)
      const armorSample = (def.highArmorBonus ?? 0) > 0 ? context.units.filter(candidate => candidate.alive).map(candidate => resolveUnitDefinition(candidate, unitDefinitions).armor ?? 0) : []
      const averageArmor = armorSample.length > 0 ? armorSample.reduce((sum, armor) => sum + armor, 0) / armorSample.length : 0
      const talentAttack = resolveTalentAttack({ unit, target, attacker: attackDefinition, defender: defense, elapsed: context.elapsed, criticalRoll: avoidCritical ? 1 : rolls[2], pierceRoll, averageArmor })
      const surge = (def.magicSurgeChance ?? 0) > 0 && nextBattleRandom(context) < (def.magicSurgeChance ?? 0)
      const luckyGuard = (defense.luckyGuardChance ?? 0) > 0 && nextBattleRandom(context) < (defense.luckyGuardChance ?? 0)
      const outcome = calculateProgressionDamage({ attacker: { ...talentAttack.attacker, magicDmg: (talentAttack.attacker.magicDmg ?? 0) * (surge ? 1.25 : 1) }, defender: talentAttack.defender, rolls: [rolls[0], rolls[1], avoidCritical ? 1 : rolls[2], rolls[3]] })

      if ((target.talentGuardSeconds ?? 0) > 0) {
        outcome.total *= 1 - (defense.blockGuardBonus ?? 0)
      }
      if ((target.talentBlessingSeconds ?? 0) > 0) {
        outcome.total *= 1 - Math.min(.85, target.talentBlessingGuard ?? 0)
      }
      if ((target.talentEmergencyGuard ?? 0) > 0 && outcome.hit) {
        outcome.total *= 1 - (target.talentEmergencyGuard ?? 0)
        target.talentEmergencyGuard = 0
      }
      if (luckyGuard) {
        outcome.total *= .75
        outcome.physical *= .75
        outcome.magical *= .75
      }
      if (outcome.hit && (luckyGuard || avoidCritical || outcome.reflected > 0)) {
        target.talentHasteSeconds = 2
        target.talentHasteRatio = defense.luckyHasteBonus ?? 0
      }
      if (outcome.total >= target.hp && target.talentDeathSaveUsed !== true && (defense.deathSaveChance ?? 0) > 0 && nextBattleRandom(context) < (defense.deathSaveChance ?? 0)) {
        outcome.total = Math.max(0, target.hp - 1)
        target.talentDeathSaveUsed = true
      }
      const channelTotal = outcome.physical + outcome.magical
      const channelRatio = channelTotal > 0 ? outcome.total / channelTotal : 0

      outcome.physical *= channelRatio
      outcome.magical *= channelRatio
      const actual = applyDamage(target, def, outcome)
      // Reflection is based on effective damage, mitigated once by the attacker's armor.
      const reflected = Math.min(unit.hp, actual * outcome.reflected * armyProgressionRules.defenseScale / (armyProgressionRules.defenseScale + (def.armor ?? 0)))

      if (target.hp > 0 && target.hp / target.max < .2 && (target.talentBlessingSeconds ?? 0) > 0 && (target.talentEmergencyGuardPower ?? 0) > 0 && target.talentEmergencyGuardUsed !== true) {
        target.talentEmergencyGuard = target.talentEmergencyGuardPower
        target.talentEmergencyGuardUsed = true
      }
      unit.talentMovingSeconds = 0
      unit.talentAfterArmorBreak = false
      if (outcome.hit) {
        unit.talentHitStreak = (unit.talentHitStreak ?? 0) >= 2 ? 0 : (unit.talentHitStreak ?? 0) + 1
        if ((def.magicDmg ?? 0) > 0 && ((def.spellDebuffChance ?? 0) > 0 || (def.spellDurationBonus ?? 0) > 0 || (def.firstDebuffDurationBonus ?? 0) > 0 || (def.spellPowerBonus ?? 0) > 0) && nextBattleRandom(context) < .1 + (def.spellDebuffChance ?? 0) + (def.procChanceBonus ?? 0)) {
          const previouslyDebuffed = unit.talentDebuffedTargets?.has(target.id) === true
          const duration = 4 * (1 + (def.spellDurationBonus ?? 0)) * (previouslyDebuffed ? 1 : 1 + (def.firstDebuffDurationBonus ?? 0)) * (1 - (defense.spellResistance ?? 0))

          unit.talentDebuffedTargets ??= new Set()
          unit.talentDebuffedTargets.add(target.id)
          target.talentSpellDebuffSeconds = Math.max(target.talentSpellDebuffSeconds ?? 0, duration)
          target.talentSpellDebuffRatio = .1 * (1 + (def.spellPowerBonus ?? 0))
        }
        if ((def.armorBreakChance ?? 0) > 0 && nextBattleRandom(context) < (def.armorBreakChance ?? 0) + (def.procChanceBonus ?? 0)) {
          target.talentArmorBreakUntil = context.elapsed + 4
          target.talentArmorBreakRatio = .1
          unit.talentAfterArmorBreak = true
        }
        if (talentAttack.piercing && (def.pierceArmorBreak ?? 0) > 0) {
          target.talentArmorBreakUntil = context.elapsed + 3
          target.talentArmorBreakRatio = def.pierceArmorBreak
        }
        if ((def.slowChance ?? 0) > 0 && nextBattleRandom(context) < (def.slowChance ?? 0) + (def.procChanceBonus ?? 0)) {
          target.talentSlowSeconds = 2
        }
      } else {
        unit.talentHitStreak = 0
      }
      unit.talentLastTargetId = target.id
      unit.talentAttackCount = attackCount
      if (unit.talentBlockReady === true && (def.blockNextAttackBonus ?? 0) > 0) {
        unit.talentBlockCooldownUntil = context.elapsed + 3
      }
      unit.talentBlockReady = false
      observer?.onDamage?.(unit, target, { ...outcome, actual })
      if (outcome.hit === false) {
        target.defenseFlash = .3
        target.defenseEvent = 'miss'
        observer?.onDefense?.(unit, target, 'miss', 0)
      }
      if (outcome.blocked) {
        target.talentBlockReady = true
        target.talentGuardSeconds = 2
        if ((defense.blockPushChance ?? 0) > 0 && nextBattleRandom(context) < (defense.blockPushChance ?? 0)) {
          applyKnockback(target, unit, { ...defense, push: .3 }, observer)
        }
        if (target.hp > 0 && (defense.counterattackBonus ?? 0) > 0 && context.elapsed >= (target.talentCounterattackUntil ?? 0)) {
          const counter = calculateProgressionDamage({ attacker: { ...defense, dmg: defense.dmg * (1 + (defense.counterattackBonus ?? 0)) }, defender: def, rolls: [0, 1, 1, 1] })
          const counterActual = applyDamage(unit, defense, counter)

          target.talentCounterattackUntil = context.elapsed + 3
          observer?.onDamage?.(target, unit, { ...counter, actual: counterActual })
          if (unit.hp <= 0) {
            observer?.onKill?.(target, unit)
            markDead(unit)
          }
        }
        target.defenseFlash = .3
        target.defenseEvent = 'block'
        observer?.onDefense?.(unit, target, 'block', actual)
      }
      if (reflected > 0 && unit.alive) {
        const actualReflected = Math.min(unit.hp, reflected)

        unit.defenseFlash = .3
        unit.defenseEvent = 'reflection'
        unit.hp -= actualReflected
        unit.damageFlash = .3
        observer?.onDefense?.(target, unit, 'reflection', actualReflected)
        if (unit.hp <= 0) {
          observer?.onKill?.(target, unit)
          markDead(unit)
        }
      }
      if (outcome.hit && unit.contactPush === undefined && (def.push ?? 0) > 0) {
        applyKnockback(unit, target, def, observer)
      }
    } else if (armyV1) {
      const outcome = calculateArmyDamage({ attacker: def, defender: resolveUnitDefinition(target, unitDefinitions), roll: nextBattleRandom(context) })
      const actual = applyDamage(target, def, outcome)

      observer?.onDamage?.(unit, target, { ...outcome, actual })
      if (unit.contactPush === undefined && (def.push ?? 0) > 0) {
        applyKnockback(unit, target, def, observer)
      }
    } else {
      applyDamage(target, def)
      applyKnockback(unit, target, def, observer)
    }
    if (target.hp <= 0) {
      observer?.onKill?.(unit, target)
      markDead(target)
      return 'killed'
    }
    return 'attacked'
  }
  return 'not-attacked'
}
