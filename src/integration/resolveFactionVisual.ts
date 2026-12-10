import { unitClasses } from '../game/units/unitClasses'
import { type FactionId, type ClassId } from '../game/army/armyTypes'
import { type UnitVisualDefinition } from '../rendering/units/unitVisualDefinition'

type FactionVisualInput = { factionId: FactionId; classId: ClassId; radius: number }

export const resolveFactionVisual = ({ factionId, classId, radius }: FactionVisualInput): UnitVisualDefinition => {
  const palette: Record<ClassId, number> = {
    swordsman: 0xb9c4ce, spearman: 0x79b9e5, pikeman: 0x496db4, axeman: 0xa9825e,
    maceman: 0x9c94a5, archer: 0x83b77b, thrower: 0x8a9b59, 'light-cavalry': 0xd4ad5b,
    'heavy-cavalry': 0xa68137, 'horse-archer': 0x85994d, mage: 0xb27bd4, priest: 0xddd6a2, healer: 0x58b8a6
  }
  const { role } = unitClasses[classId]

  const weapon = classId === 'mage' || classId === 'priest' || classId === 'healer' ? 'staff' : classId.includes('archer') || classId === 'thrower' ? 'bow' : classId === 'pikeman' || classId === 'spearman' ? 'polearm' : classId === 'axeman' ? 'axe' : classId === 'maceman' ? 'mace' : 'blade'

  return { radius, weapon, factionStyle: factionId === 'rus' ? 'rus' : 'horde', color: factionId === 'rus' ? palette[classId] : palette[classId] ^ 0x352b18, mounted: role === 'mounted-melee' || role === 'mounted-ranged' }
}
