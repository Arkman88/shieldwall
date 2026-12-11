import { type CampaignDefinition } from '../../game/campaigns/campaignTypes'

// Most expeditions are linear. Only the choice variant exposes a fork; every route has five battles.
export const legacyTacticalCampaign: CampaignDefinition = {
    id: 'borderlands', version: 3, name: 'Наследие человечества', allowReformation: true,
    routeVariants: [
      { id: 'archers-road', nextEncounterOverrides: { vanguard: ['archers-first'] } },
      { id: 'crossroads', nextEncounterOverrides: {} },
      { id: 'cavalry-road', nextEncounterOverrides: { vanguard: ['cavalry-first'] } }
    ],
    encounters: [
      {
        id: 'vanguard', name: 'Охрана периметра', kind: 'battle', enemyFaction: 'opponent', nextEncounterIds: ['archers-first', 'cavalry-first'],
        description: 'Импульсные перехватчики держат центр, тяжёлые штурмовики наступают справа.',
        tacticalHint: 'Сравните плотный фронт с широким строем. Стрелкам нужна защита до сближения.',
        groups: [
          { classId: 'spearman', count: 3, growthPerCampaign: 1, placement: { anchor: { x: -10, z: 0 }, columns: 3, gapMeters: .4 } },
          { classId: 'axeman', count: 2, growthPerCampaign: 1, placement: { anchor: { x: -12, z: 6 }, columns: 2, gapMeters: .4 } }
        ],
        arena: { x: 52, z: 25 }, reward: { gold: 15, firstVictoryGold: 30 }
      },
      {
        id: 'archers-first', name: 'Стрелковый заслон', kind: 'battle', enemyFaction: 'opponent', nextEncounterIds: ['cavalry-second'],
        description: 'Дальнобойные платформы прикрыты импульсными перехватчиками.',
        tacticalHint: 'Фронт связывает прикрытие, быстрый отряд заходит с края. Проверьте, кто доберётся до дальнобойных платформ первым.',
        groups: [
          { classId: 'spearman', count: 3, growthPerCampaign: 1, placement: { anchor: { x: -9, z: 0 }, columns: 3, gapMeters: .5 } },
          { classId: 'archer', count: 5, growthPerCampaign: 1, placement: { anchor: { x: -17, z: 0 }, columns: 5, gapMeters: .5 } }
        ],
        arena: { x: 52, z: 25 }, reward: { gold: 20, firstVictoryGold: 30 }
      },
      {
        id: 'cavalry-first', name: 'Прорыв мобильных мехов', kind: 'battle', enemyFaction: 'opponent', nextEncounterIds: ['archers-second'],
        description: 'Две группы мобильных мехов сближаются быстрее контактных платформ.',
        tacticalHint: 'Защитите фланги и отведите уязвимые машины от направления удара. Перехватчики и плотный строй могут принять первый контакт.',
        groups: [
          { classId: 'light-cavalry', count: 2, growthPerCampaign: 1, placement: { anchor: { x: -12, z: -8 }, columns: 2, gapMeters: .5 } },
          { classId: 'light-cavalry', count: 2, growthPerCampaign: 1, placement: { anchor: { x: -12, z: 8 }, columns: 2, gapMeters: .5 } },
          { classId: 'spearman', count: 2, growthPerCampaign: 1, placement: { anchor: { x: -15, z: 0 }, columns: 2, gapMeters: .4 } }
        ],
        arena: { x: 52, z: 25 }, reward: { gold: 20, firstVictoryGold: 30 }
      },
      {
        id: 'cavalry-second', name: 'Прорыв мобильных мехов', kind: 'battle', enemyFaction: 'opponent', nextEncounterIds: ['support'],
        description: 'Усиленные рейдовые мехи атакуют с двух флангов. Их шасси быстрее штатных, первый удар усилен; контактные платформы прикрывают центр.',
        tacticalHint: 'Следите за временем жизни огневых платформ. Перенос прикрытия на края может быть полезнее ещё одного отряда урона.',
        groups: [
          { classId: 'light-cavalry', count: 4, growthPerCampaign: 1, modifiers: [{ id: 'raider-health', stat: 'hp', operation: 'multiply', value: 2.2 }, { id: 'raider-speed', stat: 'speed', operation: 'multiply', value: 1.2 }, { id: 'raider-charge', stat: 'firstAttackBonus', operation: 'add', value: .5 }], placement: { anchor: { x: -12, z: -8 }, columns: 3, gapMeters: .5 } },
          { classId: 'light-cavalry', count: 4, growthPerCampaign: 1, modifiers: [{ id: 'raider-health', stat: 'hp', operation: 'multiply', value: 2.2 }, { id: 'raider-speed', stat: 'speed', operation: 'multiply', value: 1.2 }, { id: 'raider-charge', stat: 'firstAttackBonus', operation: 'add', value: .5 }], placement: { anchor: { x: -12, z: 8 }, columns: 3, gapMeters: .5 } },
          { classId: 'spearman', count: 2, growthPerCampaign: 1, placement: { anchor: { x: -15, z: 0 }, columns: 2, gapMeters: .4 } }
        ],
        arena: { x: 52, z: 25 }, reward: { gold: 25, firstVictoryGold: 30 }
      },
      {
        id: 'archers-second', name: 'Стрелковый заслон', kind: 'battle', enemyFaction: 'opponent', nextEncounterIds: ['support'],
        description: 'Усиленная огневая линия за импульсными перехватчиками.',
        tacticalHint: 'Распределите угрозу между фронтом и краем. Сравните потери при сближении с результатом огневых платформой дуэли.',
        groups: [
          { classId: 'spearman', count: 4, growthPerCampaign: 1, placement: { anchor: { x: -9, z: 0 }, columns: 4, gapMeters: .5 } },
          { classId: 'archer', count: 6, growthPerCampaign: 1, placement: { anchor: { x: -17, z: 0 }, columns: 6, gapMeters: .5 } }
        ],
        arena: { x: 52, z: 25 }, reward: { gold: 25, firstVictoryGold: 30 }
      },
      {
        id: 'support', name: 'Отряд поддержки', kind: 'elite', enemyFaction: 'opponent', nextEncounterIds: ['warlord'],
        description: 'Два ремонтных дрона восстанавливают корпуса контактных платформ.',
        tacticalHint: 'Затяжной обмен выгоден противнику. Попробуйте обойти фронт или быстро сосредоточить урон на одном участке.',
        groups: [
          { classId: 'spearman', count: 5, growthPerCampaign: 1, placement: { anchor: { x: -10, z: 0 }, columns: 5, gapMeters: .5 } },
          { classId: 'axeman', count: 3, growthPerCampaign: 1, placement: { anchor: { x: -12, z: 7 }, columns: 3, gapMeters: .4 } },
          { classId: 'healer', count: 2, growthPerCampaign: 0, placement: { anchor: { x: -17, z: 0 }, columns: 2, gapMeters: .5 } }
        ],
        arena: { x: 52, z: 25 }, reward: { gold: 30, firstVictoryGold: 35 }
      },
      {
        id: 'warlord', name: 'Автономный контроллер', kind: 'boss', enemyFaction: 'opponent', nextEncounterIds: [],
        description: 'Контроллер ведёт смешанный боевой парк. При половине целостности корпуса он один раз усиливает свой урон и на пять секунд повышает броню ближайших союзников.',
        tacticalHint: 'Решите, кого устранить первым: контроллер, огневые платформы или ремонтный дрон. Защитная фаза короткая — подготовьте прикрытие для затяжного боя.',
        groups: [
          {
            classId: 'spearman', count: 1, growthPerCampaign: 0, boss: true,
            placement: { anchor: { x: -10, z: 0 }, columns: 1, gapMeters: .5 },
            modifiers: [{ id: 'warlord-health', stat: 'hp', operation: 'multiply', value: 3 }, { id: 'warlord-damage', stat: 'dmg', operation: 'multiply', value: 1.3 }],
            leaderAbilities: [
              { id: 'warlord-rage', trigger: 'health-below', healthRatio: .5, once: true, cooldownSeconds: 1, target: 'self', range: 0, maxTargets: 1,
                effects: [{ type: 'stat', stat: 'dmg', operation: 'multiply', value: 1.25, durationSeconds: 5 }] },
              { id: 'warlord-guard', trigger: 'health-below', healthRatio: .5, once: true, cooldownSeconds: 1, target: 'allies', range: 8, maxTargets: 6,
                effects: [{ type: 'stat', stat: 'armor', operation: 'multiply', value: 1.3, durationSeconds: 5 }] }
            ]
          },
          { classId: 'spearman', count: 4, growthPerCampaign: 1, placement: { anchor: { x: -12, z: -5 }, columns: 4, gapMeters: .4 } },
          { classId: 'axeman', count: 3, growthPerCampaign: 1, placement: { anchor: { x: -12, z: 5 }, columns: 3, gapMeters: .4 } },
          { classId: 'archer', count: 4, growthPerCampaign: 1, placement: { anchor: { x: -18, z: -5 }, columns: 4, gapMeters: .5 } },
          { classId: 'healer', count: 1, growthPerCampaign: 0, placement: { anchor: { x: -18, z: 4 }, columns: 1, gapMeters: .5 } }
        ],
        arena: { x: 52, z: 25 }, reward: { gold: 40, firstVictoryGold: 50 }
      }
    ],
    reward: { gold: 80, xp: 80, chests: 1 }
}

