import { createContext, Script } from 'node:vm'
import { posix } from 'node:path'
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript'
import {
  Points, Material, Texture, WebGLRenderTarget, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  EdgesGeometry, Float32BufferAttribute, GridHelper, Group, HemisphereLight, Line,
  LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, RingGeometry, Scene,
  SphereGeometry, Vector2, Vector3
} from 'three'
import { contextObservation } from './contextObservation.mjs'
import { createBrowserEnvironment } from './createBrowserEnvironment.mjs'

const three = {
  Points, Material, Texture, WebGLRenderTarget, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  EdgesGeometry, Float32BufferAttribute, GridHelper, Group, HemisphereLight, Line,
  LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, RingGeometry, Scene,
  SphereGeometry, Vector2, Vector3
}

// Appended to the in-memory source before transpilation, so TS import aliases resolve.
const observation = `
const regressionUnit = ({mesh,bar,visibleHexes,knocked,...state}) => ({...state,visibleHexes:[...visibleHexes],knocked:[...knocked]});
const regressionInitial = () => ({units:units.map(regressionUnit),groups:battleGroups});
const regressionSerialize = (state) => JSON.stringify(state, (key,value) => {
  if (typeof value === 'number') {
    if (Number.isFinite(value) === false) { return {number:String(value)}; }
    if (Object.is(value,-0)) { return {number:'-0'}; }
  }
  return value;
});
globalThis.regressionEvents = [];
globalThis.regressionObserveStep = () => globalThis.observeStep(regressionSerialize(regressionState()));
const regressionState = () => ({
  ...regressionInitial(),elapsed,finished,winner,nextId,nextGroupId,diagnosticCounters:diagnosticCounters,diagnosticClasses:diagnosticClasses,
  diagnosticSampleAt:diagnosticSampleAt,previousDiagnosticPositions:[...previousDiagnosticPositions],logThrottle,
  occupancyCosts:[...occupancyCosts],
  unitById:[...unitById].map(([id,unit])=>[id,unit.id]),
  tacticalSpatialIndex:[...tacticalSpatialIndex].map(([key,bucket])=>[key,bucket.map(({id})=>id)]),
  perceptions:globalThis.regressionPerceptions,spatialQueries:globalThis.regressionSpatialQueries,events:globalThis.regressionEvents
});
module.exports = {
  resetBattle: () => {
    const previous = units;
    const previousVisuals = typeof unitVisuals === 'undefined' ? previous.map(({mesh,bar}) => ({mesh,bar})) : [...unitVisuals.values()];
    const disposed = new Set();
    const resources = new Set();
    for (const {mesh} of previousVisuals) {
      mesh.traverse(object => {
        if (object.isMesh) {
          resources.add(object.geometry);
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) { resources.add(material); }
        }
      });
    }
    for (const resource of resources) { resource.addEventListener('dispose', () => disposed.add(resource)); }
    reset(100);
    simulationSpeed = 4;
    globalThis.regressionEvents = [];
    globalThis.regressionSpatialQueries = [];
    globalThis.regressionPerceptions = [];
    if (units.some(unit => previous.includes(unit) || unitById.get(unit.id) !== unit)) { throw new Error('reset unit identity/lookup'); }
    if (previousVisuals.some(({mesh}) => scene.children.includes(mesh))) { throw new Error('reset retained old mesh'); }
    if (typeof unitVisuals !== 'undefined') {
      if (disposed.size !== resources.size) { throw new Error('reset did not dispose unit resources'); }
      if (unitVisuals.size !== units.length || units.some(unit => 'mesh' in unit || 'bar' in unit || !unitVisuals.has(unit.id))) { throw new Error('state/visual ownership'); }
      if (units.some(unit => scene.children.filter(child => child === unitVisuals.get(unit.id).mesh).length !== 1)) { throw new Error('visual scene attachment'); }
    }
    return JSON.stringify(regressionInitial());
  },
  runtimeState: () => regressionSerialize(regressionState()),
  advanceFrame: (now) => frame(now),
  isFinished: () => finished,
  exportReport: () => downloadDiagnostics(),
  tailEvents: () => JSON.stringify(diagnosticCounters),
  clock: () => regressionSerialize({elapsed,accumulator:accumulator,last:last,uiClock,paused:paused,finished,winner}),
  definitions: () => JSON.stringify(Object.fromEntries(Object.entries(defs).map(([kind,definition]) => [kind,{
    ...definition,
    color: typeof unitVisualDefinitions === 'undefined' ? definition.color : unitVisualDefinitions[kind].color
  }])))
};
`

