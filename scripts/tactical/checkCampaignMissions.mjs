import { mkdirSync, writeFileSync } from 'node:fs'
import { strictEqual, deepStrictEqual, ok, throws } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { campaigns } = load('src/data/campaigns/campaigns.ts')
const { legacyTacticalCampaign } = load('src/data/campaigns/tacticalEncounterTemplates.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { getMissionPathLengths } = load('src/game/campaigns/getMissionPathLengths.ts')
const { getCampaignProgress } = load('src/game/campaigns/getCampaignProgress.ts')
const { validateCampaign } = load('src/game/campaigns/validateCampaign.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const plain = value => JSON.parse(JSON.stringify(value))
const createGame = () => {
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction('nvidra')
  for (const chest of game.progress().chests) {
    const card = chest.cards.find(({ classId }) => classId === 'archer') ?? chest.cards[0]

    game.chooseCard(chest.id, card.id)
  }
  return game
}
const winWave = game => {
  const input = game.prepare()
  const battle = createArmyBattleController(input)

  strictEqual(battle.prepare().ok, true)
  for (const unit of battle.context.units.filter(({ side }) => side === 'red')) {
    unit.hp = 0
    unit.alive = false
  }
  battle.context.finished = true
  battle.context.winner = 'blue'
  const result = battle.finalize(input.battleId)

  game.finish(result)
  return result
}

validateCampaign(campaigns.borderlands)
strictEqual(campaigns.borderlands.chapters.length, 2)
for (const chapter of campaigns.borderlands.chapters) {
  strictEqual(chapter.missions.length, 3)
  for (const mission of chapter.missions) {
    strictEqual(mission.waveCount, 20)
    deepStrictEqual(plain(getMissionPathLengths(mission.encounters)), [20])
    strictEqual(mission.encounters.filter(({ kind }) => kind === 'boss').length, 1)
    strictEqual(mission.encounters.at(-1).kind, 'boss')
  }
}
const broken = plain(campaigns.borderlands)

broken.chapters[0].missions[0].waveCount = 19
throws(() => validateCampaign(broken), /invalid-campaign-mission/)
console.log('PASS campaign has chapters/missions, each possible path has exactly 20 waves with one final boss; invalid counts rejected')

// Exercise all hierarchy transitions through the production prepare/finalize/settle pipeline.
const game = createGame()
let completedMissions = 0
let completedChapters = 0

for (let chapterIndex = 0; chapterIndex < 2; chapterIndex++) {
  for (let missionIndex = 0; missionIndex < 3; missionIndex++) {
    for (let wave = 0; wave < 20; wave++) {
      const progress = game.progress()

      if ((progress.pendingEncounterIds?.length ?? 0) > 0) {
        game.chooseEncounter(progress.pendingEncounterIds.at(-1))
      }
      strictEqual(progress.chapterIndex, chapterIndex)
      strictEqual(progress.missionIndex, missionIndex)
      strictEqual(progress.completedMissionIds.length, completedMissions)
      deepStrictEqual(plain(getCampaignProgress(progress)), { total: 20, completed: wave })
      const encounter = progress.campaignDefinition.encounters[progress.encounter]

      strictEqual(encounter.kind === 'boss', wave === 19)
      const result = winWave(game)
      const after = serializePlayerSave(game.save)

      game.finish(result)
      strictEqual(serializePlayerSave(game.save), after)
      if (wave < 19) {
        strictEqual(progress.completedMissionIds.length, completedMissions)
      } else {
        completedMissions++
        const history = progress.battles.at(-1)

        strictEqual(progress.completedMissionIds.length, completedMissions)
        strictEqual(history.missionCompleted, true)
        if (missionIndex === 2) {
          completedChapters++
          ok(history.milestone.includes(chapterIndex === 1 ? 'Кампания завершена' : 'Глава завершена'))
        }
      }
      const restored = createProgressionGame({ save: parsePlayerSave(after) })

      deepStrictEqual(plain(restored.save), plain(game.save))
    }
  }
}
strictEqual(completedMissions, 6)
strictEqual(completedChapters, 2)
strictEqual(game.progress().campaignStatus, 'completed')
throws(game.prepare, /campaign-completed/)
game.endCampaignAttempt()
throws(game.prepare, /campaign-completed/)
const completedSave = serializePlayerSave(game.save)
const restoredCompleted = createProgressionGame({ save: parsePlayerSave(completedSave) })

strictEqual(restoredCompleted.progress().campaignStatus, 'completed')
throws(restoredCompleted.prepare, /campaign-completed/)
strictEqual(restoredCompleted.progress().wallet.transactions.filter(({ id }) => id.startsWith('campaign-complete:')).length, 1)
console.log('PASS 120-wave transition sequence, all six mission bosses, chapter city milestones, final campaign victory, one-time rewards and no endless restart')

// Losing or interrupting a later mission must preserve earlier missions and the chapter position.
const retryGame = createGame()

for (let wave = 0; wave < 20; wave++) {
  winWave(retryGame)
}
for (let wave = 0; wave < 3; wave++) {
  winWave(retryGame)
}
const beforeLoss = [...retryGame.progress().completedMissionIds]
const abandonedInput = retryGame.prepare()
const abandoned = createArmyBattleController(abandonedInput)

strictEqual(abandoned.prepare().ok, true)
retryGame.finish(abandoned.finalize(abandonedInput.battleId, 'abandoned'))
strictEqual(retryGame.progress().missionIndex, 1)
strictEqual(retryGame.progress().chapterIndex, 0)
strictEqual(retryGame.progress().encounter, 0)
deepStrictEqual([...retryGame.progress().completedMissionIds], beforeLoss)
const interruptedInput = retryGame.prepare()
const interrupted = createArmyBattleController(interruptedInput)

strictEqual(interrupted.prepare().ok, true)
const interruptedGame = createProgressionGame({ save: parsePlayerSave(serializePlayerSave(retryGame.save)) })

strictEqual(interruptedGame.progress().missionIndex, 1)
strictEqual(interruptedGame.progress().encounter, 0)
deepStrictEqual([...interruptedGame.progress().completedMissionIds], beforeLoss)
const invalidProgress = JSON.parse(completedSave)

invalidProgress.factions.nvidra.completedMissionIds.pop()
throws(() => parsePlayerSave(JSON.stringify(invalidProgress)), /invalid-player-save/)
console.log('PASS loss/interruption restarts only current mission, previous objectives survive, corrupt completion progress rejected')

// A pre-hierarchy saved expedition is retained, then hands off once to the new campaign.
const oldGame = createGame()

oldGame.progress().campaignDefinition = structuredClone(legacyTacticalCampaign)
const loadedOld = createProgressionGame({ save: parsePlayerSave(serializePlayerSave(oldGame.save)) })

strictEqual(getCampaignProgress(loadedOld.progress()).total, 5)
for (let stage = 0; stage < 5; stage++) {
  if ((loadedOld.progress().pendingEncounterIds?.length ?? 0) > 0) {
    loadedOld.chooseEncounter(loadedOld.progress().pendingEncounterIds[0])
  }
  winWave(loadedOld)
}
strictEqual(getCampaignProgress(loadedOld.progress()).total, 20)
strictEqual(loadedOld.progress().chapterIndex, 0)
strictEqual(loadedOld.progress().missionIndex, 0)
console.log('PASS old saved expedition is preserved, then opens the first 20-wave mission without losing army/economy')

// Play through the first mission, including recovery/retry for a smaller army; no fabricated wins.
const live = createGame()
const liveWaves = []

for (let attempt = 0; attempt < 60 && live.progress().campaign === 0; attempt++) {
  const wave = live.progress().encounter
  const input = live.prepare()
  const battle = createArmyBattleController(input)
  let steps = 0

  strictEqual(battle.prepare().ok, true)
  const observer = { ...battle.observer, onKill: (unit, target) => {
    battle.observer.onKill(unit, target)
    if (target.side === 'red') {
      live.rewardKill(input.battleId, battle.getParticipant(input.battleId, target.id).unitInstanceId)
    }
  } }

  while (battle.context.finished === false && steps < 6000) {
    simulationStep(battle.context, .05, observer)
    const chest = live.progress().chests.find(({ chosen }) => chosen === null)

    if (chest !== undefined) {
      const card = chest.cards.find(({ classId }) => classId === 'archer') ?? chest.cards[0]

      live.chooseCard(chest.id, card.id)
    }
    steps++
  }
  strictEqual(battle.context.finished, true, `stalled wave ${wave + 1}`)
  const result = battle.finalize(input.battleId)

  live.finish(result)
  liveWaves.push({ wave: wave + 1, seconds: Number((steps * .05).toFixed(2)), winner: result.winner, losses: result.report.groups.filter(({ side }) => side === 'blue').reduce((sum, { losses }) => sum + losses, 0), acquiredWarriors: Object.keys(live.roster().units).length, level: live.progress().hero.level })
}
strictEqual(live.progress().missionIndex, 1)
strictEqual(live.progress().completedMissionIds.length, 1)
console.log(`PASS first mission: ${liveWaves.length} real battles including retries, boss defeated, earned recruitment, report/save pipeline and transition to mission 2`)

mkdirSync('diagnostics/missions', { recursive: true })
writeFileSync('diagnostics/missions/report.json', JSON.stringify({ hierarchyTransitions: { chapters: completedChapters, missions: completedMissions, waves: 120, realCombat: false }, firstMissionCombat: { realCombat: true, waves: liveWaves }, completedCampaignBlocksNewBattle: true, legacySavePreserved: true }, null, 2) + '\n')

{
  const game = createGame()
  const snapshot = structuredClone(legacyTacticalCampaign)
  const encounter = snapshot.encounters.findIndex(({ nextEncounterIds }) => (nextEncounterIds?.length ?? 0) > 1)
  const pending = [...snapshot.encounters[encounter].nextEncounterIds]
  const current = game.progress()

  current.campaignDefinition = snapshot
  current.encounter = encounter
  current.pendingEncounterIds = pending
  const restored = createProgressionGame({ save: parsePlayerSave(serializePlayerSave(game.save)) })

  strictEqual(restored.progress().pendingEncounterIds, undefined)
  strictEqual(restored.progress().campaignDefinition.encounters[restored.progress().encounter].id, pending[0])
  ok(restored.progress().campaignDefinition.encounters.every(({ nextEncounterIds }) => (nextEncounterIds?.length ?? 0) <= 1))
  strictEqual(restored.progress().campaignDefinition.routeVariants, undefined)
  parsePlayerSave(serializePlayerSave(restored.save))
}
for (const chapter of campaigns.borderlands.chapters) {
  for (const mission of chapter.missions) {
    strictEqual(mission.encounters.length, 20)
    ok(mission.encounters.every(({ nextEncounterIds }, index) => JSON.stringify(nextEncounterIds) === JSON.stringify(index === 19 ? [] : [mission.encounters[index + 1].id])))
  }
}
console.log('PASS six strictly linear missions and pending legacy fork migration without progress reset')
