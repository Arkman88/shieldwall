import { strictEqual, deepStrictEqual, ok, throws } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { settleReward } = load('src/game/progression/settleReward.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const game = createProgressionGame({ save: createPlayerSave() })
const credit = (id, gold, xp = 0) => {
  const added = settleReward({ progress: game.progress(), transaction: { id, gold, xp, reason: 'fixture' } })

  createProgressionGame({ save: game.save })
  return added
}

game.selectFaction('rus')
strictEqual(game.progress().chests.length, 3)
strictEqual(game.chestThreshold, 20)
strictEqual('buyChest' in game, false)
credit('below-threshold', 19)
strictEqual(game.progress().chests.length, 3)
strictEqual(game.progress().wallet.gold, 19)
credit('exact-threshold', 1)
strictEqual(game.progress().chests.length, 4)
strictEqual(game.progress().wallet.gold, 0)
strictEqual(game.chestThreshold, 30)
credit('bulk', 105)
strictEqual(game.progress().chests.length, 6)
strictEqual(game.progress().purchasedChests, 3)
strictEqual(game.progress().wallet.gold, 35)
strictEqual(game.chestThreshold, 50)
const beforeDuplicate = serializePlayerSave(game.save)

strictEqual(credit('bulk', 105), false)
strictEqual(serializePlayerSave(game.save), beforeDuplicate)
for (let cycle = 0; cycle < 3; cycle++) {
  const restored = createProgressionGame({ save: parsePlayerSave(serializePlayerSave(game.save)) })

  strictEqual(serializePlayerSave(restored.save), beforeDuplicate)
}
const rus = JSON.stringify(game.progress())

game.selectFaction('mongol-horde')
credit('horde-gold', 20)
strictEqual(game.progress().chests.length, 4)
strictEqual(game.progress().wallet.gold, 0)
game.selectFaction('rus')
strictEqual(JSON.stringify(game.progress()), rus)
console.log('PASS exact/below/multiple gold thresholds, remainder, growing threshold, no manual buying, duplicate reward/reload protection and faction isolation')

// Previously purchased chests retain their receipts. Only the remaining balance is converted.
const legacy = JSON.parse(serializePlayerSave(game.save))

for (const progress of Object.values(legacy.factions)) {
  if (progress !== null) {
    for (const transaction of progress.wallet.transactions) {
      transaction.id = transaction.id.replace('gold-chest:', 'purchase:')
    }
  }
}
settleReward({ progress: legacy.factions.rus, transaction: { id: 'legacy-unspent', gold: 50, xp: 0, reason: 'fixture' } })
const migrated = createProgressionGame({ save: parsePlayerSave(JSON.stringify(legacy)) })

strictEqual(migrated.progress().chests.length, 7)
strictEqual(migrated.progress().wallet.gold, 35)
strictEqual(migrated.progress().chests.filter(({ price }) => price > 0).length, 4)
const migratedJson = serializePlayerSave(migrated.save)

deepStrictEqual(JSON.parse(serializePlayerSave(createProgressionGame({ save: parsePlayerSave(migratedJson) }).save)), JSON.parse(migratedJson))
const corrupt = JSON.parse(migratedJson)

corrupt.factions.rus.chests.at(-1).price++
throws(() => parsePlayerSave(JSON.stringify(corrupt)), /invalid-player-save/)
console.log('PASS legacy purchases and unspent balance conversion preserve offers/receipts and never duplicate chests')

// Real combat reward command generates the chest immediately, before any polling or UI action.
const liveGame = createProgressionGame({ save: createPlayerSave() })

liveGame.selectFaction('rus')
for (const chest of liveGame.progress().chests) {
  liveGame.chooseCard(chest.id, chest.cards[0].id)
}
const input = liveGame.prepare()
const enemyIds = Object.keys(input.profile.armies[input.redArmyId].units)

liveGame.rewardKill(input.battleId, enemyIds[0])
strictEqual(liveGame.progress().chests.length, 3)
liveGame.rewardKill(input.battleId, enemyIds[1])
strictEqual(liveGame.progress().chests.length, 4)
strictEqual(liveGame.progress().wallet.gold, 0)
const checkpoint = serializePlayerSave(liveGame.save)

liveGame.rewardKill(input.battleId, enemyIds[1])
strictEqual(serializePlayerSave(liveGame.save), checkpoint)
ok(liveGame.progress().chests.at(-1).chosen === null)
const restoredActive = createProgressionGame({ save: parsePlayerSave(checkpoint) })

strictEqual(restoredActive.progress().chests.length, 4)
strictEqual(restoredActive.save.activeAttempt, null)
console.log('PASS actual kill reward command issues chests immediately; repeated kill and interrupted reload do not issue twice')

// Purchasing a discount talent can complete an already-filled threshold without another gold reward.
const discountGame = createProgressionGame({ save: createPlayerSave() })
const { talentEconomyEffects } = load('src/game/talents/talentEconomyEffects.ts')
const { progressionConfig } = load('src/game/progression/progressionConfig.ts')
const oldBaseEffect = talentEconomyEffects['BASE-1']

discountGame.selectFaction('rus')
settleReward({ progress: discountGame.progress(), transaction: { id: 'discount-fixture', gold: 19, xp: progressionConfig.xpBase, reason: 'fixture' } })
talentEconomyEffects['BASE-1'] = [{ kind: 'economy', event: 'chest-discount', value: 3 }]
discountGame.talents().purchase('BASE-1')
strictEqual(discountGame.progress().chests.length, 4)
strictEqual(discountGame.progress().wallet.gold, 0)
discountGame.talents().reset()
strictEqual(discountGame.progress().chests.length, 4)
parsePlayerSave(serializePlayerSave(discountGame.save))
if (oldBaseEffect === undefined) {
  delete talentEconomyEffects['BASE-1']
} else {
  talentEconomyEffects['BASE-1'] = oldBaseEffect
}
console.log('PASS threshold re-evaluation on talent purchase/reset, without retroactively changing an issued offer')
