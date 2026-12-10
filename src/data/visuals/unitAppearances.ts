type UnitAppearance = { color: number; weapon: 'blade' | 'polearm' | 'axe' | 'mace' | 'bow' | 'staff' }

export const unitAppearances: Record<string, UnitAppearance> = {
    swordsman: { color: 0xb9c4ce, weapon: 'blade' }, spearman: { color: 0x79b9e5, weapon: 'polearm' }, pikeman: { color: 0x496db4, weapon: 'polearm' }, axeman: { color: 0xa9825e, weapon: 'axe' },
    maceman: { color: 0x9c94a5, weapon: 'mace' }, archer: { color: 0x83b77b, weapon: 'bow' }, thrower: { color: 0x8a9b59, weapon: 'bow' }, 'light-cavalry': { color: 0xd4ad5b, weapon: 'blade' },
    'heavy-cavalry': { color: 0xa68137, weapon: 'blade' }, 'horse-archer': { color: 0x85994d, weapon: 'bow' }, mage: { color: 0xb27bd4, weapon: 'staff' }, priest: { color: 0xddd6a2, weapon: 'staff' }, healer: { color: 0x58b8a6, weapon: 'staff' }
  }