// Stage 7 graphics have a separate lifecycle suite. The same battle observation and
// exact assertions still execute through the production runner and App reset.
const rendererObservation = observation
  .replace(/    const previous = units;[\s\S]*?    reset\(100\);/, `    const previous = units;\n    reset(100);`)
  .replace(/    if \(previousVisuals.some[\s\S]*?    return JSON.stringify\(regressionInitial\(\)\);/, `    if (units.some(unit => 'mesh' in unit || 'bar' in unit)) { throw new Error('state/visual ownership'); }\n    return JSON.stringify(regressionInitial());`)

export const createBattleVm = ({ readSource, observeStep, entryPath = 'src/main.ts' }) => {
  const { globals, HeadlessRenderer, getReport } = createBrowserEnvironment()
  let wallNow = 0
  const sessionSource = entryPath === 'src/integration/createBattleSession.ts' ? readSource(entryPath) : undefined

  globals.performance.now = () => wallNow
  const context = createContext({ ...globals, observeStep })
  const modules = new Map()
  const load = (path) => {
    const cached = modules.get(path)

    if (cached !== undefined) {
      return cached.exports
    } else if (path.endsWith('.json')) {
      const module = { exports: { default: JSON.parse(readSource(path)) } }

      modules.set(path, module)
      return module.exports
    } else {
      const source = readSource(path)
      const tracedSource = source.replace(/import\.meta\.hot/g, 'undefined')
        .replace(/(?<!function )\bquerySpatial\(/g, 'regressionQuerySpatial(')
        .replace(/(?<!function )\bcollectVisible\(/g, 'regressionCollectVisible(')
        .replace(/(?<!function )\bfindPath\(/g, 'regressionFindPath(')
        .replace(/(?<!function )\bdecide\(/g, 'regressionDecide(')
        .replace(/(?<!function )\bsimulationStep\(/g, 'regressionSimulationStep(')
      const queryObservation = `
function regressionSimulationStep(...args) {
  const result = simulationStep(...args);
  globalThis.regressionObserveStep();
  globalThis.regressionEvents = [];
  globalThis.regressionSpatialQueries = [];
  globalThis.regressionPerceptions = [];
  return result;
}
function regressionDecide(...args) {
  const unit = args[0].config === undefined ? args[0] : args[1];
  const result = decide(...args);
  globalThis.regressionEvents.push({event:'decision',id:unit.id,targetId:unit.targetId,lastKnownTarget:unit.lastKnownTarget,route:unit.route,routeTaskKey:unit.routeTaskKey,directApproachKey:unit.directApproachKey});
  return result;
}
function regressionFindPath(...args) {
  const result = findPath(...args);
  const [start,goal,unit] = args[0].config === undefined ? args : [args[1],args[2],args[1]];
  globalThis.regressionEvents.push({event:'path',id:unit.id,start:{x:start.x,z:start.z},goal,path:result});
  return result;
}
function regressionQuerySpatial(...args) {
  const result = querySpatial(...args);
  globalThis.regressionSpatialQueries.push(result.map(({id}) => id));
  return result;
}
function regressionCollectVisible(...args) {
  const result = collectVisible(...args);
  const unit = args[args.length - 1];
  globalThis.regressionPerceptions.push({id:unit.id,allies:result.allies.map(({id})=>id),enemies:result.enemies.map(({id})=>id),visibleHexes:[...unit.visibleHexes]});
  return result;
}
`
      let observedSource = (path === 'src/main.ts' && source.includes('function frame(')) || path === 'src/app/startApplication.ts'
        ? `${source.includes('createBattleRenderer') ? "import { unitVisualDefinitions } from '../rendering/units/unitVisualDefinitions';\n" : ''}globalThis.regressionSpatialQueries = []; globalThis.regressionPerceptions = [];\n${queryObservation}\n${tracedSource}\n${source.includes('const context = createSimulation(') ? contextObservation(source.includes('createBattleRenderer') ? rendererObservation : observation) : observation}`
        : `${queryObservation}\n${tracedSource}`
      if (sessionSource !== undefined && path === 'src/integration/createSimulationRunner.ts') {
        observedSource = observedSource.replace('  return {', '  globalThis.regressionFrame = frame;\n  return {')
      }
      if (sessionSource !== undefined && path === 'src/integration/createBattleSession.ts') {
        const sessionObservation = contextObservation(rendererObservation, true)
          .replace('reset(100)', 'reset({ armySize: 100 })')
          .replace('module.exports = {', 'globalThis.regressionApi = {')
        const instrumentation = `
          const exportDiagnostics = () => downloadDiagnostics(diagnostics.serialize(runner.clock.paused));
          const frame = now => globalThis.regressionFrame(now);
          ${sessionObservation}
        `

        observedSource = `import { unitVisualDefinitions } from '../rendering/units/unitVisualDefinitions';\n${observedSource}`
          .replace('  return {\n    subscribe: store.subscribe', `globalThis.regressionSpatialQueries = []; globalThis.regressionPerceptions = [];\n${instrumentation}\n  return {\n    subscribe: store.subscribe`)
      }
      const { outputText, diagnostics } = transpileModule(observedSource, {
        compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
        fileName: path,
        reportDiagnostics: true
      })
      const module = { exports: {} }
      const loadDependency = (specifier) => {
        if (specifier === 'three') {
          return { ...three, WebGLRenderer: HeadlessRenderer }
        }
        if (specifier.endsWith('.css')) {
          return {}
        }
        if (specifier.startsWith('.')) {
          return load(posix.normalize(posix.join(posix.dirname(path), specifier.endsWith('.json') ? specifier : `${specifier}.ts`)))
        }
        throw new Error(`Unsupported regression dependency: ${specifier}`)
      }
      const script = new Script(`(function(require,module,exports){\n${outputText}\n})`, { filename: path })

      if (diagnostics.length > 0) {
        throw new Error(`Transpilation failed: ${path}: ${JSON.stringify(diagnostics)}`)
      }
      modules.set(path, module)
      script.runInContext(context)(loadDependency, module, module.exports)
      return module.exports
    }
  }
  let api

  if (sessionSource !== undefined) {
    const { createBattleSession } = load('src/integration/createBattleSession.ts')
    const session = createBattleSession({ container: globals.document.querySelector('#battle') })

    session.start()
    api = context.regressionApi
  } else {
    load('src/main.ts')
    api = modules.get('src/app/startApplication.ts')?.exports ?? modules.get('src/main.ts').exports
  }
  return { ...api, advanceFrame: now => { wallNow = now; api.advanceFrame(now) }, getReport }
}
