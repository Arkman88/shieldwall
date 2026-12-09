import { deepStrictEqual, ok, strictEqual } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { createContext, Script } from 'node:vm'
import { createProgram, createSourceFile, flattenDiagnosticMessageText, isFunctionDeclaration, isVariableStatement, ModuleKind, ModuleResolutionKind, ScriptTarget, transpileModule } from 'typescript'

const root = new URL('../../', import.meta.url)
const readSource = path => readFileSync(new URL(path, root), 'utf8')
const roots = ['updateBattleGroups', 'groupSlot', 'createFormationOffset', 'withinFormationLeash'].map(name => `src/simulation/formation/${name}.ts`)
const program = createProgram(roots, {
  noEmit: true, strict: true, noUncheckedIndexedAccess: true, target: ScriptTarget.ES2022,
  module: ModuleKind.ESNext, moduleResolution: ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts'], types: []
})
const diagnostics = [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics()]
const vm = createContext({})
const modules = new Map()
const load = path => {
  const cached = modules.get(path)

  if (cached) {
    return cached.exports
  } else {
    const module = { exports: {} }
    const { outputText } = transpileModule(readSource(path), { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } })
    const require = specifier => {
      if (specifier.startsWith('.')) {
        return load(posix.normalize(posix.join(posix.dirname(path), `${specifier}.ts`)))
      }
      throw new Error(`Formation prohibits external dependency: ${specifier}`)
    }

    modules.set(path, module)
    new Script(`(function(require,module,exports){${outputText}\n})`, { filename: path }).runInContext(vm)(require, module, module.exports)
    return module.exports
  }
}
const { createSimulation } = load('src/simulation/core/createSimulation.ts')
const { defaultSimulationConfig } = load('src/game/balance/defaultSimulationConfig.ts')
const { updateGroupBounds } = load('src/simulation/formation/updateGroupBounds.ts')
const { groupBoundsNear } = load('src/simulation/formation/groupBoundsNear.ts')
const { groupSlot } = load('src/simulation/formation/groupSlot.ts')
const { createFormationOffset } = load('src/simulation/formation/createFormationOffset.ts')
const { withinFormationLeash } = load('src/simulation/formation/withinFormationLeash.ts')
const { updateBattleGroups } = load('src/simulation/formation/updateBattleGroups.ts')
const makeContext = () => {
  const context = createSimulation({ ...defaultSimulationConfig, armySize: 2 })
  const [blue, red] = [context.battleGroups[0], context.battleGroups[5]]

  context.battleGroups = [blue, red]
  blue.memberIds = context.units.filter(({ side }) => side === 'blue').map(({ id }) => id)
  red.memberIds = context.units.filter(({ side }) => side === 'red').map(({ id }) => id)
  context.elapsed = 10
  return context
}
const snapshot = value => JSON.stringify(value, (key, entry) => {
  const tag = Object.prototype.toString.call(entry)

  if (tag === '[object Map]') { return { map: [...entry] } }
  if (tag === '[object Set]') { return { set: [...entry] } }
  if (typeof entry === 'number' && Number.isFinite(entry) === false) { return String(entry) }
  if (Object.is(entry, -0)) { return '-0' }
  return entry
})
// Execute the original group implementation on local fixtures only, never a battle/step runner.
const { commit } = JSON.parse(readFileSync(new URL('../regression/baseline.json', import.meta.url), 'utf8'))
const original = execFileSync('git', ['show', `${commit}:src/main.ts`], { encoding: 'utf8', maxBuffer: 30_000_000 })
const ast = createSourceFile('baseline.ts', original, ScriptTarget.ES2022, true)
const names = new Set(['spatialKey', 'buildSpatialIndex', 'querySpatial', 'findUnit', 'dist', 'updateGroupBounds', 'groupBoundsNear', 'updateBattleGroups', 'groupSlot'])
const selected = ast.statements.filter(node => {
  const declared = isFunctionDeclaration(node) ? [node.name.text] : isVariableStatement(node) ? node.declarationList.declarations.map(({ name }) => name.getText(ast)) : []
  const matches = declared.some(name => names.has(name))

  if (matches) {
    for (const name of declared) { names.delete(name) }
  }
  return matches
}).map(node => node.getText(ast)).join('\n')
const { outputText } = transpileModule(`
const {units,unitById,battleGroups} = referenceContext;
const SPATIAL_CELL_SIZE = referenceContext.config.spatialCellSize;
const defs = referenceContext.config.unitDefinitions;
let elapsed = referenceContext.elapsed;
let tacticalSpatialIndex = referenceContext.tacticalSpatialIndex;
${selected}
({update:(dt)=>{elapsed=referenceContext.elapsed;updateBattleGroups(dt);referenceContext.tacticalSpatialIndex=tacticalSpatialIndex;}});
`, { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } })

