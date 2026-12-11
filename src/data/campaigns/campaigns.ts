import { createCampaignMission } from '../../game/campaigns/createCampaignMission'
import { type CampaignDefinition } from '../../game/campaigns/campaignTypes'

const firstMission = createCampaignMission({ id: 'border-road', mapId: 'border-road', name: 'Заброшенная магистраль', objective: 'Отключить передовые платформы и открыть путь к промышленной зоне.', difficulty: 0, bossName: 'Контроллер периметра' })

// Playtest scenario: two chapters, three missions in each. City capture is the chapter's final boss victory.
export const campaigns: Record<string, CampaignDefinition> = {
  borderlands: {
    id: 'borderlands', version: 5, name: 'Наследие человечества', allowReformation: true,
    encounters: firstMission.encounters,
    reward: firstMission.reward,
    completionReward: { gold: 150, xp: 150, chests: 2 },
    chapters: [
      {
        id: 'frontier', name: 'Промышленный пояс', objective: 'Взять под контроль заводской узел.',
        missions: [
          firstMission,
          createCampaignMission({ id: 'border-camp', mapId: 'border-camp', name: 'Сборочный комплекс', objective: 'Вывести из строя сборочный комплекс противника.', difficulty: 1, bossName: 'Производственный надсмотрщик' }),
          createCampaignMission({ id: 'border-city', mapId: 'border-city', name: 'Заводской узел', objective: 'Отключить охранные машины и захватить заводской узел.', difficulty: 2, bossName: 'Ядро заводской охраны' })
        ]
      },
      {
        id: 'capital', name: 'Сеть дата-центров', objective: 'Подчинить центральный дата-центр и завершить операцию.',
        missions: [
          createCampaignMission({ id: 'river-crossing', mapId: 'river-crossing', name: 'Энергетический мост', objective: 'Захватить энергомост и открыть путь к центральному узлу.', difficulty: 3, bossName: 'Контроллер энергомоста' }),
          createCampaignMission({ id: 'siege-camp', mapId: 'siege-camp', name: 'Военный комплекс', objective: 'Отключить ударный парк у центрального дата-центра.', difficulty: 4, bossName: 'Тактический супервайзер' }),
          createCampaignMission({ id: 'capital-city', mapId: 'capital-city', name: 'Центральный дата-центр', objective: 'Отключить защитное ядро и захватить центральный дата-центр.', difficulty: 5, bossName: 'Автономное защитное ядро' })
        ]
      }
    ]
  }
}

export const defaultCampaignId = 'borderlands'
