import { type UnitClassDefinition } from '../catalogTypes'

const definitions = {
  'swordsman': { id: 'swordsman', name: 'Штурмовая платформа', role: 'melee', technicalKind: 'infantry', behaviorId: 'infantry', visualId: 'swordsman', requiredCapabilities: ['physical-damage'] },
  'spearman': { id: 'spearman', name: 'Импульсный перехватчик', role: 'melee', technicalKind: 'spearman', behaviorId: 'spearman', visualId: 'spearman', requiredCapabilities: ['physical-damage'] },
  'pikeman': { id: 'pikeman', contactPush: 1.15, name: 'Противотанковая платформа', role: 'melee', technicalKind: 'spearman', behaviorId: 'spearman', visualId: 'pikeman', requiredCapabilities: ['physical-damage', 'contact-knockback'] },
  'axeman': { id: 'axeman', name: 'Тяжёлый штурмовик', role: 'melee', technicalKind: 'infantry', behaviorId: 'infantry', visualId: 'axeman', requiredCapabilities: ['physical-damage'] },
  'maceman': { id: 'maceman', name: 'Ударная платформа', role: 'melee', technicalKind: 'infantry', behaviorId: 'infantry', visualId: 'maceman', requiredCapabilities: ['physical-damage'] },
  'archer': { id: 'archer', name: 'Дальнобойная платформа', role: 'ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'archer', requiredCapabilities: ['physical-damage'] },
  'thrower': { id: 'thrower', name: 'Ракетная платформа', role: 'ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'thrower', requiredCapabilities: ['physical-damage'] },
  'light-cavalry': { id: 'light-cavalry', contactPush: 1.45, name: 'Мобильный мех', role: 'mounted-melee', technicalKind: 'cavalry', behaviorId: 'cavalry', visualId: 'light-cavalry', requiredCapabilities: ['physical-damage', 'contact-knockback'] },
  'heavy-cavalry': { id: 'heavy-cavalry', contactPush: 1.45, name: 'Тяжёлый шагающий мех', role: 'mounted-melee', technicalKind: 'cavalry', behaviorId: 'cavalry', visualId: 'heavy-cavalry', requiredCapabilities: ['physical-damage', 'contact-knockback'] },
  'horse-archer': { id: 'horse-archer', name: 'Мобильная огневая платформа', role: 'mounted-ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'horse-archer', requiredCapabilities: ['physical-damage'] },
  'mage': { id: 'mage', name: 'Энергетическая платформа', role: 'ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'mage', requiredCapabilities: ['magic-damage'] },
  'priest': { id: 'priest', name: 'Командная машина', role: 'ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'priest', requiredCapabilities: ['magic-damage'] },
  'healer': { id: 'healer', name: 'Ремонтный дрон', role: 'support', technicalKind: 'healer', behaviorId: 'healer', visualId: 'healer', requiredCapabilities: ['physical-damage', 'healing'] },
} satisfies Record<string, UnitClassDefinition>

export const unitClasses: Record<keyof typeof definitions, UnitClassDefinition> = definitions
