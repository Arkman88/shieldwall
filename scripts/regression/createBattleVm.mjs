import { createContext, Script } from 'node:vm'
import { posix } from 'node:path'
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript'
import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  EdgesGeometry, Float32BufferAttribute, GridHelper, Group, HemisphereLight, Line,
  LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, RingGeometry, Scene,
  SphereGeometry, Vector2, Vector3
} from 'three'
import { createBrowserEnvironment } from './createBrowserEnvironment.mjs'

const three = {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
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
let regressionEvents = [];
const regressionFindPath = findPath;
findPath = (...args) => {
  const result = regressionFindPath(...args);
  const [start,goal,unit] = args;
  regressionEvents.push({event:'path',id:unit.id,start:{x:start.x,z:start.z},goal,path:result});
  return result;
};
const regressionDecide = decide;
decide = (unit) => {
  const result = regressionDecide(unit);
  regressionEvents.push({event:'decision',id:unit.id,targetId:unit.targetId,lastKnownTarget:unit.lastKnownTarget,route:unit.route,routeTaskKey:unit.routeTaskKey,directApproachKey:unit.directApproachKey});
  return result;
};
const regressionState = () => ({
  ...regressionInitial(),elapsed,finished,winner,nextId,nextGroupId,diagnosticCounters,diagnosticClasses,
  diagnosticSampleAt,previousDiagnosticPositions:[...previousDiagnosticPositions],logThrottle,
  occupancyCosts:[...occupancyCosts],
  tacticalSpatialIndex:[...tacticalSpatialIndex].map(([key,bucket])=>[key,bucket.map(({id})=>id)]),
  events:regressionEvents
});
const regressionStep = simulationStep;
simulationStep = (dt) => {
  regressionStep(dt);
  globalThis.observeStep(regressionSerialize(regressionState()));
  regressionEvents = [];
};
module.exports = {
  resetBattle: () => {
    const previous = units;
    reset(100);
    simulationSpeed = 4;
    regressionEvents = [];
    if (units.some(unit => previous.includes(unit) || unitById.get(unit.id) !== unit)) { throw new Error('reset unit identity/lookup'); }
    if (previous.some(unit => scene.children.includes(unit.mesh))) { throw new Error('reset retained old mesh'); }
    return JSON.stringify(regressionInitial());
  },
  advanceFrame: (now) => frame(now),
  isFinished: () => finished,
  exportReport: () => downloadDiagnostics(),
  tailEvents: () => JSON.stringify(diagnosticCounters),
  clock: () => regressionSerialize({elapsed,accumulator,last,uiClock,paused,finished,winner}),
  definitions: () => JSON.stringify(Object.fromEntries(Object.entries(defs).map(([kind,definition]) => [kind,{
    ...definition,
    color: typeof unitVisualDefinitions === 'undefined' ? definition.color : unitVisualDefinitions[kind].color
  }])))
};
`

export const createBattleVm = ({ readSource, observeStep }) => {
  const { globals, HeadlessRenderer, getReport } = createBrowserEnvironment()
  const context = createContext({ ...globals, observeStep })
  const modules = new Map()
  const load = (path) => {
    const cached = modules.get(path)

    if (cached !== undefined) {
      return cached.exports
    } else {
      const source = readSource(path)
      const observedSource = path === 'src/main.ts' ? `${source}\n${observation}` : source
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
          return load(posix.normalize(posix.join(posix.dirname(path), `${specifier}.ts`)))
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
  const api = load('src/main.ts')

  return { ...api, getReport }
}
