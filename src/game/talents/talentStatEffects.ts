import { type NumericTalentEffect } from './talentEffect'

export const talentStatEffects: Readonly<Record<string, readonly NumericTalentEffect[]>> = {
  "BASE-1": [
    {
      "kind": "stat",
      "stat": "strength",
      "operation": "add",
      "value": 5,
      "classes": []
    }
  ],
  "BASE-2": [
    {
      "kind": "stat",
      "stat": "agility",
      "operation": "add",
      "value": 5,
      "classes": []
    }
  ],
  "BASE-3": [
    {
      "kind": "stat",
      "stat": "luck",
      "operation": "add",
      "value": 5,
      "classes": []
    }
  ],
  "BASE-4": [
    {
      "kind": "stat",
      "stat": "magicResistance",
      "operation": "add",
      "value": 5,
      "classes": []
    }
  ],
  "SWORD-001": [
    {
      "kind": "stat",
      "stat": "dmg",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "swordsman"
      ]
    }
  ],
  "SWORD-002": [
    {
      "kind": "stat",
      "stat": "rate",
      "operation": "multiply",
      "value": 0.9259259259259258,
      "classes": [
        "swordsman"
      ]
    }
  ],
  "SWORD-003": [
    {
      "kind": "stat",
      "stat": "accuracyBonus",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "swordsman"
      ]
    }
  ],
  "SWORD-004": [
    {
      "kind": "stat",
      "stat": "evasionBonus",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "swordsman"
      ]
    }
  ],
  "SWORD-006": [
    {
      "kind": "stat",
      "stat": "dmg",
      "operation": "multiply",
      "value": 1.15,
      "classes": [
        "swordsman"
      ]
    },
    {
      "kind": "stat",
      "stat": "rate",
      "operation": "multiply",
      "value": 0.9090909090909091,
      "classes": [
        "swordsman"
      ]
    }
  ],
  "AXE-001": [
    {
      "kind": "stat",
      "stat": "dmg",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "axeman"
      ]
    }
  ],
  "AXE-002": [
    {
      "kind": "stat",
      "stat": "dmg",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "axeman"
      ]
    }
  ],
  "AXE-004": [
    {
      "kind": "stat",
      "stat": "critMultiplier",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "axeman"
      ]
    }
  ],
  "LCAV-001": [
    {
      "kind": "stat",
      "stat": "hp",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "light-cavalry"
      ]
    },
    {
      "kind": "stat",
      "stat": "speed",
      "operation": "multiply",
      "value": 1.08,
      "classes": [
        "light-cavalry"
      ]
    }
  ],
  "LCAV-002": [
    {
      "kind": "stat",
      "stat": "speed",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "light-cavalry"
      ]
    }
  ],
  "LCAV-004": [
    {
      "kind": "stat",
      "stat": "rate",
      "operation": "multiply",
      "value": 0.9259259259259258,
      "classes": [
        "light-cavalry"
      ]
    }
  ],
  "LCAV-006": [
    {
      "kind": "stat",
      "stat": "speed",
      "operation": "multiply",
      "value": 1.12,
      "classes": [
        "light-cavalry"
      ]
    },
    {
      "kind": "stat",
      "stat": "rate",
      "operation": "multiply",
      "value": 0.8928571428571428,
      "classes": [
        "light-cavalry"
      ]
    }
  ],
  "HCAV-001": [
    {
      "kind": "stat",
      "stat": "hp",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "heavy-cavalry"
      ]
    }
  ],
  "HCAV-002": [
    {
      "kind": "stat",
      "stat": "armor",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "heavy-cavalry"
      ]
    }
  ],
  "HCAV-004": [
    {
      "kind": "stat",
      "stat": "pushResistance",
      "operation": "multiply",
      "value": 1.15,
      "classes": [
        "heavy-cavalry"
      ]
    }
  ],
  "HCAV-007": [
    {
      "kind": "stat",
      "stat": "armor",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "heavy-cavalry"
      ]
    },
    {
      "kind": "stat",
      "stat": "pushResistance",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "heavy-cavalry"
      ]
    }
  ],
  "BOW-001": [
    {
      "kind": "stat",
      "stat": "dmg",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "archer"
      ]
    }
  ],
  "BOW-002": [
    {
      "kind": "stat",
      "stat": "accuracyBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "archer"
      ]
    }
  ],
  "BOW-003": [
    {
      "kind": "stat",
      "stat": "rate",
      "operation": "multiply",
      "value": 0.9259259259259258,
      "classes": [
        "archer"
      ]
    }
  ],
  "BOW-004": [
    {
      "kind": "stat",
      "stat": "critChance",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "archer"
      ]
    }
  ],
  "BOW-006": [
    {
      "kind": "stat",
      "stat": "accuracyBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "archer"
      ]
    },
    {
      "kind": "stat",
      "stat": "rate",
      "operation": "multiply",
      "value": 0.9090909090909091,
      "classes": [
        "archer"
      ]
    }
  ],
  "THROW-001": [
    {
      "kind": "stat",
      "stat": "dmg",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "thrower"
      ]
    }
  ],
  "THROW-002": [
    {
      "kind": "stat",
      "stat": "strength",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "thrower"
      ]
    }
  ],
  "THROW-004": [
    {
      "kind": "stat",
      "stat": "rate",
      "operation": "multiply",
      "value": 0.9259259259259258,
      "classes": [
        "thrower"
      ]
    }
  ],
  "THROW-006": [
    {
      "kind": "stat",
      "stat": "dmg",
      "operation": "multiply",
      "value": 1.15,
      "classes": [
        "thrower"
      ]
    },
    {
      "kind": "stat",
      "stat": "armorPenetrationRatio",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "thrower"
      ]
    }
  ],
  "SHIELD-001": [
    {
      "kind": "stat",
      "stat": "blockChance",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "swordsman",
        "spearman",
        "maceman"
      ]
    }
  ],
  "SHIELD-002": [
    {
      "kind": "stat",
      "stat": "blockReduction",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "swordsman",
        "spearman",
        "maceman"
      ]
    }
  ],
  "SHIELD-003": [
    {
      "kind": "stat",
      "stat": "armor",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "swordsman",
        "spearman",
        "maceman"
      ]
    }
  ],
  "SHIELD-004": [
    {
      "kind": "stat",
      "stat": "pushResistance",
      "operation": "multiply",
      "value": 1.12,
      "classes": [
        "swordsman",
        "spearman",
        "maceman"
      ]
    }
  ],
  "SHIELD-006": [
    {
      "kind": "stat",
      "stat": "blockChance",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "swordsman",
        "spearman",
        "maceman"
      ]
    },
    {
      "kind": "stat",
      "stat": "blockReduction",
      "operation": "multiply",
      "value": 1.15,
      "classes": [
        "swordsman",
        "spearman",
        "maceman"
      ]
    }
  ],
  "SPEAR-001": [
    {
      "kind": "stat",
      "stat": "hp",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "spearman",
        "pikeman"
      ]
    }
  ],
  "SPEAR-003": [
    {
      "kind": "stat",
      "stat": "firstPushBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "spearman",
        "pikeman"
      ]
    }
  ],
  "SPEAR-004": [
    {
      "kind": "stat",
      "stat": "pushResistance",
      "operation": "multiply",
      "value": 1.12,
      "classes": [
        "spearman",
        "pikeman"
      ]
    }
  ],
  "FATAL-001": [
    {
      "kind": "stat",
      "stat": "critChance",
      "operation": "add",
      "value": 0.05,
      "classes": []
    }
  ],
  "FATAL-002": [
    {
      "kind": "stat",
      "stat": "accuracyBonus",
      "operation": "add",
      "value": 0.08,
      "classes": []
    }
  ],
  "FATAL-003": [
    {
      "kind": "stat",
      "stat": "critMultiplier",
      "operation": "multiply",
      "value": 1.1,
      "classes": []
    }
  ],
  "FATAL-006": [
    {
      "kind": "stat",
      "stat": "critChance",
      "operation": "add",
      "value": 0.08,
      "classes": []
    },
    {
      "kind": "stat",
      "stat": "critMultiplier",
      "operation": "multiply",
      "value": 1.15,
      "classes": []
    }
  ],
  "FATAL-007": [
    {
      "kind": "stat",
      "stat": "accuracyBonus",
      "operation": "add",
      "value": 0.08,
      "classes": []
    },
    {
      "kind": "stat",
      "stat": "critChance",
      "operation": "add",
      "value": 0.05,
      "classes": []
    }
  ],
  "BREACH-003": [
    {
      "kind": "stat",
      "stat": "strength",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "swordsman",
        "spearman",
        "pikeman",
        "axeman",
        "maceman",
        "archer",
        "thrower",
        "light-cavalry",
        "heavy-cavalry",
        "horse-archer"
      ]
    }
  ],
  "BREACH-004": [
    {
      "kind": "stat",
      "stat": "accuracyBonus",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "swordsman",
        "spearman",
        "pikeman",
        "axeman",
        "maceman",
        "archer",
        "thrower",
        "light-cavalry",
        "heavy-cavalry",
        "horse-archer"
      ]
    }
  ],
  "FORTUNE-001": [
    {
      "kind": "stat",
      "stat": "luck",
      "operation": "multiply",
      "value": 1.08,
      "classes": []
    }
  ],
  "FORTUNE-003": [
    {
      "kind": "stat",
      "stat": "evasionBonus",
      "operation": "add",
      "value": 0.03,
      "classes": []
    }
  ],
  "FORTUNE-006": [
    {
      "kind": "stat",
      "stat": "luck",
      "operation": "multiply",
      "value": 1.12,
      "classes": []
    }
  ],
  "VOLKH-001": [
    {
      "kind": "stat",
      "stat": "magicDmg",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "VOLKH-003": [
    {
      "kind": "stat",
      "stat": "accuracyBonus",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "mage"
      ]
    }
  ],
  "VOLKH-006": [
    {
      "kind": "stat",
      "stat": "magicDmg",
      "operation": "multiply",
      "value": 1.15,
      "classes": [
        "mage"
      ]
    },
    {
      "kind": "stat",
      "stat": "magicPenetrationRatio",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "LORE-003": [
    {
      "kind": "stat",
      "stat": "magicResistance",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "LORE-004": [
    {
      "kind": "stat",
      "stat": "accuracyBonus",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "mage"
      ]
    }
  ],
  "SWORD-005": [
    {
      "kind": "mechanic",
      "stat": "blockNextAttackBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "swordsman"
      ]
    }
  ],
  "SWORD-008": [
    {
      "kind": "mechanic",
      "stat": "executeBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "swordsman"
      ]
    }
  ],
  "LCAV-003": [
    {
      "kind": "mechanic",
      "stat": "firstAttackBonus",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "light-cavalry"
      ]
    }
  ],
  "HCAV-003": [
    {
      "kind": "mechanic",
      "stat": "firstAttackBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "heavy-cavalry"
      ]
    }
  ],
  "THROW-007": [
    {
      "kind": "mechanic",
      "stat": "armoredTargetBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "thrower"
      ]
    }
  ],
  "THROW-008": [
    {
      "kind": "mechanic",
      "stat": "fifthAttackBonus",
      "operation": "add",
      "value": 0.25,
      "classes": [
        "thrower"
      ]
    }
  ],
  "SHIELD-005": [
    {
      "kind": "mechanic",
      "stat": "blockNextAttackBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "swordsman",
        "spearman",
        "maceman"
      ]
    }
  ],
  "SPEAR-002": [
    {
      "kind": "mechanic",
      "stat": "firstAttackBonus",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "spearman",
        "pikeman"
      ]
    }
  ],
  "VOLKH-007": [
    {
      "kind": "mechanic",
      "stat": "magicProtectedTargetBonus",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "mage"
      ]
    }
  ],
  "VOLKH-008": [
    {
      "kind": "mechanic",
      "stat": "fifthAttackBonus",
      "operation": "add",
      "value": 0.25,
      "classes": [
        "mage"
      ]
    }
  ],
  "AXE-003": [
    {
      "kind": "stat",
      "stat": "armorPenetrationRatio",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "axeman"
      ]
    }
  ],
  "AXE-006": [
    {
      "kind": "stat",
      "stat": "armorPenetrationRatio",
      "operation": "add",
      "value": 0.18,
      "classes": [
        "axeman"
      ]
    }
  ],
  "THROW-003": [
    {
      "kind": "stat",
      "stat": "armorPenetrationRatio",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "thrower"
      ]
    }
  ],
  "FATAL-004": [
    {
      "kind": "stat",
      "stat": "armorPenetrationRatio",
      "operation": "add",
      "value": 0.08,
      "classes": []
    }
  ],
  "BREACH-001": [
    {
      "kind": "stat",
      "stat": "armorPenetrationRatio",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "swordsman",
        "spearman",
        "pikeman",
        "axeman",
        "maceman",
        "archer",
        "thrower",
        "light-cavalry",
        "heavy-cavalry",
        "horse-archer"
      ]
    }
  ],
  "BREACH-006": [
    {
      "kind": "stat",
      "stat": "armorPenetrationRatio",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "swordsman",
        "spearman",
        "pikeman",
        "axeman",
        "maceman",
        "archer",
        "thrower",
        "light-cavalry",
        "heavy-cavalry",
        "horse-archer"
      ]
    }
  ],
  "VOLKH-002": [
    {
      "kind": "stat",
      "stat": "magicPenetrationRatio",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "AXE-005": [
    {
      "kind": "mechanic",
      "stat": "armorBreakChance",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "axeman"
      ]
    }
  ],
  "AXE-007": [
    {
      "kind": "mechanic",
      "stat": "weakenedArmorBonus",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "axeman"
      ]
    }
  ],
  "AXE-008": [
    {
      "kind": "mechanic",
      "stat": "afterArmorBreakBonus",
      "operation": "add",
      "value": 0.2,
      "classes": [
        "axeman"
      ]
    }
  ],
  "THROW-005": [
    {
      "kind": "mechanic",
      "stat": "slowChance",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "thrower"
      ]
    }
  ],
  "VOLKH-005": [
    {
      "kind": "mechanic",
      "stat": "magicSurgeChance",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "FATAL-005": [
    {
      "kind": "mechanic",
      "stat": "criticalExecuteBonus",
      "operation": "add",
      "value": 0.1,
      "classes": []
    }
  ],
  "FATAL-008": [
    {
      "kind": "mechanic",
      "stat": "criticalDeepExecuteBonus",
      "operation": "add",
      "value": 0.2,
      "classes": []
    }
  ],
  "BOW-005": [
    {
      "kind": "mechanic",
      "stat": "thirdHitAccuracy",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "archer"
      ]
    }
  ],
  "BOW-007": [
    {
      "kind": "mechanic",
      "stat": "repeatTargetCriticalBonus",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "archer"
      ]
    }
  ],
  "BOW-008": [
    {
      "kind": "mechanic",
      "stat": "criticalArmorIgnore",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "archer"
      ]
    }
  ],
  "SPEAR-007": [
    {
      "kind": "mechanic",
      "stat": "movingTargetAccuracy",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "spearman",
        "pikeman"
      ]
    }
  ],
  "BREACH-002": [
    {
      "kind": "mechanic",
      "stat": "armoredCriticalChance",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "swordsman",
        "spearman",
        "pikeman",
        "axeman",
        "maceman",
        "archer",
        "thrower",
        "light-cavalry",
        "heavy-cavalry",
        "horse-archer"
      ]
    }
  ],
  "BREACH-005": [
    {
      "kind": "mechanic",
      "stat": "pierceChance",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "swordsman",
        "spearman",
        "pikeman",
        "axeman",
        "maceman",
        "archer",
        "thrower",
        "light-cavalry",
        "heavy-cavalry",
        "horse-archer"
      ]
    }
  ],
  "BREACH-008": [
    {
      "kind": "mechanic",
      "stat": "pierceArmorBreak",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "swordsman",
        "spearman",
        "pikeman",
        "axeman",
        "maceman",
        "archer",
        "thrower",
        "light-cavalry",
        "heavy-cavalry",
        "horse-archer"
      ]
    }
  ],
  "FORTUNE-004": [
    {
      "kind": "mechanic",
      "stat": "criticalAvoidChance",
      "operation": "add",
      "value": 0.05,
      "classes": []
    }
  ],
  "FORTUNE-005": [
    {
      "kind": "mechanic",
      "stat": "luckyGuardChance",
      "operation": "add",
      "value": 0.08,
      "classes": []
    }
  ],
  "FORTUNE-008": [
    {
      "kind": "mechanic",
      "stat": "deathSaveChance",
      "operation": "add",
      "value": 0.05,
      "classes": []
    }
  ],
  "DIRECTION-1": [
    {
      "kind": "stat",
      "stat": "dmg",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "swordsman",
        "axeman"
      ]
    }
  ],
  "DIRECTION-2": [
    {
      "kind": "stat",
      "stat": "speed",
      "operation": "multiply",
      "value": 1.08,
      "classes": [
        "light-cavalry",
        "heavy-cavalry"
      ]
    }
  ],
  "DIRECTION-3": [
    {
      "kind": "stat",
      "stat": "accuracyBonus",
      "operation": "add",
      "value": 0.05,
      "classes": [
        "archer",
        "thrower"
      ]
    }
  ],
  "DIRECTION-4": [
    {
      "kind": "stat",
      "stat": "hp",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "swordsman",
        "spearman",
        "pikeman"
      ]
    }
  ],
  "DIRECTION-5": [
    {
      "kind": "stat",
      "stat": "critChance",
      "operation": "add",
      "value": 0.03,
      "classes": []
    }
  ],
  "DIRECTION-6": [
    {
      "kind": "stat",
      "stat": "luck",
      "operation": "multiply",
      "value": 1.08,
      "classes": []
    }
  ],
  "DIRECTION-7": [
    {
      "kind": "stat",
      "stat": "magicDmg",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "DIRECTION-8": [
    {
      "kind": "stat",
      "stat": "heal",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "priest",
        "healer"
      ]
    }
  ],
  "SWORD-007": [
    {
      "kind": "mechanic",
      "stat": "counterattackBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "swordsman"
      ]
    }
  ],
  "LCAV-005": [
    {
      "kind": "mechanic",
      "stat": "firstPushBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "light-cavalry"
      ]
    }
  ],
  "LCAV-007": [
    {
      "kind": "mechanic",
      "stat": "movingChargeBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "light-cavalry"
      ]
    }
  ],
  "LCAV-008": [
    {
      "kind": "mechanic",
      "stat": "pushHasteBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "light-cavalry"
      ]
    }
  ],
  "HCAV-005": [
    {
      "kind": "mechanic",
      "stat": "firstPushBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "heavy-cavalry"
      ]
    }
  ],
  "HCAV-006": [
    {
      "kind": "mechanic",
      "stat": "firstAttackBonus",
      "operation": "add",
      "value": 0.2,
      "classes": [
        "heavy-cavalry"
      ]
    },
    {
      "kind": "stat",
      "stat": "blockReduction",
      "operation": "multiply",
      "value": 1.15,
      "classes": [
        "heavy-cavalry"
      ]
    }
  ],
  "HCAV-008": [
    {
      "kind": "mechanic",
      "stat": "pushStrengthDamage",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "heavy-cavalry"
      ]
    }
  ],
  "SHIELD-007": [
    {
      "kind": "mechanic",
      "stat": "blockGuardBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "swordsman",
        "spearman",
        "maceman"
      ]
    }
  ],
  "SHIELD-008": [
    {
      "kind": "mechanic",
      "stat": "blockPushChance",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "swordsman",
        "spearman",
        "maceman"
      ]
    }
  ],
  "SPEAR-005": [
    {
      "kind": "mechanic",
      "stat": "mountedContactBonus",
      "operation": "add",
      "value": 0.2,
      "classes": [
        "spearman",
        "pikeman"
      ]
    }
  ],
  "SPEAR-006": [
    {
      "kind": "mechanic",
      "stat": "firstPushBonus",
      "operation": "add",
      "value": 0.2,
      "classes": [
        "spearman",
        "pikeman"
      ]
    }
  ],
  "SPEAR-008": [
    {
      "kind": "mechanic",
      "stat": "pushArmorBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "spearman",
        "pikeman"
      ]
    }
  ],
  "BREACH-007": [
    {
      "kind": "mechanic",
      "stat": "highArmorBonus",
      "operation": "add",
      "value": 0.12,
      "classes": [
        "swordsman",
        "spearman",
        "pikeman",
        "axeman",
        "maceman",
        "archer",
        "thrower",
        "light-cavalry",
        "heavy-cavalry",
        "horse-archer"
      ]
    }
  ],
  "FORTUNE-002": [
    {
      "kind": "mechanic",
      "stat": "procChanceBonus",
      "operation": "add",
      "value": 0.05,
      "classes": []
    }
  ],
  "FORTUNE-007": [
    {
      "kind": "mechanic",
      "stat": "luckyHasteBonus",
      "operation": "add",
      "value": 0.08,
      "classes": []
    }
  ],
  "VOLKH-004": [
    {
      "kind": "mechanic",
      "stat": "spellPowerBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "LORE-001": [
    {
      "kind": "mechanic",
      "stat": "spellDurationBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "LORE-002": [
    {
      "kind": "mechanic",
      "stat": "spellDurationBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "mage"
      ]
    }
  ],
  "LORE-005": [
    {
      "kind": "mechanic",
      "stat": "spellDebuffChance",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "LORE-006": [
    {
      "kind": "mechanic",
      "stat": "spellDurationBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "mage"
      ]
    },
    {
      "kind": "stat",
      "stat": "magicResistance",
      "operation": "multiply",
      "value": 1.1,
      "classes": [
        "mage"
      ]
    }
  ],
  "LORE-007": [
    {
      "kind": "mechanic",
      "stat": "spellResistance",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "mage"
      ]
    }
  ],
  "LORE-008": [
    {
      "kind": "mechanic",
      "stat": "firstDebuffDurationBonus",
      "operation": "add",
      "value": 0.2,
      "classes": [
        "mage"
      ]
    }
  ],
  "SACRED-001": [
    {
      "kind": "mechanic",
      "stat": "blessingPowerBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "priest",
        "healer"
      ]
    }
  ],
  "SACRED-002": [
    {
      "kind": "mechanic",
      "stat": "blessingDurationBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "priest",
        "healer"
      ]
    }
  ],
  "SACRED-003": [
    {
      "kind": "mechanic",
      "stat": "blessingResistanceBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "priest",
        "healer"
      ]
    }
  ],
  "SACRED-004": [
    {
      "kind": "mechanic",
      "stat": "protectiveEffectBonus",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "priest",
        "healer"
      ]
    }
  ],
  "SACRED-005": [
    {
      "kind": "mechanic",
      "stat": "blessingGuardBonus",
      "operation": "add",
      "value": 0.08,
      "classes": [
        "priest",
        "healer"
      ]
    }
  ],
  "SACRED-006": [
    {
      "kind": "mechanic",
      "stat": "blessingDurationBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "priest",
        "healer"
      ]
    },
    {
      "kind": "mechanic",
      "stat": "blessingPowerBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "priest",
        "healer"
      ]
    }
  ],
  "SACRED-007": [
    {
      "kind": "mechanic",
      "stat": "lowHealthHealingBonus",
      "operation": "add",
      "value": 0.1,
      "classes": [
        "priest",
        "healer"
      ]
    }
  ],
  "SACRED-008": [
    {
      "kind": "mechanic",
      "stat": "emergencyGuardBonus",
      "operation": "add",
      "value": 0.15,
      "classes": [
        "priest",
        "healer"
      ]
    }
  ]
}
