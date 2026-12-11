import { strictEqual, ok, throws } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { prepareBattle } = load('src/game/battles/prepareBattle.ts')
const { updateUnitAbilities } = load('src/simulation/abilities/updateUnitAbilities.ts')
const { markDead } = load('src/simulation/combat/markDead.ts')
const { bosses } = load('src/data/bosses/bosses.ts')
const { campaigns } = load('src/data/campaigns/campaigns.ts')
const { validateCampaign } = load('src/game/campaigns/validateCampaign.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')

for (const playerFactionId of ['nvidra', 'indeks']) {
  for (const missionIndex of [0, 1, 2]) {
    for (const legacy of [false, true]) {
      const game = createProgressionGame({ save: createPlayerSave() })
      const enemyFactionId = playerFactionId === 'nvidra' ? 'indeks' : 'nvidra'
      const definition = bosses[enemyFactionId][missionIndex]

      game.selectFaction(playerFactionId)
      for (const chest of game.progress().chests) {
        game.chooseCard(chest.id, chest.cards[0].id)
      }
      if (legacy) {
        for (const group of game.progress().campaignDefinition.encounters[19].groups) {
          delete group.boss
        }
      }
      parsePlayerSave(serializePlayerSave(game.save))
      game.progress().missionIndex = missionIndex
      game.progress().encounter = 19
      {
        const input = game.prepare()
        const controller = createArmyBattleController(input)
        const invalid = { ...input, boss: { ...input.boss, unitInstanceId: Object.keys(game.roster().units)[0] } }

        strictEqual(controller.getBossSnapshot(), null)
        strictEqual(prepareBattle(invalid).ok, false, 'Player units cannot be bound as the enemy boss')
        strictEqual(controller.prepare().ok, true)
        const initial = controller.getBossSnapshot()
        const unit = controller.context.unitById.get(initial.runtimeId)
        const group = controller.context.battleGroups.find(({ id }) => id === unit.groupId)
        const guard = controller.context.units.find(candidate => candidate.side === 'red' && candidate.kind === unit.kind && candidate.id !== unit.id)
        const originalVisual = load('src/integration/resolveFactionVisual.ts').resolveFactionVisual({ factionId: enemyFactionId, classId: 'spearman', radius: unit.definition.radius })

        strictEqual(initial.id, definition.id)
        strictEqual(initial.name, definition.name)
        strictEqual(initial.factionId, enemyFactionId)
        strictEqual(initial.hp, initial.maxHp)
        strictEqual(group.memberIds.length, 1, 'Boss has its own group and persistent unit')
        ok(unit.max > guard.max, 'Boss uses its authored health modifiers')
        strictEqual(unit.definition.radius, guard.definition.radius * definition.visualScale, 'Boss size also increases its physical footprint')
        strictEqual(controller.getVisualDefinition(unit).scale, originalVisual.scale * definition.visualScale)
        strictEqual(controller.getVisualDefinition(unit).sprite.assetId, definition.id.replace(':', '-'))
        strictEqual(controller.getVisualDefinition(guard).sprite.assetId, originalVisual.sprite.assetId)
        strictEqual(Object.values(game.roster().units).some(({ id }) => id === initial.unitInstanceId), false)
        updateUnitAbilities({ context: controller.context, unit })
        strictEqual(unit.abilityRuntime['warlord-rage'], undefined)
        unit.hp = unit.max * .45
        updateUnitAbilities({ context: controller.context, unit })
        strictEqual(unit.abilityRuntime['warlord-rage'].uses, 1)
        strictEqual(controller.getBossSnapshot().hp, unit.hp)
        controller.context.elapsed += 10
        updateUnitAbilities({ context: controller.context, unit })
        strictEqual(unit.abilityRuntime['warlord-rage'].uses, 1, 'Health phase triggers only once')
        markDead(unit)
        strictEqual(controller.getBossSnapshot().hp, 0)
        strictEqual(controller.getBossSnapshot().alive, false)
        ok(controller.context.units.some(candidate => candidate.side === 'red' && candidate.alive), 'Boss health is independent of its surviving guards')
        const result = controller.finalize(input.battleId, 'abandoned')

        ok(result.report.groups.some(({ className, deployed }) => className === definition.name && deployed === 1))
        game.finish(result)
      }
      {
        const input = game.prepare()
        const controller = createArmyBattleController(input)

        strictEqual(input.boss, undefined)
        strictEqual(controller.prepare().ok, true)
        strictEqual(controller.getBossSnapshot(), null, 'Ordinary waves have no boss HUD data')
        controller.discard(input.battleId)
        strictEqual(controller.getBossSnapshot(), null)
      }
    }
  }
}
for (const invalid of ['multiple', 'non-boss-wave', 'growing-boss']) {
  const campaign = structuredClone(campaigns.borderlands)
  const encounter = campaign.encounters.at(-1)

  if (invalid === 'multiple') {
    encounter.groups[1].boss = true
  } else if (invalid === 'non-boss-wave') {
    campaign.encounters[0].groups[0].boss = true
  } else {
    encounter.groups[0].growthPerCampaign = 1
  }
  throws(() => validateCampaign(campaign), /invalid-encounter/)
}
console.log('PASS six corporate boss identities, standalone groups, health phases, live HP/death, report names, old saves, normal-wave cleanup and invalid bindings')
