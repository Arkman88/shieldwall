import { createBattleScene } from '../scene/createBattleScene'
import { createResourceManager } from '../resources/resourceManager'
import { createUnitRenderer } from '../units/unitRenderer'
import { createSelectionRenderer } from '../units/createSelectionRenderer'
import { createGroupRenderer } from '../groups/groupRenderer'
import { createDebugRenderer } from '../debug/debugRenderer'
import { createCameraController } from '../controls/cameraController'
import { createPicking } from '../controls/picking'
import { createRenderLoop } from './renderLoop'
import { type BattleRenderer, type BattleRendererInput } from './rendererTypes'
import { type SimulationRenderView } from './simulationRenderView'

const MIN_FIELD_ASPECT = 1.5

export const createBattleRenderer = ({ container, simulationView, onUnitSelect, getVisualDefinition, battlefieldArena }: BattleRendererInput): BattleRenderer => {
  const resources = createResourceManager()
  const sceneOwner = createBattleScene({ container, resources, battlefieldArena })
  const { scene, camera, renderer } = sceneOwner
  const units = createUnitRenderer({ scene, resources, getVisualDefinition })
  const selectionRenderer = createSelectionRenderer({ scene, resources })
  const groups = createGroupRenderer({ scene, resources })
  const debugRenderer = createDebugRenderer({ scene, resources })
  let view = simulationView
  let unitArray = view.units
  let selectedId: number | null = null
  let debug = false
  let disposed = false
  let frames = 0
  let fps = 0
  let sampleFrames = 0
  let sampleAt = performance.now()
  let debugAt = -Infinity
  let unitUpdateMs = 0
  let debugUpdateMs = 0
  let sampleUnitMs = 0
  const selection = (unitId: number | null): void => {
    if (disposed === false) {
      const unit = unitId === null ? undefined : view.unitById.get(unitId)

      selectedId = unit?.alive ? unit.id : null
      selectionRenderer.update(view, selectedId)
      debugAt = -Infinity
    }
  }
  const reset = (): void => {
    if (disposed === false) {
      units.clear()
      groups.clear()
      debugRenderer.clear()
      unitArray = view.units
      if (selectedId !== null) {
        onUnitSelect?.(null)
      }
      selection(null)
      units.update(view, 0)
      groups.update(view)
    }
  }
  const sync = (): void => {
    if (unitArray !== view.units) {
      reset()
    }
    if (selectedId !== null && view.unitById.get(selectedId)?.alive !== true) {
      selection(null)
      onUnitSelect?.(null)
    }
  }
  const pick = createPicking({ canvas: renderer.domElement, camera, getObjects: () => units.pickable(view) })
  const controls = createCameraController({ canvas: renderer.domElement, camera, onClick: event => {
    sync()
    selection(pick(event))
    onUnitSelect?.(selectedId)
  } })
  const resize = (): void => {
    const { clientWidth, clientHeight } = container

    if (disposed === false && clientWidth > 0 && clientHeight > 0) {
      camera.aspect = clientWidth / clientHeight
      // Keep both armies in view when portrait layout narrows the canvas.
      camera.zoom = Math.min(1, camera.aspect / MIN_FIELD_ASPECT)
      camera.updateProjectionMatrix()
      renderer.setSize(clientWidth, clientHeight)
    }
  }
  const resizeObserver = new ResizeObserver(resize)
  const loop = createRenderLoop((deltaSeconds, now) => {
    const updateAt = performance.now()

    sync()
    units.update(view, deltaSeconds)
    selectionRenderer.update(view, selectedId)
    sampleUnitMs += performance.now() - updateAt
    if (debug && now - debugAt >= 200) {
      const drawAt = performance.now()

      groups.update(view)
      debugRenderer.draw(view, selectedId)
      debugAt = now
      debugUpdateMs = performance.now() - drawAt
    }
    renderer.render(scene, camera)
    frames++
    sampleFrames++
    if (now - sampleAt >= 1000) {
      fps = sampleFrames * 1000 / (now - sampleAt)
      unitUpdateMs = sampleUnitMs / sampleFrames
      sampleUnitMs = 0
      sampleFrames = 0
      sampleAt = now
    }
  })

  resizeObserver.observe(container)
  window.addEventListener('resize', resize)
  resize()
  reset()
  return { start: () => {
    if (disposed === false) {
      sampleAt = performance.now()
      sampleFrames = 0
      sampleUnitMs = 0
      loop.start()
    }
  }, stop: loop.stop, resize, reset,
  setDebug: enabled => {
    if (disposed === false) {
      debug = enabled
      groups.setVisible(enabled)
      debugAt = -Infinity
      if (enabled === false) {
        debugRenderer.clear()
      }
    }
  }, setCameraMode: mode => {
    if (disposed === false) {
      controls.setMode(mode)
    }
  }, setSelectedUnit: selection,
  setSimulationView: (next: SimulationRenderView) => {
    if (disposed === false) {
      view = next
      reset()
    }
  }, getMetrics: () => ({
    running: loop.isRunning(), disposed, frames, fps, unitUpdateMs, debugUpdateMs, hpBarUpdates: units.hpUpdates(),
    drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
    gpuGeometries: renderer.info.memory.geometries, gpuTextures: renderer.info.memory.textures,
    ...resources.stats(), units: units.count(), debug
  }), dispose: () => {
    if (disposed === false) {
      disposed = true
      loop.dispose()
      resizeObserver.disconnect()
      window.removeEventListener('resize', resize)
      controls.dispose()
      units.clear()
      selectionRenderer.dispose()
      groups.dispose()
      debugRenderer.dispose()
      resources.dispose()
      sceneOwner.dispose()
    }
  } }
}
