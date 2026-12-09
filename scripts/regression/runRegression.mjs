import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { assertExact } from './assertExact.mjs'
import { createBattleVm } from './createBattleVm.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const { commit, sourceSha256, fixtureDirectory, runs, frameHz } = JSON.parse(readFileSync(new URL('./baseline.json', import.meta.url), 'utf8'))
const readBaseline = (path) => execFileSync('git', ['show', `${commit}:${path}`], { cwd: root, encoding: 'utf8', maxBuffer: 30_000_000 })
const readCurrent = (path) => readFileSync(new URL(path, `file://${root}`), 'utf8')
const baselineSources = new Map(['src/main.ts', 'src/createClassDiagnostics.ts'].map(path => [path, readBaseline(path)]))
const digest = createHash('sha256').update([...baselineSources.values()].join('')).digest('hex')
let expectedSteps = []
let step = 0
let run = 0
let now = 0
const baseline = createBattleVm({
  readSource: path => baselineSources.get(path) ?? readBaseline(path),
  observeStep: snapshot => { expectedSteps.push(snapshot) }
})
const current = createBattleVm({
  readSource: readCurrent,
  entryPath: 'src/integration/createBattleSession.ts',
  observeStep: snapshot => {
    const expected = expectedSteps.shift()

    step++
    if (snapshot !== expected) {
      assertExact(JSON.parse(snapshot), JSON.parse(expected), `run ${run} step ${step}`)
    }
  }
})

assertExact(digest, sourceSha256, 'baseline source SHA-256')
for (run = 1; run <= runs; run++) {
  const fixture = JSON.parse(readCurrent(`${fixtureDirectory}/battle-${run}.json`))
  const { initialState, initialConfiguration: { definitions }, simulation, configuration, samples, finalState, audit: { tailEvents, totalEvents, steps, finalElapsed }, stressSummary: { frames } } = fixture
  const baselineInitial = baseline.resetBattle()
  const currentInitial = current.resetBattle()
  let frame = 0

  step = 0
  assertExact(JSON.parse(current.runtimeState()), JSON.parse(baseline.runtimeState()), `run ${run} reset runtime state and caches`)
  assertExact(JSON.parse(baselineInitial), initialState, `run ${run} saved initialState`)
  assertExact(JSON.parse(currentInitial), initialState, `run ${run} current initialState`)
  assertExact(JSON.parse(baseline.definitions()), definitions, 'saved definitions')
  assertExact(JSON.parse(current.definitions()), definitions, 'current combat + visual definitions')
  while (baseline.isFinished() === false && frame < 10_000) {
    now += 1000 / frameHz
    frame++
    baseline.advanceFrame(now)
    current.advanceFrame(now)
    assertExact(expectedSteps.length, 0, `run ${run} frame ${frame} missing steps`)
    assertExact(JSON.parse(current.clock()), JSON.parse(baseline.clock()), `run ${run} frame ${frame} clocks`)
  }
  baseline.exportReport()
  current.exportReport()
  const baselineReport = baseline.getReport()
  const currentReport = current.getReport()
  const actualTail = JSON.parse(baseline.tailEvents())
  const totals = { ...actualTail }

  for (const { events } of baselineReport.samples) {
    for (const key of Object.keys(totals)) {
      totals[key] += events[key]
    }
  }
  assertExact(frame, frames, `run ${run} frames`)
  assertExact(step, steps, `run ${run} steps`)
  assertExact(JSON.parse(baseline.clock()).elapsed, finalElapsed, `run ${run} exact elapsed`)
  for (const [key, expected] of Object.entries({ simulation, configuration, samples, finalState })) {
    assertExact(baselineReport[key], expected, `run ${run} saved ${key}`)
    assertExact(currentReport[key], expected, `run ${run} current ${key}`)
  }
  assertExact(actualTail, tailEvents, `run ${run} saved tail events`)
  assertExact(JSON.parse(current.tailEvents()), tailEvents, `run ${run} current tail events`)
  assertExact(totals, totalEvents, `run ${run} total events`)
  console.log(`PASS run ${run}: ${step} steps, ${frame} frames, ${finalElapsed}s, blue:red ${finalState.alive.blue}:${finalState.alive.red}, attacks ${totals.attacks}, heals ${totals.heals}, pushes ${totals.pushes}; exact states/routes/events + saved JSON`)
}
console.log(`PASS: ${runs} sequential battles; baseline ${commit}; no tolerances, no WebGL`)
