import { type SimulationView } from '../simulation/observation/simulationView'
import { type BattleSnapshot, type BattleSpeed, type ArmySnapshot } from './battleSessionTypes'

type BattleSnapshotInput = {
  context: SimulationView
  paused: boolean
  speed: BattleSpeed
  debug: boolean
  selectedId: number | null
  selectedGroupId: number | null
  messages: BattleSnapshot['messages']
  counters: BattleSnapshot['diagnostics']
}

export const createBattleSnapshot = ({ context: { units, unitById, battleGroups, elapsed, finished, winner, config: { armySize } }, paused, speed, debug, selectedId, selectedGroupId, messages, counters }: BattleSnapshotInput): BattleSnapshot => {
  const blue: ArmySnapshot = { alive: 0, total: 0, hp: 0, maxHp: 0 }
  const red: ArmySnapshot = { alive: 0, total: 0, hp: 0, maxHp: 0 }
  const unit = selectedId === null ? undefined : unitById.get(selectedId)
  const group = battleGroups.find(candidate => candidate.id === selectedGroupId)

  for (const member of units) {
    const army = member.side === 'blue' ? blue : red

    army.total++
    army.alive += Number(member.alive)
    army.hp += member.hp
    army.maxHp += member.max
  }
  return {
    elapsed, paused, speed, debug, finished,
    winner, armySize, blue, red,
    selectedUnit: unit?.alive ? {
      id: unit.id, kind: unit.kind, side: unit.side, hp: unit.hp, maxHp: unit.max,
      x: unit.x, z: unit.z, alive: unit.alive, targetId: unit.targetId, groupId: unit.groupId,
      routeRemaining: Math.max(0, unit.route.length - unit.routeIndex), visibleHexes: unit.visibleHexes.size,
      nextThinkIn: Math.max(0, unit.nextThinkAt - elapsed), cooldown: unit.cooldown,
      decision: unit.diagnostic.decisionReason, blockReason: unit.diagnostic.movementBlockReason
    } : null,
    selectedGroup: group === undefined ? null : {
      id: group.id, side: group.side, total: group.memberIds.length,
      alive: group.memberIds.filter(id => unitById.get(id)?.alive).length,
      anchor: { ...group.anchor },
      bounds: { ...group.pos, width: group.size.x, height: group.size.y, depth: group.size.z },
      engaged: group.engaged, contactRatio: group.contactRatio,
      combatMemory: Math.max(0, group.combatUntil - elapsed),
      members: group.memberIds.flatMap(id => {
        const member = unitById.get(id)

        return member === undefined ? [] : [{ id, kind: member.kind, alive: member.alive }]
      })
    },
    groups: battleGroups.map(({ id, side }) => ({ id, side })),
    diagnostics: { ...counters }, messages: [...messages]
  }
}