strictEqual(diagnostics.length, 0, diagnostics.map(({ messageText }) => flattenDiagnosticMessageText(messageText, '\n')).join('\n'))
ok(program.getSourceFiles().every(({ fileName }) => /three|lib.dom/.test(fileName) === false))
strictEqual(names.size, 0, `missing baseline group declarations: ${[...names]}`)

const context = makeContext()
const [group] = context.battleGroups
const [first, second] = context.units
const { pos, size } = group

first.x = -3
first.z = 2
second.x = 5
second.z = -4
updateGroupBounds(group, [first, second])
deepStrictEqual({ ...group.pos }, { x: 1, y: .5, z: -1 })
deepStrictEqual({ ...group.size }, { x: 8, y: 1, z: 6 })
strictEqual(group.pos, pos)
strictEqual(group.size, size)
updateGroupBounds(group, [first])
deepStrictEqual({ ...group.size }, { x: 1, y: 1, z: 1 })
const other = context.battleGroups[1]

other.pos = { x: group.pos.x + 3, y: 99, z: group.pos.z }
other.size = { x: 1, y: 1, z: 1 }
strictEqual(groupBoundsNear(group, other, 2), true)
other.pos.x += .001
strictEqual(groupBoundsNear(group, other, 2), false)
for (const rows of [1, 2, 4, 7]) {
  for (let row = 0; row < rows; row++) {
    deepStrictEqual({ ...createFormationOffset(row, rows, defaultSimulationConfig.armySetup.rowSpacing) }, { x: 0, z: (row - (rows - 1) / 2) * 1.28 })
  }
}
group.anchor = { x: 7, z: -2 }
first.formationOffset = { x: .5, z: 3 }
deepStrictEqual({ ...groupSlot(context, first) }, { x: 7.5, z: 1 })
first.groupId = -1
deepStrictEqual({ ...groupSlot(context, first) }, { x: first.x, z: first.z })
for (const [kind, leash] of [['archer', 13], ['infantry', 9.5], ['healer', 9.5]]) {
  strictEqual(withinFormationLeash({ ...first, kind, x: 0, z: 0 }, { x: leash, z: 0 }, leash), false)
  strictEqual(withinFormationLeash({ ...first, kind, x: 0, z: 0 }, { x: leash - .001, z: 0 }, leash), true)
}
console.log('PASS: AABB geometry/minimum size/identity, inclusive bounds padding, offsets, anchor slots/fallback, strict leash thresholds')

for (const scenario of ['full contact', 'front rank only', 'far groups', 'stale opposing bounds', 'empty group', 'no live enemies']) {
  const actual = makeContext()
  const [blue, red] = actual.battleGroups
  const [a, b, c, d] = actual.units

  a.x = 0
  b.x = 0
  c.x = 3
  d.x = 3
  for (const unit of actual.units) { unit.z = 0 }
  if (scenario === 'front rank only') { b.x = -12 }
  if (scenario === 'far groups') {
    c.x = 25
    d.x = 25
  }
  if (scenario === 'empty group') {
    a.alive = false
    b.alive = false
  }
  if (scenario === 'no live enemies') {
    c.alive = false
    d.alive = false
  }
  updateGroupBounds(blue, [a, b])
  updateGroupBounds(red, [c, d])
  if (scenario === 'stale opposing bounds') { red.pos.x = 100 }
  const expected = structuredClone(actual)
  const reference = new Script(outputText).runInContext(createContext({ referenceContext: expected }))
  const previousIndex = actual.tacticalSpatialIndex

  updateBattleGroups(actual, .05)
  reference.update(.05)
  strictEqual(snapshot(actual), snapshot(expected), scenario)
  ok(actual.tacticalSpatialIndex !== previousIndex, 'spatial rebuilt at group update')
  for (const bucket of actual.tacticalSpatialIndex.values()) {
    for (const unit of bucket) { strictEqual(actual.unitById.get(unit.id), unit) }
  }
  if (scenario === 'full contact') {
    strictEqual(blue.contactRatio, 1)
    strictEqual(blue.engaged, true)
    strictEqual(blue.combatUntil, 13.5)
    for (const state of [actual, expected]) {
      state.elapsed = 14
      state.units[2].x = 25
      state.units[3].x = 25
    }
    updateBattleGroups(actual, .05)
    reference.update(.05)
    strictEqual(snapshot(actual), snapshot(expected), 'expired memory without nearby opponents')
    strictEqual(blue.combatUntil, 13.5, 'memory timestamp retained after expiration')
    strictEqual(blue.engaged, false)
    strictEqual(blue.contactRatio, 0)
  }
  if (scenario === 'front rank only') {
    strictEqual(blue.contactRatio, .5)
    strictEqual(blue.engaged, false)
    strictEqual(blue.combatUntil, 13.5)
    strictEqual(blue.anchor.x, -23 + 1.75 * .05)
  }
}
console.log('PASS: local group-only baseline comparisons: full/partial contact, anchor advance, stale sequential bounds, empty/dead opponents, combat memory refresh/expiration, original spatial references; no full battles')
