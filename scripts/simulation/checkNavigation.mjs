import { deepStrictEqual, ok, strictEqual } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createContext, Script } from 'node:vm'
import { createSourceFile, isFunctionDeclaration, isVariableStatement, ModuleKind, ScriptTarget, transpileModule } from 'typescript'

export const checkNavigation = ({ load, snapshot }) => {
  const { commit } = JSON.parse(readFileSync(new URL('../regression/baseline.json', import.meta.url), 'utf8'))
  const original = execFileSync('git', ['show', `${commit}:src/main.ts`], { encoding: 'utf8', maxBuffer: 30_000_000 })
  const ast = createSourceFile('baseline.ts', original, ScriptTarget.ES2022, true)
  const names = new Set(['dirs', 'key', 'axialToWorld', 'worldToAxial', 'hexDistance', 'inBounds', 'occupiedPenalty', 'findPath'])
  const selected = ast.statements.filter(node => {
    const declared = isFunctionDeclaration(node) ? [node.name.text] : isVariableStatement(node) ? node.declarationList.declarations.map(({ name }) => name.getText(ast)) : []
    const matches = declared.some(name => names.has(name))

    if (matches) {
      for (const name of declared) { names.delete(name) }
    }
    return matches
  }).map(node => node.getText(ast)).join('\n')
  const { outputText } = transpileModule(`const HEX_SIZE = config.hexSize; const ARENA = config.arena; ${selected}\nfindPath;`, {
    compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 }
  })
  const { createSimulation } = load('src/simulation/createSimulation.ts')
  const { defaultSimulationConfig } = load('src/simulation/setup/defaultSimulationConfig.ts')
  const { findPath } = load('src/simulation/systems/movement/navigation/findPath.ts')
  const { planMovementRoute } = load('src/simulation/systems/movement/navigation/planMovementRoute.ts')
  const { rebuildOccupancyCosts } = load('src/simulation/systems/movement/navigation/rebuildOccupancyCosts.ts')
  const { occupiedPenalty } = load('src/simulation/systems/movement/navigation/occupiedPenalty.ts')
  const { axialToWorld, key } = load('src/simulation/world/hex/hex.ts')
  const context = createSimulation({ ...defaultSimulationConfig, armySize: 1 })
  const unit = context.units[0]
  const cases = [
    { label: 'equal costs', goal: { q: 2, r: -1 }, costs: [] },
    { label: 'other equal-cost directions', goal: { q: -2, r: 1 }, costs: [] },
    { label: 'weighted detour', goal: { q: 2, r: -1 }, costs: [['1,0', 8], ['1,-1', 8]] },
    { label: 'same cell', goal: { q: 0, r: 0 }, costs: [] },
    { label: 'unreachable / 900 iterations', goal: { q: 1000, r: 1000 }, costs: [] }
  ]

  strictEqual(names.size, 0, `missing baseline navigation declarations: ${[...names]}`)
  for (const { label, goal, costs } of cases) {
    const reads = []
    const baselineReads = []
    const occupancyCosts = new Map(costs)
    const baselineCosts = new Map(costs)
    const start = { x: 0, z: 0 }
    const destination = axialToWorld(goal, context.config)
    const reference = new Script(outputText).runInContext(createContext({ config: context.config, occupancyCosts: baselineCosts }))

    // Observe the exact ordered expansion workload without rewriting either A*.
    occupancyCosts.get = cell => { reads.push(cell); return Map.prototype.get.call(occupancyCosts, cell) }
    baselineCosts.get = cell => { baselineReads.push(cell); return Map.prototype.get.call(baselineCosts, cell) }
    context.occupancyCosts = occupancyCosts
    const expected = reference(start, destination, unit)
    const actual = findPath(context, start, destination)

    strictEqual(snapshot(actual), snapshot(expected), label)
    deepStrictEqual(reads, baselineReads, `${label}: expansion/penalty order and search limit`)
    if (label === 'equal costs') {
      deepStrictEqual(Array.from(actual, key), ['0,0', '1,0', '2,-1'])
    }
    if (label === 'unreachable / 900 iterations') {
      strictEqual(actual.length, 0)
      ok(reads.length > 900, 'exercise the truncated search rather than an immediate failure')
    }
  }

  const occupancyCosts = new Map([['stale', 99]])
  const center = axialToWorld({ q: 1, r: 0 }, context.config)

  context.occupancyCosts = occupancyCosts
  context.units = [
    { ...unit, x: 0, z: 0, side: 'blue', alive: true },
    { ...unit, x: 0, z: 0, side: 'red', alive: true },
    { ...unit, ...center, side: 'red', alive: true },
    { ...unit, x: 0, z: 0, side: 'blue', alive: false },
    { ...unit, x: 0, z: 0, side: 'blue', alive: true }
  ]
  rebuildOccupancyCosts(context)
  strictEqual(context.occupancyCosts, occupancyCosts)
  deepStrictEqual([...occupancyCosts], [['0,0', 8], ['1,0', 2]])
  strictEqual(occupiedPenalty(context, { q: 0, r: 0 }), 8)
  strictEqual(occupiedPenalty(context, { q: 9, r: 9 }), 0)

  const destination = axialToWorld({ q: 2, r: -1 }, context.config)
  const routeTaskKey = '42:2,-1'

  unit.x = 0
  unit.z = 0
  unit.directApproachKey = routeTaskKey
  unit.routeIndex = 7
  unit.route = [{ q: 1, r: 0 }]
  occupancyCosts.get = () => { throw new Error('completed grid task must not run A*') }
  const direct = planMovementRoute(context, unit, destination, 42)

  deepStrictEqual({ ...direct }, { pathRequested: false, pathFailed: false })
  strictEqual(unit.routeTaskKey, routeTaskKey)
  strictEqual(unit.directApproachKey, routeTaskKey)
  strictEqual(unit.routeIndex, 0)
  strictEqual(unit.route.length, 0)
  delete occupancyCosts.get
  unit.directApproachKey = 'other-task'
  const planned = planMovementRoute(context, unit, destination, 42)

  deepStrictEqual({ ...planned }, { pathRequested: true, pathFailed: false })
  strictEqual(unit.directApproachKey, null)
  strictEqual(unit.routeIndex, 0)
  strictEqual(unit.routeTaskKey, routeTaskKey)
  const failed = planMovementRoute(context, unit, axialToWorld({ q: 1000, r: 1000 }, context.config), null)

  deepStrictEqual({ ...failed }, { pathRequested: true, pathFailed: true })
  strictEqual(unit.routeTaskKey, 'last_known:1000,1000')
  strictEqual(unit.routeIndex, 0)
  strictEqual(unit.directApproachKey, null)
  strictEqual(unit.route.length, 0)
  console.log('PASS: baseline A* equal-cost paths + ordered expansions/search limit; weighted occupancy and Map identity; completed grid task skips A*; task/direct keys, routeIndex, failed and last-known tasks')
}
