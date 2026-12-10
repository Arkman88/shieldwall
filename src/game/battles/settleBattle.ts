import { type ArmyProfile, type SettlementReceipt } from '../army/armyTypes'
import { type BattleBinding, type BattleResult } from './battleTypes'
import { resultFingerprint } from './resultFingerprint'

type SettlementInput = { profile: ArmyProfile; binding: BattleBinding; result: BattleResult }

export const settleBattle = ({ profile, binding, result }: SettlementInput): readonly SettlementReceipt[] => {
  const fingerprint = resultFingerprint(result)
  const previous = profile.receipts.filter(receipt => receipt.battleId === result.battleId)
  const revisionKey = ({ armyId, rosterRevision, formationRevision }: BattleBinding['armyRevisions'][number]): string => JSON.stringify([armyId, rosterRevision, formationRevision])
  const expectedRevisions = binding.armyRevisions.map(revisionKey).sort()
  const actualRevisions = result.armyRevisions.map(revisionKey).sort()
  const expected = new Map(binding.participants.map(participant => [participant.runtimeId, participant]))
  const seen = new Set<number>()
  const armies = structuredClone(profile.armies)
  const receipts: SettlementReceipt[] = []

  if (result.battleId !== binding.battleId || result.gameDataVersion !== binding.gameDataVersion || result.gameDataVersion !== profile.gameDataVersion || JSON.stringify(expectedRevisions) !== JSON.stringify(actualRevisions) || result.armyRevisions.length !== 2 || new Set(result.armyRevisions.map(({ armyId }) => armyId)).size !== 2 || result.participants.length !== expected.size) {
    throw new Error('result-binding-conflict')
  }
  for (const participant of result.participants) {
    const { runtimeId, armyId, unitInstanceId, side, hp, maxHp, alive } = participant
    const original = expected.get(runtimeId)

    if (original === undefined || original.armyId !== armyId || original.unitInstanceId !== unitInstanceId || original.side !== side || seen.has(runtimeId) || Number.isFinite(hp) === false || Number.isFinite(maxHp) === false || maxHp <= 0 || hp < 0 || hp > maxHp || alive !== (hp > 0)) {
      throw new Error('invalid-result-participant')
    }
    seen.add(runtimeId)
  }
  if (previous.length > 0) {
    if (previous.length === 2 && previous.every(receipt => receipt.resultFingerprint === fingerprint && binding.armyRevisions.some(({ armyId }) => armyId === receipt.armyId))) {
      return structuredClone(previous)
    }
    throw new Error('settlement-fingerprint-conflict')
  }
  for (const { armyId, rosterRevision, formationRevision } of binding.armyRevisions) {
    const roster = armies[armyId]
    const side = binding.participants.find(participant => participant.armyId === armyId)?.side
    const victory = result.winner === side

    if (roster === undefined || roster.activeBattleId !== result.battleId || roster.revision < rosterRevision || roster.formationRevision !== formationRevision || roster.appliedBattleIds.includes(result.battleId)) {
      throw new Error('stale-battle-or-roster-revision')
    }
    for (const participant of result.participants.filter(participant => participant.armyId === armyId)) {
      const unit = roster.units[participant.unitInstanceId]

      if (unit !== undefined && unit.life !== 'retired') {
        unit.life = participant.alive ? 'alive' : 'dead'
        unit.healthCheckpoint.hp = participant.alive ? unit.healthCheckpoint.maxHp : 0
      } else {
        throw new Error('participant-removed-during-battle')
      }
    }
    for (const unit of Object.values(roster.units)) {
      if (unit.life !== 'retired' && (victory === false || unit.life === 'alive')) {
        unit.life = 'alive'
        unit.healthCheckpoint.hp = unit.healthCheckpoint.maxHp
      }
      unit.admission = 'eligible'
    }
    roster.formationEditable = victory === false
    roster.activeBattleId = null
    roster.revision++
    roster.appliedBattleIds.push(result.battleId)
    receipts.push({ battleId: result.battleId, armyId, resultFingerprint: fingerprint, rosterRevisionAfter: roster.revision })
  }
  // All validation and patch computation precede this synchronous profile commit.
  for (const { armyId } of binding.armyRevisions) {
    Object.assign(profile.armies[armyId]!, armies[armyId])
  }
  profile.receipts = [...profile.receipts, ...receipts]
  return structuredClone(receipts)
}
