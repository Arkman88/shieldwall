// Previous scenario fixture for coverage of saved campaign snapshots, not runtime migration.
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
