import { createCampaignMission } from '../../game/campaigns/createCampaignMission'
import { type CampaignDefinition } from '../../game/campaigns/campaignTypes'

const firstMission = createCampaignMission({ id: 'border-road', name: 'Дорога к границе', objective: 'Разбить передовые отряды и открыть дорогу к городу.', difficulty: 0, bossName: 'Начальник пограничного дозора' })

// Playtest scenario: two chapters, three missions in each. City capture is the chapter's final boss victory.
export const campaigns: Record<string, CampaignDefinition> = {
  borderlands: {
    id: 'borderlands', version: 4, name: 'Хроники пограничья', allowReformation: true,
    encounters: firstMission.encounters,
    reward: firstMission.reward,
    completionReward: { gold: 150, xp: 150, chests: 2 },
    chapters: [
      {
        id: 'frontier', name: 'Пограничье', objective: 'Взять пограничный город.',
        missions: [
          firstMission,
          createCampaignMission({ id: 'border-camp', name: 'Полевой лагерь', objective: 'Уничтожить полевой лагерь противника.', difficulty: 1, bossName: 'Командир полевого лагеря', fork: true }),
          createCampaignMission({ id: 'border-city', name: 'Пограничный город', objective: 'Разбить гарнизон и взять пограничный город.', difficulty: 2, bossName: 'Комендант пограничного города' })
        ]
      },
      {
        id: 'capital', name: 'Столичный округ', objective: 'Взять главный город и завершить кампанию.',
        missions: [
          createCampaignMission({ id: 'river-crossing', name: 'Переправа', objective: 'Захватить переправу и открыть путь к столице.', difficulty: 3, bossName: 'Хранитель переправы' }),
          createCampaignMission({ id: 'siege-camp', name: 'Осадный лагерь', objective: 'Разбить полевую армию у главного города.', difficulty: 4, bossName: 'Предводитель полевой армии', fork: true }),
          createCampaignMission({ id: 'capital-city', name: 'Главный город', objective: 'Разбить главнокомандующего и взять столицу.', difficulty: 5, bossName: 'Главнокомандующий столицы' })
        ]
      }
    ]
  }
}

export const defaultCampaignId = 'borderlands'
