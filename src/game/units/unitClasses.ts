import { type UnitClassDefinition } from '../catalogTypes'

const definitions = {
  'swordsman': { id: 'swordsman', name: 'Мечник', role: 'melee', technicalKind: 'infantry', behaviorId: 'infantry', visualId: 'swordsman', requiredCapabilities: ['physical-damage'] },
  'spearman': { id: 'spearman', name: 'Копейщик', role: 'melee', technicalKind: 'spearman', behaviorId: 'spearman', visualId: 'spearman', requiredCapabilities: ['physical-damage'] },
  'pikeman': { id: 'pikeman', contactPush: 1.15, name: 'Пикинёр', role: 'melee', technicalKind: 'spearman', behaviorId: 'spearman', visualId: 'pikeman', requiredCapabilities: ['physical-damage', 'contact-knockback'] },
  'axeman': { id: 'axeman', name: 'Топорник', role: 'melee', technicalKind: 'infantry', behaviorId: 'infantry', visualId: 'axeman', requiredCapabilities: ['physical-damage'] },
  'maceman': { id: 'maceman', name: 'Булавник', role: 'melee', technicalKind: 'infantry', behaviorId: 'infantry', visualId: 'maceman', requiredCapabilities: ['physical-damage'] },
  'archer': { id: 'archer', name: 'Лучник', role: 'ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'archer', requiredCapabilities: ['physical-damage'] },
  'thrower': { id: 'thrower', name: 'Метатель', role: 'ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'thrower', requiredCapabilities: ['physical-damage'] },
  'light-cavalry': { id: 'light-cavalry', contactPush: 1.45, name: 'Лёгкий всадник', role: 'mounted-melee', technicalKind: 'cavalry', behaviorId: 'cavalry', visualId: 'light-cavalry', requiredCapabilities: ['physical-damage', 'contact-knockback'] },
  'heavy-cavalry': { id: 'heavy-cavalry', contactPush: 1.45, name: 'Тяжёлый всадник', role: 'mounted-melee', technicalKind: 'cavalry', behaviorId: 'cavalry', visualId: 'heavy-cavalry', requiredCapabilities: ['physical-damage', 'contact-knockback'] },
  'horse-archer': { id: 'horse-archer', name: 'Конный лучник', role: 'mounted-ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'horse-archer', requiredCapabilities: ['physical-damage'] },
  'mage': { id: 'mage', name: 'Маг', role: 'ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'mage', requiredCapabilities: ['magic-damage'] },
  'priest': { id: 'priest', name: 'Священник', role: 'ranged', technicalKind: 'archer', behaviorId: 'archer', visualId: 'priest', requiredCapabilities: ['magic-damage'] },
  'healer': { id: 'healer', name: 'Лекарь', role: 'support', technicalKind: 'healer', behaviorId: 'healer', visualId: 'healer', requiredCapabilities: ['physical-damage', 'healing'] },
} satisfies Record<string, UnitClassDefinition>

export const unitClasses: Record<keyof typeof definitions, UnitClassDefinition> = definitions
