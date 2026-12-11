import { type SimulationRenderView } from './simulationRenderView'
import { type CameraMode } from '../controls/cameraController'
import { type UnitVisualDefinition } from '../units/unitVisualDefinition'
import { type ObservedUnit } from '../../simulation/observation/simulationView'

export type BattleRendererInput = {
  battlefieldArena?: { x: number; z: number }
  container: HTMLElement
  simulationView: SimulationRenderView
  onUnitSelect?: (unitId: number | null) => void
  getVisualDefinition?: (unit: ObservedUnit) => UnitVisualDefinition
  getUnitKey?: (unit: ObservedUnit) => string
}

export type RendererMetrics = {
  running: boolean
  disposed: boolean
  frames: number
  fps: number
  unitUpdateMs: number
  debugUpdateMs: number
  hpBarUpdates: number
  drawCalls: number
  triangles: number
  gpuGeometries: number
  gpuTextures: number
  geometries: number
  materials: number
  textures: number
  renderTargets: number
  scopes: number
  units: number
  debug: boolean
}

export type BattleRenderer = {
  start: () => void
  stop: () => void
  resize: () => void
  reset: (preserveUnits?: boolean) => void
  setRoutePosition: (offsetX: number) => void
  setDebug: (enabled: boolean) => void
  setCameraMode: (mode: CameraMode) => void
  setSelectedUnit: (unitId: number | null) => void
  setSimulationView: (view: SimulationRenderView) => void
  getMetrics: () => RendererMetrics
  dispose: () => void
}
