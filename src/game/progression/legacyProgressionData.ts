// Frozen v1 migration data. Never update this snapshot when balancing current content.
export const legacyProgressionData = {
  "config": {
    "status": "playtest",
    "source": "Progression specification; docs/GAME_MECHANICS.md HERO/ECO/REC/START",
    "startingChests": 3,
    "chestBasePrice": 20,
    "chestPriceIncrease": 10,
    "cards": 3,
    "xpBase": 30,
    "xpPerLevel": 20,
    "killGold": 10,
    "killXp": 15,
    "victoryGold": 15,
    "firstVictoryGold": 30,
    "campaignGold": 60,
    "campaignXp": 60,
    "campaignChests": 1,
    "encountersPerCampaign": 3,
    "encounterClasses": [
      [
        "spearman"
      ],
      [
        "spearman",
        "archer"
      ],
      [
        "spearman",
        "axeman",
        "archer"
      ]
    ],
    "enemyBaseCount": 2,
    "enemyCampaignGrowth": 1,
    "enemyEncounterGrowth": 1,
    "arena": {
      "x": 52,
      "z": 25
    },
    "formation": {
      "originX": -17,
      "rowDepth": 9,
      "lanes": 5,
      "laneSpacing": 7,
      "gapMeters": 0.3
    },
    "rarityWeights": {
      "common": 50,
      "uncommon": 30,
      "rare": 14,
      "epic": 5,
      "legendary": 1
    },
    "recruitCounts": {
      "common": 4,
      "uncommon": 3,
      "rare": 2,
      "epic": 1,
      "legendary": 1
    },
    "levelRarityBonus": 0.03
  },
  "pools": {
    "rus": [
      {
        "classId": "swordsman",
        "rarity": "uncommon"
      },
      {
        "classId": "spearman",
        "rarity": "common"
      },
      {
        "classId": "pikeman",
        "rarity": "rare"
      },
      {
        "classId": "axeman",
        "rarity": "uncommon"
      },
      {
        "classId": "archer",
        "rarity": "common"
      },
      {
        "classId": "light-cavalry",
        "rarity": "rare"
      },
      {
        "classId": "heavy-cavalry",
        "rarity": "epic"
      },
      {
        "classId": "mage",
        "rarity": "legendary"
      },
      {
        "classId": "priest",
        "rarity": "epic"
      },
      {
        "classId": "healer",
        "rarity": "rare"
      }
    ],
    "mongol-horde": [
      {
        "classId": "spearman",
        "rarity": "common"
      },
      {
        "classId": "axeman",
        "rarity": "uncommon"
      },
      {
        "classId": "maceman",
        "rarity": "uncommon"
      },
      {
        "classId": "archer",
        "rarity": "uncommon"
      },
      {
        "classId": "thrower",
        "rarity": "common"
      },
      {
        "classId": "light-cavalry",
        "rarity": "common"
      },
      {
        "classId": "heavy-cavalry",
        "rarity": "epic"
      },
      {
        "classId": "horse-archer",
        "rarity": "uncommon"
      },
      {
        "classId": "mage",
        "rarity": "legendary"
      },
      {
        "classId": "healer",
        "rarity": "rare"
      }
    ]
  }
} as const

export const legacyCampaign = {
  "id": "borderlands",
  "version": 1,
  "name": "Хроники пограничья",
  "encounters": [
    {
      "id": "vanguard",
      "name": "Передовой отряд",
      "kind": "battle",
      "enemyFaction": "opponent",
      "groups": [
        {
          "classId": "spearman",
          "count": 2,
          "growthPerCampaign": 1
        }
      ],
      "arena": {
        "x": 52,
        "z": 25
      },
      "reward": {
        "gold": 15,
        "firstVictoryGold": 30
      }
    },
    {
      "id": "archer-line",
      "name": "Стрелковый заслон",
      "kind": "battle",
      "enemyFaction": "player",
      "groups": [
        {
          "classId": "spearman",
          "count": 3,
          "growthPerCampaign": 1
        },
        {
          "classId": "archer",
          "count": 3,
          "growthPerCampaign": 1
        }
      ],
      "arena": {
        "x": 52,
        "z": 25
      },
      "reward": {
        "gold": 15,
        "firstVictoryGold": 30
      }
    },
    {
      "id": "warlord",
      "name": "Предводитель пограничья",
      "kind": "boss",
      "enemyFaction": "opponent",
      "groups": [
        {
          "classId": "spearman",
          "count": 4,
          "growthPerCampaign": 1,
          "leaderAbilities": [
            {
              "id": "warlord-last-stand",
              "trigger": "health-below",
              "healthRatio": 0.5,
              "once": true,
              "cooldownSeconds": 1,
              "target": "self",
              "range": 0,
              "maxTargets": 1,
              "effects": [
                {
                  "type": "stat",
                  "stat": "dmg",
                  "operation": "multiply",
                  "value": 1.2,
                  "durationSeconds": 5
                }
              ]
            }
          ]
        },
        {
          "classId": "axeman",
          "count": 4,
          "growthPerCampaign": 1
        },
        {
          "classId": "archer",
          "count": 4,
          "growthPerCampaign": 1
        }
      ],
      "arena": {
        "x": 52,
        "z": 25
      },
      "reward": {
        "gold": 15,
        "firstVictoryGold": 30
      }
    }
  ],
  "reward": {
    "gold": 60,
    "xp": 60,
    "chests": 1
  }
} as const
