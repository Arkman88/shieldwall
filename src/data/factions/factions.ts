import corporations from '../corporations/corporations.json'
import { type unitClasses } from '../../game/units/unitClasses'
import { type FactionDefinition } from '../../game/catalogTypes'

export const sourceRuleApprovals = { 'UNIT-001': 'approved', 'UNIT-002': 'approved', 'UNIT-003': 'approved', 'UNIT-004': 'approved', 'UNIT-005': 'approved', 'UNIT-006': 'approved', 'UNIT-007': 'approved', 'UNIT-008': 'proposed' } as const

// Ключи units и classId — технические боевые роли существующей симуляции.
// id и name определяют актуальную корпоративную машину.
const definitions = {
  nvidra: {
    id: 'nvidra',
    corporationId: 'nvidra',
    name: corporations.nvidra.name,
    description: corporations.nvidra.description,
    features: [],
    economyEffects: [],
    combatModifiers: [],
    modifierValuesStatus: 'unconfirmed',
    contentStatus: 'draft',
    visualId: 'nvidra',
    units: {
      'swordsman': {
        'id': 'nvidra:assault-platform',
        'progressionStats': {
          'strength': 12,
          'agility': 9,
          'luck': 5,
          'blockChance': 0.15,
          'blockReduction': 0.35
        },
        'factionId': 'nvidra',
        'classId': 'swordsman',
        'name': 'NV · Штурмовая платформа',
        'description': 'Контактное вооружение и фронтальная броня.',
        'rarity': 'uncommon',
        'baseStats': {
          'hp': 150,
          'dmg': 15,
          'magicDmg': 0,
          'armor': 35,
          'magicResistance': 10,
          'rate': 0.9090909090909091,
          'range': 1.2,
          'speed': 2.2,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'swordsman',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Штурмовая платформа',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'spearman': {
        'id': 'nvidra:impulse-interceptor',
        'progressionStats': {
          'strength': 9,
          'agility': 10,
          'luck': 4
        },
        'factionId': 'nvidra',
        'classId': 'spearman',
        'name': 'NV · Импульсный перехватчик',
        'description': 'Удлинённый контактный модуль сдерживает фронт противника.',
        'rarity': 'common',
        'baseStats': {
          'hp': 100,
          'dmg': 12,
          'magicDmg': 0,
          'armor': 15,
          'magicResistance': 5,
          'rate': 1,
          'range': 1.8,
          'speed': 2.5,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'spearman',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Импульсный перехватчик',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'pikeman': {
        'id': 'nvidra:anti-armor-platform',
        'progressionStats': {
          'strength': 13,
          'agility': 7,
          'luck': 4
        },
        'factionId': 'nvidra',
        'classId': 'pikeman',
        'name': 'NV · Противотанковая платформа',
        'description': 'Длинный пробойник и силовые упоры для ближнего боя.',
        'rarity': 'rare',
        'baseStats': {
          'hp': 120,
          'dmg': 20,
          'magicDmg': 0,
          'armor': 20,
          'magicResistance': 5,
          'rate': 1.4285714285714286,
          'range': 3,
          'speed': 1.9,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'pikeman',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Противотанковая платформа',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'axeman': {
        'id': 'nvidra:heavy-assault',
        'progressionStats': {
          'strength': 15,
          'agility': 8,
          'luck': 5
        },
        'factionId': 'nvidra',
        'classId': 'axeman',
        'name': 'NV · Тяжёлый штурмовик',
        'description': 'Механический резак для прорыва брони.',
        'rarity': 'uncommon',
        'baseStats': {
          'hp': 110,
          'dmg': 28,
          'magicDmg': 0,
          'armor': 10,
          'magicResistance': 5,
          'rate': 1.25,
          'range': 1.4,
          'speed': 2.4,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'axeman',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Тяжёлый штурмовик',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'archer': {
        'id': 'nvidra:long-range-platform',
        'progressionStats': {
          'strength': 7,
          'agility': 14,
          'luck': 6
        },
        'factionId': 'nvidra',
        'classId': 'archer',
        'name': 'NV · Боевая турель',
        'description': 'Кинетическое вооружение для огня из тыла.',
        'rarity': 'common',
        'baseStats': {
          'hp': 60,
          'dmg': 10,
          'magicDmg': 0,
          'armor': 5,
          'magicResistance': 5,
          'rate': 1.25,
          'range': 12,
          'speed': 2.3,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'archer',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Боевая турель',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'light-cavalry': {
        'id': 'nvidra:mobile-mech',
        'progressionStats': {
          'strength': 12,
          'agility': 13,
          'luck': 5
        },
        'factionId': 'nvidra',
        'classId': 'light-cavalry',
        'name': 'NV · Мех-паук',
        'description': 'Быстрое шасси для фланговых атак.',
        'rarity': 'rare',
        'baseStats': {
          'hp': 140,
          'dmg': 18,
          'magicDmg': 0,
          'armor': 15,
          'magicResistance': 5,
          'rate': 0.8333333333333334,
          'range': 1.8,
          'speed': 4.5,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'light-cavalry',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Мех-паук',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'heavy-cavalry': {
        'id': 'nvidra:heavy-mech',
        'progressionStats': {
          'strength': 17,
          'agility': 6,
          'luck': 5,
          'blockChance': 0.12,
          'blockReduction': 0.4
        },
        'factionId': 'nvidra',
        'classId': 'heavy-cavalry',
        'name': 'NV · Тяжёлый шагающий мех',
        'description': 'Усиленная ходовая и броня для прорыва.',
        'rarity': 'epic',
        'baseStats': {
          'hp': 220,
          'dmg': 35,
          'magicDmg': 0,
          'armor': 45,
          'magicResistance': 10,
          'rate': 1.4285714285714286,
          'range': 2,
          'speed': 3.5,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'heavy-cavalry',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Тяжёлый шагающий мех',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'mage': {
        'id': 'nvidra:energy-platform',
        'progressionStats': {
          'strength': 3,
          'agility': 7,
          'luck': 10,
          'reflectionChance': 0.08,
          'reflectionRatio': 0.15
        },
        'factionId': 'nvidra',
        'classId': 'mage',
        'name': 'NV · Энергетическая платформа',
        'description': 'Энергетическое вооружение и отражающие контуры.',
        'rarity': 'legendary',
        'baseStats': {
          'hp': 65,
          'dmg': 0,
          'magicDmg': 45,
          'armor': 5,
          'magicResistance': 30,
          'rate': 2,
          'range': 10,
          'speed': 2,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'mage',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Энергетическая платформа',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'priest': {
        'id': 'nvidra:command-machine',
        'progressionStats': {
          'strength': 4,
          'agility': 8,
          'luck': 9,
          'reflectionChance': 0.12,
          'reflectionRatio': 0.2
        },
        'factionId': 'nvidra',
        'classId': 'priest',
        'name': 'NV · Командная машина',
        'description': 'Энергетический модуль и защитные контуры.',
        'rarity': 'epic',
        'baseStats': {
          'hp': 90,
          'dmg': 0,
          'magicDmg': 8,
          'armor': 10,
          'magicResistance': 35,
          'rate': 1.4285714285714286,
          'range': 6,
          'speed': 2,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'priest',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Командная машина',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'healer': {
        'id': 'nvidra:repair-drone',
        'progressionStats': {
          'strength': 3,
          'agility': 8,
          'luck': 7
        },
        'factionId': 'nvidra',
        'classId': 'healer',
        'name': 'NV · Ремонтный дрон',
        'description': 'Восстанавливает целостность союзных машин.',
        'rarity': 'rare',
        'baseStats': {
          'hp': 70,
          'dmg': 4,
          'magicDmg': 0,
          'armor': 5,
          'magicResistance': 20,
          'rate': 1.6666666666666667,
          'range': 1.2,
          'speed': 2.3,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 10,
          'healRange': 8,
          'healRate': 1
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'healer',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'NVIDRA',
          'row': 'NV · Ремонтный дрон',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      }
    }
  },
  indeks: {
    id: 'indeks',
    corporationId: 'indeks',
    name: corporations.indeks.name,
    description: corporations.indeks.description,
    features: [],
    economyEffects: [],
    combatModifiers: [],
    modifierValuesStatus: 'unconfirmed',
    contentStatus: 'draft',
    visualId: 'indeks',
    units: {
      'spearman': {
        'id': 'indeks:proboy',
        'progressionStats': {
          'strength': 8,
          'agility': 12,
          'luck': 4
        },
        'factionId': 'indeks',
        'classId': 'spearman',
        'name': 'Пробой',
        'description': 'Узкая колёсная платформа с длинным гидравлическим пробойником и передними упорами.',
        'rarity': 'common',
        'baseStats': {
          'hp': 90,
          'dmg': 12,
          'magicDmg': 0,
          'armor': 13,
          'magicResistance': 5,
          'rate': 1,
          'range': 1.8,
          'speed': 2.62,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'spearman',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Пробой',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'axeman': {
        'id': 'indeks:rezak',
        'progressionStats': {
          'strength': 14,
          'agility': 10,
          'luck': 5
        },
        'factionId': 'indeks',
        'classId': 'axeman',
        'name': 'Резак',
        'description': 'Асимметричная гусеничная машина с тяжёлым режущим манипулятором.',
        'rarity': 'uncommon',
        'baseStats': {
          'hp': 99,
          'dmg': 28,
          'magicDmg': 0,
          'armor': 8,
          'magicResistance': 5,
          'rate': 1.25,
          'range': 1.4,
          'speed': 2.52,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'axeman',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Резак',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'maceman': {
        'id': 'indeks:molot',
        'progressionStats': {
          'strength': 14,
          'agility': 8,
          'luck': 6,
          'blockChance': 0.08,
          'blockReduction': 0.25
        },
        'factionId': 'indeks',
        'classId': 'maceman',
        'name': 'Молот',
        'description': 'Широкая четырёхопорная машина с вертикальным ударным поршнем.',
        'rarity': 'uncommon',
        'baseStats': {
          'hp': 117,
          'dmg': 24,
          'magicDmg': 0,
          'armor': 21,
          'magicResistance': 5,
          'rate': 1.25,
          'range': 1.3,
          'speed': 2.21,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'maceman',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Молот',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'archer': {
        'id': 'indeks:pritsel',
        'progressionStats': {
          'strength': 7,
          'agility': 15,
          'luck': 6
        },
        'factionId': 'indeks',
        'classId': 'archer',
        'name': 'Прицел',
        'description': 'Низкое длинное шасси с вынесенной стрелковой установкой и простой оптикой.',
        'rarity': 'uncommon',
        'baseStats': {
          'hp': 57,
          'dmg': 10,
          'magicDmg': 0,
          'armor': 5,
          'magicResistance': 5,
          'rate': 1.1904761904761905,
          'range': 12,
          'speed': 2.42,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'archer',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Прицел',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'thrower': {
        'id': 'indeks:kasseta',
        'progressionStats': {
          'strength': 11,
          'agility': 12,
          'luck': 5
        },
        'factionId': 'indeks',
        'classId': 'thrower',
        'name': 'Кассета',
        'description': 'Приземистая гусеничная машина с наклонным пакетом ракетных направляющих.',
        'rarity': 'common',
        'baseStats': {
          'hp': 76,
          'dmg': 18,
          'magicDmg': 0,
          'armor': 10,
          'magicResistance': 5,
          'rate': 1.1904761904761905,
          'range': 7,
          'speed': 2.94,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'thrower',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Кассета',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'light-cavalry': {
        'id': 'indeks:ryvok',
        'progressionStats': {
          'strength': 11,
          'agility': 16,
          'luck': 6
        },
        'factionId': 'indeks',
        'classId': 'light-cavalry',
        'name': 'Рывок',
        'description': 'Облегчённое шестиколёсное шасси с клиновидным носом и контактным инструментом.',
        'rarity': 'common',
        'baseStats': {
          'hp': 133,
          'dmg': 19,
          'magicDmg': 0,
          'armor': 14,
          'magicResistance': 5,
          'rate': 0.7936507936507936,
          'range': 1.8,
          'speed': 4.86,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'light-cavalry',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Рывок',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'heavy-cavalry': {
        'id': 'indeks:taran',
        'progressionStats': {
          'strength': 16,
          'agility': 8,
          'luck': 5,
          'blockChance': 0.1,
          'blockReduction': 0.35
        },
        'factionId': 'indeks',
        'classId': 'heavy-cavalry',
        'name': 'Таран',
        'description': 'Тяжёлый двухгусеничный корпус с массивной передней плитой и коротким ударным механизмом.',
        'rarity': 'epic',
        'baseStats': {
          'hp': 209,
          'dmg': 37,
          'magicDmg': 0,
          'armor': 40,
          'magicResistance': 10,
          'rate': 1.36986301369863,
          'range': 2,
          'speed': 3.78,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'heavy-cavalry',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Таран',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'horse-archer': {
        'id': 'indeks:kochevnik',
        'progressionStats': {
          'strength': 9,
          'agility': 17,
          'luck': 7
        },
        'factionId': 'indeks',
        'classId': 'horse-archer',
        'name': 'Кочевник',
        'description': 'Сочленённая колёсная платформа с компактным поворотным вооружением.',
        'rarity': 'uncommon',
        'baseStats': {
          'hp': 104,
          'dmg': 15,
          'magicDmg': 0,
          'armor': 9,
          'magicResistance': 5,
          'rate': 1.0526315789473684,
          'range': 10,
          'speed': 4.54,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'horse-archer',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Кочевник',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'mage': {
        'id': 'indeks:gorn',
        'progressionStats': {
          'strength': 3,
          'agility': 8,
          'luck': 10,
          'reflectionChance': 0.08,
          'reflectionRatio': 0.15
        },
        'factionId': 'indeks',
        'classId': 'mage',
        'name': 'Горн',
        'description': 'Огнемётная машина с защищёнными топливными ёмкостями. Термическое вооружение использует существующий энергетический канал урона.',
        'rarity': 'legendary',
        'baseStats': {
          'hp': 65,
          'dmg': 0,
          'magicDmg': 45,
          'armor': 5,
          'magicResistance': 30,
          'rate': 2,
          'range': 10,
          'speed': 2.06,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 0
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'mage',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Горн',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      },
      'healer': {
        'id': 'indeks:latka',
        'progressionStats': {
          'strength': 3,
          'agility': 9,
          'luck': 7
        },
        'factionId': 'indeks',
        'classId': 'healer',
        'name': 'Латка',
        'description': 'Небольшая сервисная машина с двумя ремонтными руками, инструментальными ящиками и сварочным оборудованием.',
        'rarity': 'rare',
        'baseStats': {
          'hp': 70,
          'dmg': 4,
          'magicDmg': 0,
          'armor': 5,
          'magicResistance': 20,
          'rate': 1.6666666666666667,
          'range': 1.2,
          'speed': 2.37,
          'critChance': 0.05,
          'critMultiplier': 1.5,
          'heal': 10,
          'healRange': 8,
          'healRate': 1
        },
        'unresolvedStats': [
          'radius',
          'vision'
        ],
        'visualId': 'healer',
        'source': {
          'document': 'docs/UNITS.md',
          'section': 'ИНДЕКС',
          'row': 'Латка',
          'ruleIds': [],
          'approval': 'unmapped'
        }
      }
    }
  }
} satisfies Record<string, FactionDefinition<keyof typeof unitClasses>>

export const factions: Record<keyof typeof definitions, FactionDefinition<keyof typeof unitClasses>> = definitions

export const defaultFactionId: keyof typeof factions = 'nvidra'
